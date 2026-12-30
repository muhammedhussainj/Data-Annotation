import { Bookmark } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import { useAuth } from '../context/AuthContext';
import type { AppRoute, Article, BookmarkItem } from '../types';

interface BookmarksPageProps {
  bookmarks: BookmarkItem[];
  articles: Article[];
  onSelectArticle: (article: Article) => void;
  onNavigate: (route: AppRoute) => void;
}

export function BookmarksPage({
  bookmarks,
  articles,
  onSelectArticle,
  onNavigate,
}: BookmarksPageProps) {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-20 text-center">
        <Bookmark className="w-8 h-8 text-accent mx-auto mb-4" />
        <h1 className="font-display text-2xl font-bold text-ink mb-2">Sign in to view saved items</h1>
        <p className="text-sm text-ink-muted mb-6">
          Bookmark articles, LiDAR guides, and downloadable PDFs to revisit them anytime.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('signin')}
          className="px-6 py-2.5 text-sm font-medium bg-accent text-slate-950 rounded-lg cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const savedIds = new Set(bookmarks.map((b) => b.articleId));
  const savedArticles = articles.filter((a) => a.status === 'published' && savedIds.has(a.id));

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
      <div className="mb-10">
        <h1 className="font-display text-3xl font-bold text-ink tracking-tight">Saved Library</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Your bookmarked articles, project walkthroughs, and learning resources.
        </p>
      </div>

      {savedArticles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {savedArticles.map((article) => (
            <ArticleCard key={article.id} article={article} onSelect={onSelectArticle} />
          ))}
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-xl p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-ink mb-2">
            No saved resources yet
          </h2>
          <p className="text-sm text-ink-muted mb-6">
            Open any article or PDF resource and click Save to keep it in your personal library.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="px-5 py-2.5 text-sm font-medium bg-accent text-slate-950 rounded-lg cursor-pointer"
          >
            Explore Library
          </button>
        </div>
      )}
    </div>
  );
}
