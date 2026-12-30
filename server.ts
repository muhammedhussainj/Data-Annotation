import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load public Firebase client config solely for projectId (issuer/audience validation)
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const parsed = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
      firebaseProjectId = parsed.projectId.trim();
    }
  } catch (err) {
    console.error('Failed to read firebase-applet-config.json:', err);
  }
}

// Authorized admin emails (bootstrapped owner + optional env list)
const envAdmins = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const ADMIN_EMAIL_SET = new Set<string>([
  'mdhussain15203026@gmail.com',
  ...envAdmins,
]);

// Firebase Auth JWKS endpoint (verifies ID tokens with zero IAM/service-account keys)
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

interface VerifiedUser {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
}

async function verifyFirebaseBearer(req: Request): Promise<VerifiedUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || !firebaseProjectId) {
    return null;
  }
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${firebaseProjectId}`,
      audience: firebaseProjectId,
    });
    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    if (!uid) return null;
    const email = typeof payload.email === 'string' ? payload.email : null;
    const emailVerified = payload.email_verified === true;
    const name = typeof payload.name === 'string' ? payload.name : null;
    return { uid, email, emailVerified, name };
  } catch {
    return null;
  }
}

function isAuthorizedAdmin(user: VerifiedUser | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return ADMIN_EMAIL_SET.has(user.email.toLowerCase());
}

// Persistent upload directory with strict path confinement
const UPLOAD_DIR = path.resolve(__dirname, 'data', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp']);
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

const STORED_NAME_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|png|jpg|jpeg|webp)$/i;

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function hasValidMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === '.pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === '.png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === '.webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

function sanitizeFilename(raw: string): string {
  const base = path.basename(raw).replace(/[^a-zA-Z0-9._\- ]/g, '_').trim();
  return base.slice(0, 120) || 'file';
}

function resolveInsideUploads(filename: string): string | null {
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

interface FileMeta {
  storedName: string;
  originalName: string;
  mimeType: string;
  size: number;
  visibility: 'public' | 'members';
  uploadedBy: string;
  uploadedAt: string;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
  },
});

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Basic security headers (compatible with AI Studio preview iframe)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Check caller's verified admin status against the server allowlist
  app.get('/api/auth/admin-check', async (req: Request, res: Response) => {
    const user = await verifyFirebaseBearer(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    res.json({
      uid: user.uid,
      emailVerified: user.emailVerified,
      isAdmin: isAuthorizedAdmin(user),
    });
  });

  // Admin-only secure file upload (PDFs and Images)
  app.post('/api/upload', upload.single('file'), async (req: Request, res: Response) => {
    try {
      const user = await verifyFirebaseBearer(req);
      if (!user) {
        res.status(401).json({ error: 'Please sign in to continue.' });
        return;
      }
      if (!isAuthorizedAdmin(user)) {
        res.status(403).json({ error: 'Only verified administrators can upload files.' });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No file provided.' });
        return;
      }

      const originalName = sanitizeFilename(file.originalname || 'upload');
      const ext = path.extname(originalName).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        res.status(400).json({
          error: 'Unsupported file type. Upload PDF, PNG, JPG, or WEBP files only.',
        });
        return;
      }

      const isImage = IMAGE_EXTENSIONS.has(ext);
      const maxBytes = isImage ? MAX_IMAGE_BYTES : MAX_PDF_BYTES;
      if (file.size > maxBytes) {
        res.status(400).json({
          error: isImage
            ? 'Image files must be 8 MB or smaller.'
            : 'PDF documents must be 15 MB or smaller.',
        });
        return;
      }

      if (!hasValidMagicBytes(file.buffer, ext)) {
        res.status(400).json({
          error: 'File content does not match its extension. Please upload a valid file.',
        });
        return;
      }

      // All PDFs are strictly members-only; images default to public for cover cards
      const requestedVisibility = req.body?.visibility === 'members' ? 'members' : 'public';
      const visibility: 'public' | 'members' = isImage ? requestedVisibility : 'members';

      const storedName = `${crypto.randomUUID()}${ext}`;
      const targetPath = resolveInsideUploads(storedName);
      const metaPath = resolveInsideUploads(`${storedName}.meta.json`);
      if (!targetPath || !metaPath) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }

      const meta: FileMeta = {
        storedName,
        originalName,
        mimeType: MIME_BY_EXT[ext] || 'application/octet-stream',
        size: file.size,
        visibility,
        uploadedBy: user.uid,
        uploadedAt: new Date().toISOString(),
      };

      fs.writeFileSync(targetPath, file.buffer);
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));

      res.status(201).json({
        url: `/api/files/${storedName}`,
        storedName: meta.storedName,
        originalName: meta.originalName,
        mimeType: meta.mimeType,
        size: meta.size,
        visibility: meta.visibility,
      });
    } catch (err) {
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'File exceeds the 15 MB maximum upload size.' });
        return;
      }
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Upload failed. Please try again.' });
    }
  });

  // Serve uploaded files with access checks and safe headers
  app.get('/api/files/:storedName', async (req: Request, res: Response) => {
    const rawName = String(req.params.storedName || '');
    if (!STORED_NAME_REGEX.test(rawName)) {
      res.status(400).json({ error: 'Invalid file identifier.' });
      return;
    }

    const filePath = resolveInsideUploads(rawName);
    const metaPath = resolveInsideUploads(`${rawName}.meta.json`);
    if (!filePath || !metaPath || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }

    let meta: FileMeta | null = null;
    if (fs.existsSync(metaPath)) {
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as FileMeta;
      } catch {
        meta = null;
      }
    }

    const ext = path.extname(rawName).toLowerCase();
    const isPdf = ext === '.pdf';
    const isProtected = isPdf || meta?.visibility !== 'public';

    if (isProtected) {
      const user = await verifyFirebaseBearer(req);
      if (!user) {
        res.status(401).json({ error: 'Sign in required to access this resource.' });
        return;
      }
    }

    const mimeType = meta?.mimeType || MIME_BY_EXT[ext] || 'application/octet-stream';
    const downloadName = sanitizeFilename(meta?.originalName || rawName);
    const disposition = req.query.download === '1' ? 'attachment' : 'inline';

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `${disposition}; filename="${downloadName}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Cache-Control',
      isProtected ? 'private, no-store' : 'public, max-age=86400',
    );
    res.sendFile(filePath);
  });

  // Admin-only delete uploaded file
  app.delete('/api/files/:storedName', async (req: Request, res: Response) => {
    const user = await verifyFirebaseBearer(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!isAuthorizedAdmin(user)) {
      res.status(403).json({ error: 'Only verified administrators can delete files.' });
      return;
    }

    const rawName = String(req.params.storedName || '');
    if (!STORED_NAME_REGEX.test(rawName)) {
      res.status(400).json({ error: 'Invalid file identifier.' });
      return;
    }

    const filePath = resolveInsideUploads(rawName);
    const metaPath = resolveInsideUploads(`${rawName}.meta.json`);
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    if (metaPath && fs.existsSync(metaPath)) {
      fs.unlinkSync(metaPath);
    }
    res.json({ deleted: true });
  });

  // Handle multer/JSON errors cleanly
  app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Data Annotation server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
