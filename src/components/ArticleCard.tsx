import { useState } from 'react';
import { ArrowUpRight, Box, FileText, Image as ImageIcon, Layers } from 'lucide-react';
import { contentTypeLabel, formatTimestamp, isSafeUrl, type Article } from '../types';

interface ArticleCardProps {
  article: Article;
  onSelect: (article: Article) => void;
}

function FallbackIcon({ type }: { type: Article['contentType'] }) {
  switch (type) {
    case 'pdf':
      return <FileText className="w-8 h-8 text-accent/70" />;
    case 'image':
      return <ImageIcon className="w-8 h-8 text-accent/70" />;
    case 'project':
      return <Box className="w-8 h-8 text-accent/70" />;
    default:
      return <Layers className="w-8 h-8 text-accent/70" />;
  }
}

export function ArticleCard({ article, onSelect }: ArticleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(article.coverImageUrl && isSafeUrl(article.coverImageUrl) && !imgFailed);
  const dateLabel = formatTimestamp(article.createdAt || article.updatedAt);

  return (
    <article
      onClick={() => onSelect(article)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(article);
        }
      }}
      tabIndex={0}
      role="button"
      className="group flex flex-col bg-surface border border-line rounded-xl overflow-hidden hover:border-slate-600 transition-colors cursor-pointer text-left h-full"
    >
      <div className="relative aspect-[4/3] w-full bg-surface-elevated overflow-hidden shrink-0">
        {showImage ? (
          <img
            src={article.coverImageUrl}
            alt={article.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-surface-elevated via-surface to-canvas text-center">
            <FallbackIcon type={article.contentType} />
            <span className="mt-3 text-xs text-ink-subtle line-clamp-1">{article.category}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col flex-1 p-5">
        {/* Clean unboxed metadata with typographic separators */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-ink-muted mb-2.5">
          <span className="text-accent font-medium">{contentTypeLabel(article.contentType)}</span>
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
        </div>

        <h3 className="font-display text-lg font-semibold text-ink leading-snug group-hover:text-accent-hover transition-colors mb-2 line-clamp-2">
          {article.title}
        </h3>

        <p className="text-sm text-ink-muted leading-relaxed line-clamp-3 mb-5 flex-1">
          {article.summary}
        </p>

        <div className="pt-3 border-t border-line-subtle flex items-center justify-between gap-3 text-xs">
          <span className="text-ink-subtle truncate">{article.category}</span>
          <span className="inline-flex items-center gap-1 font-medium text-ink group-hover:text-accent transition-colors whitespace-nowrap shrink-0">
            Read
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
