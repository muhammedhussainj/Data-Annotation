import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  FilePlus2,
  FileText,
  Globe,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Loader2,
  Lock,
  MailOpen,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { PdfViewer } from '../components/PdfViewer';
import { useAuth } from '../context/AuthContext';
import { deleteUploadedFile, uploadFileToServer } from '../lib/api';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { articleSchema, siteSettingsSchema } from '../lib/validation';
import {
  CATEGORIES,
  contentTypeLabel,
  formatBytes,
  formatTimestamp,
  isSafeUrl,
  LIMITS,
  slugify,
  STARTER_ARTICLES,
  type AppRoute,
  type Article,
  type Category,
  type ContactMessage,
  type ContentType,
  type PublishStatus,
  type SiteSettings,
  type UserProfile,
} from '../types';

type AdminTab = 'overview' | 'content' | 'studio' | 'messages' | 'users' | 'settings';

interface AdminDashboardProps {
  articles: Article[];
  siteSettings: SiteSettings;
  initialEditArticle?: Article | null;
  onClearInitialEdit?: () => void;
  onNavigate: (route: AppRoute) => void;
  onSelectArticle: (article: Article) => void;
  onSiteSettingsUpdated: (next: SiteSettings) => void;
}

interface EditorState {
  id: string | null;
  title: string;
  slug: string;
  slugEdited: boolean;
  category: Category;
  summary: string;
  body: string;
  contentType: ContentType;
  tagsInput: string;
  status: PublishStatus;
  featured: boolean;
  readTimeMinutes: number;
  coverImageUrl: string;
  coverImageName: string;
  attachmentUrl: string;
  attachmentName: string;
  attachmentType: string;
  attachmentSize: number;
  galleryUrls: string[];
}

function emptyEditor(): EditorState {
  return {
    id: null,
    title: '',
    slug: '',
    slugEdited: false,
    category: CATEGORIES[0],
    summary: '',
    body: '',
    contentType: 'article',
    tagsInput: '',
    status: 'published',
    featured: false,
    readTimeMinutes: 5,
    coverImageUrl: '',
    coverImageName: '',
    attachmentUrl: '',
    attachmentName: '',
    attachmentType: '',
    attachmentSize: 0,
    galleryUrls: [],
  };
}

function articleToEditor(a: Article): EditorState {
  return {
    id: a.id,
    title: a.title,
    slug: a.slug,
    slugEdited: true,
    category: a.category,
    summary: a.summary,
    body: a.body,
    contentType: a.contentType,
    tagsInput: (a.tags || []).join(', '),
    status: a.status,
    featured: a.featured,
    readTimeMinutes: a.readTimeMinutes || 5,
    coverImageUrl: a.coverImageUrl || '',
    coverImageName: a.coverImageName || '',
    attachmentUrl: a.attachmentUrl || '',
    attachmentName: a.attachmentName || '',
    attachmentType: a.attachmentType || '',
    attachmentSize: a.attachmentSize || 0,
    galleryUrls: a.galleryUrls || [],
  };
}

