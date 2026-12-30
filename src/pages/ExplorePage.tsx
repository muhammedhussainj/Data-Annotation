import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import { CATEGORIES, type Article, type Category, type ContentType } from '../types';

interface ExplorePageProps {
  articles: Article[];
  loading: boolean;
  initialCategory?: Category | 'All';
  onSelectArticle: (article: Article) => void;
}

const TYPE_TABS: { label: string; value: ContentType | 'all' }[] = [
  { label: 'All Formats', value: 'all' },
  { label: 'Articles', value: 'article' },
  { label: 'Projects', value: 'project' },
  { label: 'PDFs', value: 'pdf' },
  { label: 'Visuals', value: 'image' },
];

export function ExplorePage({
  articles,
  loading,
  initialCategory = 'All',
  onSelectArticle,
}: ExplorePageProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | 'All'>(initialCategory);
  const [contentType, setContentType] = useState<ContentType | 'all'>('all');
  const [selectedTag, setSelectedTag] = useState<string>('');

  const published = useMemo(
    () => articles.filter((a) => a.status === 'published'),
    [articles],
  );

  const popularTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of published) {
      for (const t of a.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tag]) => tag);
  }, [published]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return published.filter((article) => {
      if (category !== 'All' && article.category !== category) return false;
      if (contentType !== 'all' && article.contentType !== contentType) return false;
      if (selectedTag && !(article.tags || []).includes(selectedTag)) return false;
      if (!q) return true;
      const haystack = [
        article.title,
        article.summary,
        article.category,
        article.body,
        ...(article.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [published, search, category, contentType, selectedTag]);

  const hasFilters = Boolean(search || category !== 'All' || contentType !== 'all' || selectedTag);

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setContentType('all');
    setSelectedTag('');
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
          Knowledge Library
        </h1>
        <p className="mt-2 text-sm text-ink-muted max-w-2xl">
          Search across articles, 2D/3D annotation walkthroughs, downloadable PDF guides, and
          project documentation.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="space-y-4 mb-10 pb-8 border-b border-line">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 relative">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search titles, topics, tools, or tags..."
              className="w-full h-11 pl-10 pr-4 bg-surface border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div className="lg:col-span-6">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category | 'All')}
              className="w-full h-11 px-3.5 bg-surface border border-line rounded-lg text-sm text-ink focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value="All">All 14 Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Segmented Format Filter */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface border border-line rounded-lg">
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setContentType(tab.value)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  contentType === tab.value
                    ? 'bg-accent text-slate-950'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs text-ink-muted">
            <span className="tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'result' : 'results'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-accent hover:text-accent-hover cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Tag Filter Buttons */}
        {popularTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-ink-subtle mr-1">Topics:</span>
            {popularTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? '' : tag)}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-accent bg-accent/15 text-accent-hover'
                      : 'border-line text-ink-muted hover:text-ink hover:border-slate-600'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="bg-surface border border-line rounded-xl overflow-hidden animate-pulse"
            >
              <div className="aspect-[4/3] bg-surface-elevated" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-1/3 bg-surface-elevated rounded" />
                <div className="h-5 w-4/5 bg-surface-elevated rounded" />
                <div className="h-3 w-full bg-surface-elevated rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((article) => (
            <ArticleCard key={article.id} article={article} onSelect={onSelectArticle} />
          ))}
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-xl p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-ink mb-2">
            No matching resources found
          </h2>
          <p className="text-sm text-ink-muted mb-6">
            {hasFilters
              ? 'Try clearing your search or selecting a different category.'
              : 'New articles, images, and PDF guides published by the admin will appear here automatically.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 text-sm font-medium bg-accent text-slate-950 rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
