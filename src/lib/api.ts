import { auth } from './firebase';
import type { UploadedFileResponse } from '../types';

async function getBearerHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

export async function checkServerAdmin(): Promise<boolean> {
  const headers = await getBearerHeader();
  if (!headers.Authorization) return false;
  try {
    const res = await fetch('/api/auth/admin-check', { headers });
    if (!res.ok) return false;
    const data = (await res.json()) as { isAdmin?: boolean };
    return data.isAdmin === true;
  } catch {
    return false;
  }
}

export async function uploadFileToServer(
  file: File,
  visibility: 'public' | 'members' = 'public',
): Promise<UploadedFileResponse> {
  const headers = await getBearerHeader();
  if (!headers.Authorization) {
    throw new Error('Please sign in as an administrator before uploading files.');
  }

  const formData = new FormData();
  formData.append('visibility', visibility);
  formData.append('file', file);

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers,
    body: formData,
  });

  const data = (await res.json().catch(() => ({}))) as Partial<UploadedFileResponse> & {
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Upload failed. Please check the file type and size.');
  }
  return data as UploadedFileResponse;
}

export async function deleteUploadedFile(url?: string): Promise<void> {
  if (!url || !url.startsWith('/api/files/')) return;
  const storedName = url.slice('/api/files/'.length).split('?')[0];
  if (!storedName) return;
  const headers = await getBearerHeader();
  if (!headers.Authorization) return;
  await fetch(`/api/files/${encodeURIComponent(storedName)}`, {
    method: 'DELETE',
    headers,
  }).catch(() => {});
}

export async function fetchProtectedBlob(url: string, download = false): Promise<Blob> {
  const headers = await getBearerHeader();
  if (!headers.Authorization) {
    throw new Error('Please sign in to access this file.');
  }
  const target = download ? `${url}${url.includes('?') ? '&' : '?'}download=1` : url;
  const res = await fetch(target, { headers });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Unable to load the requested document.');
  }
  return res.blob();
}