export function AdminDashboard({
  articles,
  siteSettings,
  initialEditArticle,
  onClearInitialEdit,
  onNavigate,
  onSelectArticle,
  onSiteSettingsUpdated,
}: AdminDashboardProps) {
  const { user, profile, isAdmin, authReady } = useAuth();
  const [tab, setTab] = useState<AdminTab>(initialEditArticle ? 'studio' : 'overview');
  const [editor, setEditor] = useState<EditorState>(() =>
    initialEditArticle ? articleToEditor(initialEditArticle) : emptyEditor(),
  );
  const [editorPane, setEditorPane] = useState<'write' | 'preview'>('write');
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const [contentSearch, setContentSearch] = useState('');
  const [contentCategoryFilter, setContentCategoryFilter] = useState<Category | 'All'>('All');
  const [contentStatusFilter, setContentStatusFilter] = useState<'all' | PublishStatus>('all');
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);

  const [settingsForm, setSettingsForm] = useState<SiteSettings>(siteSettings);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setSettingsForm(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    if (initialEditArticle) {
      setEditor(articleToEditor(initialEditArticle));
      setTab('studio');
      onClearInitialEdit?.();
    }
  }, [initialEditArticle, onClearInitialEdit]);

  const showToast = (kind: 'success' | 'error', text: string) => {
    setBanner({ kind, text });
    if (kind === 'success') {
      setTimeout(() => {
        setBanner((cur) => (cur?.text === text ? null : cur));
      }, 5000);
    }
  };

  // Load admin-only collections (contactMessages & users)
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    let active = true;
    setLoadingAdminData(true);

    const fetchAdminCollections = async () => {
      try {
        const [msgSnap, userSnap] = await Promise.all([
          getDocs(query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(100))),
          getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(100))),
        ]);
        if (!active) return;
        setMessages(
          msgSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ContactMessage, 'id'>),
          })),
        );
        setRegisteredUsers(userSnap.docs.map((d) => d.data() as UserProfile));
      } catch (err) {
        console.warn('Admin collection load warning:', err);
      } finally {
        if (active) setLoadingAdminData(false);
      }
    };

    void fetchAdminCollections();
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  const filteredContent = useMemo(() => {
    const q = contentSearch.trim().toLowerCase();
    return articles.filter((a) => {
      if (contentCategoryFilter !== 'All' && a.category !== contentCategoryFilter) return false;
      if (contentStatusFilter !== 'all' && a.status !== contentStatusFilter) return false;
      if (!q) return true;
      return `${a.title} ${a.category} ${(a.tags || []).join(' ')}`.toLowerCase().includes(q);
    });
  }, [articles, contentSearch, contentCategoryFilter, contentStatusFilter]);

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-accent" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-md mx-auto px-5 py-20 text-center">
        <div className="bg-surface border border-line rounded-2xl p-8">
          <div className="w-12 h-12 rounded-lg bg-surface-elevated border border-line flex items-center justify-center mx-auto mb-5 text-accent">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-ink mb-2">Restricted Area</h1>
          <p className="text-sm text-ink-muted leading-relaxed mb-6">
            This dashboard is exclusively for authorized, email-verified administrators.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('admin-login')}
            className="w-full h-11 bg-accent hover:bg-accent-hover text-slate-950 text-sm font-medium rounded-lg cursor-pointer"
          >
            Go to Admin Login
          </button>
        </div>
      </div>
    );
  }

  const publishedCount = articles.filter((a) => a.status === 'published').length;
  const draftCount = articles.filter((a) => a.status === 'draft').length;
  const pdfCount = articles.filter((a) => a.contentType === 'pdf' || Boolean(a.attachmentUrl)).length;
  const unreadCount = messages.filter((m) => m.status === 'new').length;

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyAction('cover');
    setBanner(null);
    try {
      const uploaded = await uploadFileToServer(file, 'public');
      setEditor((prev) => ({
        ...prev,
        coverImageUrl: uploaded.url,
        coverImageName: uploaded.originalName,
      }));
      showToast('success', `Uploaded cover image: ${uploaded.originalName}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Cover upload failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusyAction('pdf');
    setBanner(null);
    try {
      const uploaded = await uploadFileToServer(file, 'members');
      setEditor((prev) => ({
        ...prev,
        attachmentUrl: uploaded.url,
        attachmentName: uploaded.originalName,
        attachmentType: uploaded.mimeType,
        attachmentSize: uploaded.size,
      }));
      showToast('success', `Uploaded PDF securely: ${uploaded.originalName}`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'PDF upload failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = LIMITS.GALLERY_MAX_COUNT - editor.galleryUrls.length;
    if (remaining <= 0) {
      showToast('error', `Maximum of ${LIMITS.GALLERY_MAX_COUNT} gallery images allowed.`);
      return;
    }

    setBusyAction('gallery');
    setBanner(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, remaining)) {
        const res = await uploadFileToServer(file, 'public');
        uploadedUrls.push(res.url);
      }
      setEditor((prev) => ({
        ...prev,
        galleryUrls: [...prev.galleryUrls, ...uploadedUrls].slice(0, LIMITS.GALLERY_MAX_COUNT),
      }));
      showToast('success', `Added ${uploadedUrls.length} screenshot(s) to gallery.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Gallery upload failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveArticle = async (targetStatus?: PublishStatus) => {
    setBanner(null);
    const finalStatus = targetStatus ?? editor.status;
    const tags = editor.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, LIMITS.TAG_MAX_COUNT);

    const computedSlug = (editor.slug || slugify(editor.title) || 'untitled').slice(0, 140);

    const parsed = articleSchema.safeParse({
      title: editor.title,
      slug: computedSlug,
      category: editor.category,
      summary: editor.summary,
      body: editor.body,
      contentType: editor.contentType,
      tags,
      status: finalStatus,
      featured: editor.featured,
      readTimeMinutes: Number(editor.readTimeMinutes) || 5,
    });

    if (!parsed.success) {
      showToast('error', parsed.error.issues[0]?.message || 'Please check required fields.');
      return;
    }

    setBusyAction('save');
    try {
      const isEditing = Boolean(editor.id);
      const id = editor.id || `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const articleRef = doc(db, 'articles', id);
      const authorName = (profile?.displayName || user.displayName || 'Administrator').slice(0, 100);

      const optionalFields: Partial<Article> = {};
      if (editor.coverImageUrl) {
        optionalFields.coverImageUrl = editor.coverImageUrl;
        optionalFields.coverImageName = editor.coverImageName || 'cover';
      }
      if (editor.attachmentUrl) {
        optionalFields.attachmentUrl = editor.attachmentUrl;
        optionalFields.attachmentName = editor.attachmentName || 'document.pdf';
        optionalFields.attachmentType = editor.attachmentType || 'application/pdf';
        optionalFields.attachmentSize = editor.attachmentSize || 0;
      }
      if (editor.galleryUrls.length > 0) {
        optionalFields.galleryUrls = editor.galleryUrls;
      }

      if (isEditing) {
        const existingArticle = articles.find((a) => a.id === id);
        await updateDoc(articleRef, {
          title: parsed.data.title,
          slug: parsed.data.slug,
          category: parsed.data.category,
          summary: parsed.data.summary,
          body: parsed.data.body,
          contentType: parsed.data.contentType,
          tags: parsed.data.tags,
          coverImageUrl: editor.coverImageUrl || '',
          coverImageName: editor.coverImageName || '',
          attachmentUrl: editor.attachmentUrl || '',
          attachmentName: editor.attachmentName || '',
          attachmentType: editor.attachmentType || '',
          attachmentSize: editor.attachmentSize || 0,
          galleryUrls: editor.galleryUrls,
          status: parsed.data.status,
          featured: parsed.data.featured,
          readTimeMinutes: parsed.data.readTimeMinutes,
          authorName: existingArticle?.authorName || authorName,
          updatedAt: serverTimestamp(),
        });
        showToast(
          'success',
          finalStatus === 'published'
            ? 'Changes saved and published live on the website.'
            : 'Draft updated successfully.',
        );
      } else {
        await setDoc(articleRef, {
          id,
          title: parsed.data.title,
          slug: parsed.data.slug,
          category: parsed.data.category,
          summary: parsed.data.summary,
          body: parsed.data.body,
          contentType: parsed.data.contentType,
          tags: parsed.data.tags,
          ...optionalFields,
          status: parsed.data.status,
          featured: parsed.data.featured,
          readTimeMinutes: parsed.data.readTimeMinutes,
          authorId: user.uid,
          authorName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(
          'success',
          finalStatus === 'published'
            ? 'Published! This item is now live across the website.'
            : 'Saved as a private draft.',
        );
      }

      setEditor(emptyEditor());
      setTab('content');
    } catch (err) {
      try {
        handleFirestoreError(err, editor.id ? OperationType.UPDATE : OperationType.CREATE, 'articles');
      } catch (e) {
        showToast(
          'error',
          e instanceof Error && e.message.includes('permissions')
            ? 'Permission denied. Verify your admin email is verified.'
            : 'Could not save content. Please verify all fields.',
        );
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleTogglePublish = async (article: Article) => {
    const nextStatus: PublishStatus = article.status === 'published' ? 'draft' : 'published';
    setBusyAction(article.id);
    try {
      await updateDoc(doc(db, 'articles', article.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(
        'success',
        nextStatus === 'published' ? `"${article.title}" is now published.` : `"${article.title}" moved to drafts.`,
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${article.id}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleFeatured = async (article: Article) => {
    setBusyAction(article.id);
    try {
      await updateDoc(doc(db, 'articles', article.id), {
        featured: !article.featured,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${article.id}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyAction('delete');
    try {
      await deleteDoc(doc(db, 'articles', deleteTarget.id));
      await Promise.all([
        deleteUploadedFile(deleteTarget.coverImageUrl),
        deleteUploadedFile(deleteTarget.attachmentUrl),
        ...(deleteTarget.galleryUrls || []).map((u) => deleteUploadedFile(u)),
      ]);
      showToast('success', `Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `articles/${deleteTarget.id}`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSeedStarterPack = async () => {
    setBusyAction('seed');
    setBanner(null);
    try {
      const existingSlugs = new Set(articles.map((a) => a.slug));
      const authorName = (profile?.displayName || user.displayName || 'Administrator').slice(0, 100);
      let added = 0;

      for (const sample of STARTER_ARTICLES) {
        if (existingSlugs.has(sample.slug)) continue;
        const id = `seed-${sample.slug.slice(0, 48)}`;
        await setDoc(doc(db, 'articles', id), {
          ...sample,
          id,
          authorId: user.uid,
          authorName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        added += 1;
      }

      if (added > 0) {
        showToast('success', `Added ${added} starter Data Annotation guide(s) to your library.`);
      } else {
        showToast('success', 'All starter guides are already in your library.');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'articles');
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkMessageRead = async (msg: ContactMessage) => {
    try {
      await updateDoc(doc(db, 'contactMessages', msg.id), { status: 'read' });
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, status: 'read' } : m)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${msg.id}`);
    }
  };

  const handleDeleteMessage = async (msg: ContactMessage) => {
    try {
      await deleteDoc(doc(db, 'contactMessages', msg.id));
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `contactMessages/${msg.id}`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = siteSettingsSchema.safeParse(settingsForm);
    if (!parsed.success) {
      showToast('error', parsed.error.issues[0]?.message || 'Check your profile settings.');
      return;
    }

    setBusyAction('settings');
    try {
      await setDoc(doc(db, 'siteSettings', 'profile'), {
        ...parsed.data,
        updatedAt: serverTimestamp(),
      });
      onSiteSettingsUpdated(parsed.data);
      showToast('success', 'Site profile updated live.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'siteSettings/profile');
    } finally {
      setBusyAction(null);
    }
  };

  const sidebarItems: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'content', label: 'Content Library', icon: <FileText className="w-4 h-4" />, count: articles.length },
    { id: 'studio', label: editor.id ? 'Edit Content' : 'Upload & Publish', icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'messages', label: 'Messages', icon: <Inbox className="w-4 h-4" />, count: unreadCount || undefined },
    { id: 'users', label: 'Registered Users', icon: <Users className="w-4 h-4" />, count: registeredUsers.length || undefined },
    { id: 'settings', label: 'Site Profile', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sidebar */}
        <aside className="w-full lg:w-60 shrink-0 lg:sticky lg:top-24 bg-surface border border-line rounded-xl p-3">
          <div className="px-3 py-2.5 mb-2 border-b border-line">
            <p className="font-display text-sm font-semibold text-ink">Admin Workspace</p>
            <p className="text-xs text-ink-subtle truncate mt-0.5">{user.email}</p>
          </div>
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {sidebarItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'studio' && tab !== 'studio' && !editor.id) {
                      setEditor(emptyEditor());
                    }
                    setTab(item.id);
                  }}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-accent/15 text-accent-hover'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-elevated'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.count !== undefined && item.count > 0 && (
                    <span className="font-mono text-xs tabular-nums opacity-80">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {banner && (
            <div
              className={`p-4 rounded-xl border flex items-start justify-between gap-3 text-sm ${
                banner.kind === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {banner.kind === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{banner.text}</span>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setBanner(null)}
                className="opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                    Dashboard Overview
                  </h1>
                  <p className="text-sm text-ink-muted mt-1">
                    Upload documents, publish articles, and manage your Data Annotation knowledge
                    platform.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditor(emptyEditor());
                    setTab('studio');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-hover text-slate-950 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  New Content
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Published', value: publishedCount },
                  { label: 'Drafts', value: draftCount },
                  { label: 'PDF Resources', value: pdfCount },
                  { label: 'Unread Inquiries', value: unreadCount },
                ].map((stat) => (
                  <div key={stat.label} className="bg-surface border border-line rounded-xl p-5">
                    <p className="font-mono text-2xl font-semibold text-ink tabular-nums">
                      {stat.value}
                    </p>
                    <p className="text-xs text-ink-muted mt-1">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Starter Content Seed Helper */}
              <div className="bg-surface border border-line rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="max-w-xl">
                  <h2 className="font-display text-base font-semibold text-ink mb-1">
                    Quick-start your knowledge base
                  </h2>
                  <p className="text-sm text-ink-muted leading-relaxed">
                    Populate 6 editable starter guides covering 2D boxes, 3D LiDAR cuboids,
                    semantic segmentation, sensor fusion, QA/QC metrics, and interview prep using
                    your generated visual assets. You can edit or delete any of them afterwards.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyAction === 'seed'}
                  onClick={() => void handleSeedStarterPack()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-surface-elevated border border-line hover:border-accent text-sm font-medium text-ink rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {busyAction === 'seed' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-accent" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-accent" />
                  )}
                  Load Starter Guides
                </button>
              </div>

              {/* Recent items */}
              <div className="bg-surface border border-line rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-line flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-ink">Recent Content</h2>
                  <button
                    type="button"
                    onClick={() => setTab('content')}
                    className="text-xs text-accent hover:text-accent-hover cursor-pointer"
                  >
                    Manage all
                  </button>
                </div>
                {articles.length === 0 ? (
                  <p className="p-8 text-sm text-ink-muted text-center">
                    No content published yet. Click &ldquo;New Content&rdquo; or &ldquo;Load Starter
                    Guides&rdquo; to begin.
                  </p>
                ) : (
                  <div className="divide-y divide-line">
                    {articles.slice(0, 6).map((a) => (
                      <div
                        key={a.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface-elevated/40"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{a.title}</p>
                          <p className="text-xs text-ink-muted truncate mt-0.5">
                            {a.category} · {contentTypeLabel(a.contentType)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`text-xs font-medium ${
                              a.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {a.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditor(articleToEditor(a));
                              setTab('studio');
                            }}
                            className="text-xs text-accent hover:text-accent-hover cursor-pointer"
                          >
                            Edit
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CONTENT LIBRARY */}
          {tab === 'content' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold text-ink">Content Library</h1>
                <button
                  type="button"
                  onClick={() => {
                    setEditor(emptyEditor());
                    setTab('studio');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-accent hover:bg-accent-hover text-slate-950 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Upload New Content
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5 relative">
                  <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={contentSearch}
                    onChange={(e) => setContentSearch(e.target.value)}
                    placeholder="Filter by title or tag..."
                    className="w-full h-10 pl-9 pr-3 bg-surface border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <div className="md:col-span-4">
                  <select
                    value={contentCategoryFilter}
                    onChange={(e) => setContentCategoryFilter(e.target.value as Category | 'All')}
                    className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    <option value="All">All categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <select
                    value={contentStatusFilter}
                    onChange={(e) => setContentStatusFilter(e.target.value as 'all' | PublishStatus)}
                    className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    <option value="all">All statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="bg-surface border border-line rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-line text-xs text-ink-muted">
                      <th className="py-3 px-4 font-medium">Title</th>
                      <th className="py-3 px-4 font-medium">Category</th>
                      <th className="py-3 px-4 font-medium">Type</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-sm">
                    {filteredContent.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-ink-muted">
                          No content matches your current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredContent.map((a) => (
                        <tr key={a.id} className="hover:bg-surface-elevated/40 transition-colors">
                          <td className="py-3 px-4 max-w-[260px]">
                            <div className="flex items-center gap-2">
                              {a.featured && (
                                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                              )}
                              <span className="font-medium text-ink truncate">{a.title}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-ink-muted max-w-[200px] truncate">
                            {a.category}
                          </td>
                          <td className="py-3 px-4 text-xs text-ink-muted whitespace-nowrap">
                            {contentTypeLabel(a.contentType)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              disabled={busyAction === a.id}
                              onClick={() => void handleTogglePublish(a)}
                              className={`text-xs font-medium cursor-pointer hover:underline ${
                                a.status === 'published' ? 'text-emerald-400' : 'text-amber-400'
                              }`}
                            >
                              {a.status === 'published' ? 'Published' : 'Draft'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title={a.featured ? 'Unfeature' : 'Feature on homepage'}
                                onClick={() => void handleToggleFeatured(a)}
                                className="p-2 rounded-lg text-ink-muted hover:text-amber-400 hover:bg-surface-elevated cursor-pointer"
                              >
                                <Star
                                  className={`w-4 h-4 ${a.featured ? 'fill-amber-400 text-amber-400' : ''}`}
                                />
                              </button>
                              <button
                                type="button"
                                title="View on site"
                                onClick={() => onSelectArticle(a)}
                                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-elevated cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Edit"
                                onClick={() => {
                                  setEditor(articleToEditor(a));
                                  setTab('studio');
                                }}
                                className="p-2 rounded-lg text-ink-muted hover:text-accent hover:bg-surface-elevated cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                title="Delete"
                                onClick={() => setDeleteTarget(a)}
                                className="p-2 rounded-lg text-ink-muted hover:text-rose-400 hover:bg-surface-elevated cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* UPLOAD & CONTENT STUDIO */}
          {tab === 'studio' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-ink">
                    {editor.id ? 'Edit Content' : 'Upload & Publish Studio'}
                  </h1>
                  <p className="text-sm text-ink-muted mt-1">
                    Add articles, screenshots, project explanations, and PDF documents. Published
                    items appear immediately on the website.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-ink bg-surface border border-line hover:border-slate-500 rounded-lg cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    Preview
                  </button>
                  {editor.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditor(emptyEditor());
                        setTab('content');
                      }}
                      className="px-3 py-2 text-sm text-ink-muted hover:text-ink cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-surface border border-line rounded-xl p-6 space-y-6">
                {/* Title & Slug */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ed-title" className="block text-xs font-medium text-ink-muted mb-1.5">
                      Title *
                    </label>
                    <input
                      id="ed-title"
                      type="text"
                      value={editor.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setEditor((prev) => ({
                          ...prev,
                          title,
                          slug: prev.slugEdited ? prev.slug : slugify(title),
                        }));
                      }}
                      placeholder="e.g. 3D LiDAR Point Cloud Ground Plane Fitting"
                      className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="ed-slug" className="block text-xs font-medium text-ink-muted mb-1.5">
                      URL Slug *
                    </label>
                    <input
                      id="ed-slug"
                      type="text"
                      value={editor.slug}
                      onChange={(e) =>
                        setEditor((prev) => ({
                          ...prev,
                          slug: slugify(e.target.value),
                          slugEdited: true,
                        }))
                      }
                      placeholder="3d-lidar-point-cloud-guide"
                      className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg font-mono text-xs text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                {/* Category, Type, Read Time */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-6">
                    <label htmlFor="ed-cat" className="block text-xs font-medium text-ink-muted mb-1.5">
                      Category *
                    </label>
                    <select
                      id="ed-cat"
                      value={editor.category}
                      onChange={(e) =>
                        setEditor((prev) => ({ ...prev, category: e.target.value as Category }))
                      }
                      className="w-full h-11 px-3 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label htmlFor="ed-type" className="block text-xs font-medium text-ink-muted mb-1.5">
                      Format *
                    </label>
                    <select
                      id="ed-type"
                      value={editor.contentType}
                      onChange={(e) =>
                        setEditor((prev) => ({
                          ...prev,
                          contentType: e.target.value as ContentType,
                        }))
                      }
                      className="w-full h-11 px-3 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="article">Technical Article</option>
                      <option value="project">Project Case Study</option>
                      <option value="pdf">PDF Resource</option>
                      <option value="image">Visual / Screenshot Guide</option>
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label htmlFor="ed-time" className="block text-xs font-medium text-ink-muted mb-1.5">
                      Read Time (min)
                    </label>
                    <input
                      id="ed-time"
                      type="number"
                      min={1}
                      max={120}
                      value={editor.readTimeMinutes}
                      onChange={(e) =>
                        setEditor((prev) => ({
                          ...prev,
                          readTimeMinutes: Number(e.target.value) || 5,
                        }))
                      }
                      className="w-full h-11 px-3 bg-canvas border border-line rounded-lg text-sm font-mono tabular-nums text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                {/* Summary */}
                <div>
                  <label htmlFor="ed-summary" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Short Description / Summary *
                  </label>
                  <textarea
                    id="ed-summary"
                    rows={2}
                    maxLength={LIMITS.SUMMARY_MAX}
                    value={editor.summary}
                    onChange={(e) => setEditor((prev) => ({ ...prev, summary: e.target.value }))}
                    placeholder="Brief overview shown on cards and search results (10–500 characters)."
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none resize-y"
                  />
                </div>

                {/* Tags & Featured */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-8">
                    <label htmlFor="ed-tags" className="block text-xs font-medium text-ink-muted mb-1.5">
                      Tags (comma-separated, up to 10)
                    </label>
                    <input
                      id="ed-tags"
                      type="text"
                      value={editor.tagsInput}
                      onChange={(e) => setEditor((prev) => ({ ...prev, tagsInput: e.target.value }))}
                      placeholder="LiDAR, 3D Cuboid, QA/QC, CVAT"
                      className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="flex items-center gap-2.5 h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editor.featured}
                        onChange={(e) =>
                          setEditor((prev) => ({ ...prev, featured: e.target.checked }))
                        }
                        className="accent-sky-500 w-4 h-4"
                      />
                      <span>Feature on homepage</span>
                    </label>
                  </div>
                </div>

                {/* File Uploaders: Cover Image + PDF Document */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-line">
                  {/* Cover Image */}
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-ink">Cover Image / Screenshot (max 8 MB)</p>
                    {editor.coverImageUrl ? (
                      <div className="relative rounded-lg overflow-hidden border border-line bg-canvas">
                        <img
                          src={editor.coverImageUrl}
                          alt="Cover preview"
                          className="w-full h-44 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditor((prev) => ({
                              ...prev,
                              coverImageUrl: '',
                              coverImageName: '',
                            }))
                          }
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-canvas/85 border border-line text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          title="Remove cover image"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-36 border border-dashed border-slate-600 rounded-lg bg-canvas hover:border-accent transition-colors cursor-pointer px-4 text-center">
                        {busyAction === 'cover' ? (
                          <Loader2 className="w-5 h-5 animate-spin text-accent mb-2" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-accent mb-2" />
                        )}
                        <span className="text-xs font-medium text-ink">
                          {busyAction === 'cover' ? 'Uploading image...' : 'Upload PNG, JPG, or WEBP'}
                        </span>
                        <input
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                          onChange={(e) => void handleUploadCover(e)}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>

                  {/* PDF Document */}
                  <div className="space-y-3">
                    <p className="text-xs font-medium text-ink">
                      PDF Document / Work Sample (max 15 MB, protected)
                    </p>
                    {editor.attachmentUrl ? (
                      <div className="h-36 rounded-lg border border-line bg-canvas p-4 flex flex-col justify-between">
                        <div className="flex items-start gap-3 min-w-0">
                          <FileText className="w-5 h-5 text-accent shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink truncate">
                              {editor.attachmentName || 'document.pdf'}
                            </p>
                            <p className="text-xs text-ink-muted tabular-nums mt-0.5">
                              {formatBytes(editor.attachmentSize)} · Members only
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setPreviewModalOpen(true)}
                            className="text-xs font-medium text-accent hover:text-accent-hover cursor-pointer"
                          >
                            Preview PDF
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditor((prev) => ({
                                ...prev,
                                attachmentUrl: '',
                                attachmentName: '',
                                attachmentType: '',
                                attachmentSize: 0,
                              }))
                            }
                            className="text-xs text-rose-400 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-36 border border-dashed border-slate-600 rounded-lg bg-canvas hover:border-accent transition-colors cursor-pointer px-4 text-center">
                        {busyAction === 'pdf' ? (
                          <Loader2 className="w-5 h-5 animate-spin text-accent mb-2" />
                        ) : (
                          <Upload className="w-5 h-5 text-accent mb-2" />
                        )}
                        <span className="text-xs font-medium text-ink">
                          {busyAction === 'pdf' ? 'Validating & uploading PDF...' : 'Upload PDF document'}
                        </span>
                        <span className="text-[11px] text-ink-subtle mt-1">
                          Requires sign-in to preview or download
                        </span>
                        <input
                          type="file"
                          accept=".pdf,application/pdf"
                          onChange={(e) => void handleUploadPdf(e)}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Additional Screenshots Gallery */}
                <div className="space-y-3 pt-2 border-t border-line">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-ink">
                      Additional Screenshots Gallery ({editor.galleryUrls.length}/
                      {LIMITS.GALLERY_MAX_COUNT})
                    </p>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:text-accent-hover cursor-pointer">
                      {busyAction === 'gallery' ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      Add Screenshots
                      <input
                        type="file"
                        multiple
                        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                        onChange={(e) => void handleUploadGallery(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  {editor.galleryUrls.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {editor.galleryUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative aspect-[4/3] rounded-lg overflow-hidden border border-line bg-canvas"
                        >
                          <img src={url} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            aria-label="Remove screenshot"
                            onClick={() =>
                              setEditor((prev) => ({
                                ...prev,
                                galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                              }))
                            }
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-canvas/85 text-rose-400 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Markdown Article Editor */}
                <div className="space-y-3 pt-2 border-t border-line">
                  <div className="flex items-center justify-between">
                    <label htmlFor="ed-body" className="text-xs font-medium text-ink">
                      Article / Guide Content (Markdown supported)
                    </label>
                    <div className="inline-flex bg-canvas border border-line rounded-lg p-0.5">
                      <button
                        type="button"
                        onClick={() => setEditorPane('write')}
                        className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                          editorPane === 'write'
                            ? 'bg-surface-elevated text-ink'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorPane('preview')}
                        className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                          editorPane === 'preview'
                            ? 'bg-surface-elevated text-ink'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        Live Preview
                      </button>
                    </div>
                  </div>

                  {editorPane === 'write' ? (
                    <textarea
                      id="ed-body"
                      rows={12}
                      maxLength={LIMITS.BODY_MAX}
                      value={editor.body}
                      onChange={(e) => setEditor((prev) => ({ ...prev, body: e.target.value }))}
                      placeholder={`## Overview\nExplain your workflow, annotation rules, tools, edge cases, and lessons learned...\n\n- Key guideline 1\n- Key guideline 2`}
                      className="w-full p-4 bg-canvas border border-line rounded-lg font-mono text-sm text-ink leading-relaxed focus:border-accent focus:outline-none resize-y"
                    />
                  ) : (
                    <div className="min-h-[260px] p-5 bg-canvas border border-line rounded-lg article-prose">
                      {editor.body.trim() ? (
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{editor.body}</ReactMarkdown>
                      ) : (
                        <p className="text-ink-subtle italic">Nothing written yet.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-ink-subtle">
                    Status: <strong className="text-ink">{editor.status}</strong>
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleSaveArticle('draft')}
                      className="px-5 py-2.5 text-sm font-medium text-ink bg-surface-elevated border border-line hover:border-slate-500 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      Save as Draft
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleSaveArticle('published')}
                      className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-accent hover:bg-accent-hover text-slate-950 rounded-lg cursor-pointer disabled:opacity-60"
                    >
                      {busyAction === 'save' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Globe className="w-4 h-4" />
                      )}
                      {editor.id ? 'Save & Publish' : 'Publish Now'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CONTACT MESSAGES */}
          {tab === 'messages' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-ink">Contact Messages</h1>
              {loadingAdminData ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-accent" />
                </div>
              ) : messages.length === 0 ? (
                <div className="bg-surface border border-line rounded-xl p-10 text-center text-sm text-ink-muted">
                  No messages received yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {messages.map((msg) => (
                    <div key={msg.id} className="bg-surface border border-line rounded-xl p-5">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-semibold text-ink">{msg.subject}</h2>
                            {msg.status === 'new' && (
                              <span className="text-xs font-medium text-accent">New</span>
                            )}
                          </div>
                          <p className="text-xs text-ink-muted mt-0.5">
                            {msg.name} · {msg.email}
                            {msg.createdAt ? ` · ${formatTimestamp(msg.createdAt)}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {msg.status === 'new' && (
                            <button
                              type="button"
                              onClick={() => void handleMarkMessageRead(msg)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink bg-surface-elevated border border-line hover:border-accent rounded-lg cursor-pointer"
                            >
                              <MailOpen className="w-3.5 h-3.5" />
                              Mark Read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteMessage(msg)}
                            className="p-1.5 text-ink-muted hover:text-rose-400 cursor-pointer"
                            title="Delete message"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {msg.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REGISTERED USERS */}
          {tab === 'users' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-ink">Registered Users</h1>
              <div className="bg-surface border border-line rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-line text-xs text-ink-muted">
                      <th className="py-3 px-4 font-medium">Name</th>
                      <th className="py-3 px-4 font-medium">Email</th>
                      <th className="py-3 px-4 font-medium">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-sm">
                    {registeredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="py-10 text-center text-ink-muted">
                          No registered learner accounts yet.
                        </td>
                      </tr>
                    ) : (
                      registeredUsers.map((u) => (
                        <tr key={u.uid} className="hover:bg-surface-elevated/40">
                          <td className="py-3 px-4 font-medium text-ink">{u.displayName}</td>
                          <td className="py-3 px-4 text-ink-muted">{u.email}</td>
                          <td className="py-3 px-4 text-xs text-ink-subtle tabular-nums">
                            {formatTimestamp(u.createdAt) || '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SITE PROFILE SETTINGS */}
          {tab === 'settings' && (
            <div className="space-y-6 max-w-2xl">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">Site Profile</h1>
                <p className="text-sm text-ink-muted mt-1">
                  Customize your homepage headline, introduction, and About bio without touching
                  code.
                </p>
              </div>
              <form
                onSubmit={(e) => void handleSaveSettings(e)}
                className="bg-surface border border-line rounded-xl p-6 space-y-4"
              >
                <div>
                  <label htmlFor="st-headline" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Homepage Headline
                  </label>
                  <input
                    id="st-headline"
                    type="text"
                    value={settingsForm.headline}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, headline: e.target.value }))
                    }
                    className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="st-sub" className="block text-xs font-medium text-ink-muted mb-1.5">
                    Homepage Subheadline
                  </label>
                  <textarea
                    id="st-sub"
                    rows={3}
                    value={settingsForm.subheadline}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, subheadline: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="st-name" className="block text-xs font-medium text-ink-muted mb-1.5">
                      Author / Brand Name
                    </label>
                    <input
                      id="st-name"
                      type="text"
                      value={settingsForm.authorName}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, authorName: e.target.value }))
                      }
                      className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="st-role" className="block text-xs font-medium text-ink-muted mb-1.5">
                      Role / Subtitle
                    </label>
                    <input
                      id="st-role"
                      type="text"
                      value={settingsForm.authorRole}
                      onChange={(e) =>
                        setSettingsForm((prev) => ({ ...prev, authorRole: e.target.value }))
                      }
                      className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="st-bio" className="block text-xs font-medium text-ink-muted mb-1.5">
                    About Page Bio
                  </label>
                  <textarea
                    id="st-bio"
                    rows={6}
                    value={settingsForm.aboutBio}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, aboutBio: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-canvas border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyAction === 'settings'}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-accent hover:bg-accent-hover text-slate-950 font-medium text-sm rounded-lg cursor-pointer disabled:opacity-60"
                >
                  {busyAction === 'settings' && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Site Profile
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-5"
        >
          <div className="bg-surface border border-line rounded-2xl max-w-md w-full p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Delete content?</h2>
              <p className="text-sm text-ink-muted mt-2 leading-relaxed">
                This will permanently remove <strong>{deleteTarget.title}</strong> and any uploaded
                cover image or PDF file attached to it.
              </p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm text-ink-muted hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction === 'delete'}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium rounded-lg cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'delete' && <Loader2 className="w-4 h-4 animate-spin" />}
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-Publish Preview Modal */}
      {previewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/85 overflow-y-auto p-4 sm:p-8"
        >
          <div className="max-w-3xl mx-auto bg-canvas border border-line rounded-2xl overflow-hidden my-6">
            <div className="px-6 py-4 border-b border-line flex items-center justify-between bg-surface">
              <span className="text-sm font-semibold text-ink">Pre-Publish Preview</span>
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs text-accent font-medium mb-2">
                  {editor.category} · {contentTypeLabel(editor.contentType)}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  {editor.title || 'Untitled publication'}
                </h2>
                <p className="text-sm text-ink-muted mt-3">
                  {editor.summary || 'Short summary will appear here.'}
                </p>
              </div>
              {editor.coverImageUrl && isSafeUrl(editor.coverImageUrl) && (
                <img
                  src={editor.coverImageUrl}
                  alt="Cover preview"
                  className="w-full max-h-[380px] object-cover rounded-xl border border-line"
                />
              )}
              {editor.body.trim() && (
                <div className="article-prose">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{editor.body}</ReactMarkdown>
                </div>
              )}
              {editor.attachmentUrl && (
                <PdfViewer
                  url={editor.attachmentUrl}
                  fileName={editor.attachmentName || 'document.pdf'}
                  fileSize={editor.attachmentSize}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
