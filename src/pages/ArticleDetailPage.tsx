import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Edit3,
  Lock,
  Maximize2,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArticleCard } from '../components/ArticleCard';
import { PdfViewer } from '../components/PdfViewer';
import { useAuth } from '../context/AuthContext';
import {
  contentTypeLabel,
  formatTimestamp,
  isSafeUrl,
  type AppRoute,
  type Article,
} from '../types';

interface ArticleDetailPageProps {
  article: Article;
  allArticles: Article[];
  isBookmarked: boolean;
  onToggleBookmark: (article: Article) => Promise<void>;
  onBack: () => void;
  onNavigate: (route: AppRoute) => void;
  onSelectArticle: (article: Article) => void;
  onEditArticle?: (article: Article) => void;
}

export function ArticleDetailPage({
  article,
  allArticles,
  isBookmarked,
  onToggleBookmark,
  onBack,
  onNavigate,
  onSelectArticle,
  onEditArticle,
}: ArticleDetailPageProps) {
  const { user, isAdmin } = useAuth();
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [article.id]);

  useEffect(() => {
    if (!lightboxUrl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxUrl(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxUrl]);

  const related = allArticles
    .filter(
      (a) =>
        a.id !== article.id &&
        a.status === 'published' &&
        a.category === article.category,
    )
    .slice(0, 3);

  const dateLabel = formatTimestamp(article.updatedAt || article.createdAt);
  const gallery = (article.galleryUrls || []).filter((u) => isSafeUrl(u));

  const handleBookmark = async () => {
    if (!user) {
      onNavigate('signin');
      return;
    }
    setBookmarkBusy(true);
    try {
      await onToggleBookmark(article);
    } finally {
      setBookmarkBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-5 sm:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to library
        </button>

        <div className="flex items-center gap-3">
          {isAdmin && onEditArticle && (
            <button
              type="button"
              onClick={() => onEditArticle(article)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-line hover:border-slate-500 rounded-lg transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5 text-accent" />
              Edit in Studio
            </button>
          )}
          {article.status === 'published' && (
            <button
              type="button"
              onClick={() => void handleBookmark()}
              disabled={bookmarkBusy}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isBookmarked
                  ? 'border-accent bg-accent/15 text-accent-hover'
                  : 'border-line bg-surface text-ink-muted hover:text-ink hover:border-slate-500'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-3.5 h-3.5" />
              ) : (
                <Bookmark className="w-3.5 h-3.5" />
              )}
              {isBookmarked ? 'Saved' : 'Save'}
            </button>
          )}
        </div>
      </div>

      {/* Header */}
      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted mb-3">
          <span className="text-accent font-medium">{article.category}</span>
          <span aria-hidden="true" className="text-ink-subtle">
            ·
          </span>
          <span>{contentTypeLabel(article.contentType)}</span>
          <span aria-hidden="true" className="text-ink-subtle">
            ·
          </span>
          <span className="tabular-nums">{article.readTimeMinutes} min read</span>
          {dateLabel && (
            <>
              <span aria-hidden="true" className="text-ink-subtle">
                ·
              </span>
              <span>{dateLabel}</span>
            </>
          )}
          {article.status === 'draft' && (
            <>
              <span aria-hidden="true" className="text-ink-subtle">
                ·
              </span>
              <span className="text-amber-400 font-medium">Draft Preview</span>
            </>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight mb-4">
          {article.title}
        </h1>

        <p className="text-base sm:text-lg text-ink-muted leading-relaxed mb-5">
          {article.summary}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line text-xs text-ink-subtle">
          <span>Published by {article.authorName}</span>
          {article.tags && article.tags.length > 0 && (
            <span>{article.tags.join(' · ')}</span>
          )}
        </div>
      </header>

      {/* Cover Image */}
      {article.coverImageUrl && isSafeUrl(article.coverImageUrl) && (
        <figure className="mb-10">
          <div className="relative rounded-xl overflow-hidden border border-line bg-surface group">
            <img
              src={article.coverImageUrl}
              alt={article.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[520px] object-cover"
            />
            {user && (
              <button
                type="button"
                onClick={() => setLightboxUrl(article.coverImageUrl || null)}
                aria-label="Expand image"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-canvas/80 backdrop-blur border border-white/15 text-xs font-medium text-ink opacity-90 hover:opacity-100 hover:border-accent transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                View Full Size
              </button>
            )}
          </div>
        </figure>
      )}

      {/* Protected Content Gate */}
      {!user ? (
        <section className="bg-surface border border-line rounded-xl p-8 sm:p-10 text-center my-8">
          <div className="w-12 h-12 rounded-lg bg-surface-elevated border border-line flex items-center justify-center mx-auto mb-5 text-accent">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="font-display text-xl font-semibold text-ink mb-2">
            Sign in to access full content
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed max-w-md mx-auto mb-6">
            Registered members get complete access to full technical articles, high-resolution
            annotation screenshots, project documentation, and downloadable PDF guides.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('signin')}
              className="px-6 py-2.5 text-sm font-medium bg-accent hover:bg-accent-hover text-slate-950 rounded-lg transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="px-6 py-2.5 text-sm font-medium text-ink border border-line hover:border-slate-500 rounded-lg transition-colors cursor-pointer"
            >
              Create Free Account
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-10">
          {/* Article Markdown Body */}
          {article.body && article.body.trim().length > 0 && (
            <div className="article-prose">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{article.body}</ReactMarkdown>
            </div>
          )}

          {/* Attached Secure PDF Preview & Download */}
          {article.attachmentUrl && isSafeUrl(article.attachmentUrl) && (
            <section className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-ink">
                Attached Document
              </h2>
              <PdfViewer
                url={article.attachmentUrl}
                fileName={article.attachmentName || 'resource.pdf'}
                fileSize={article.attachmentSize}
              />
            </section>
          )}

          {/* Screenshot / Image Gallery */}
          {gallery.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-ink">
                Screenshots &amp; Visual Samples
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {gallery.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setLightboxUrl(url)}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-line bg-surface cursor-pointer"
                  >
                    <img
                      src={url}
                      alt={`${article.title} sample ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-lg bg-canvas/75 border border-white/15 flex items-center justify-center text-ink">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Related Resources */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-line">
          <h2 className="font-display text-2xl font-bold text-ink tracking-tight mb-6">
            More in {article.category}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <ArticleCard key={item.id} article={item} onSelect={onSelectArticle} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Close preview"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 w-11 h-11 rounded-lg bg-surface border border-line text-ink flex items-center justify-center hover:border-accent cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full resolution preview"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] object-contain rounded-lg border border-line"
          />
        </div>
      )}
    </div>
  );
}
