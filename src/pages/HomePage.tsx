import { ArrowRight, ArrowUpRight, BookOpen, Shield } from 'lucide-react';
import { ArticleCard } from '../components/ArticleCard';
import { useAuth } from '../context/AuthContext';
import {
  CATEGORIES,
  GENERATED_IMAGES,
  type AppRoute,
  type Article,
  type Category,
  type SiteSettings,
} from '../types';

interface HomePageProps {
  articles: Article[];
  loading: boolean;
  siteSettings: SiteSettings;
  onNavigate: (route: AppRoute, params?: { category?: Category }) => void;
  onSelectArticle: (article: Article) => void;
}

const FOCUS_HIGHLIGHTS: {
  title: string;
  description: string;
  category: Category;
  image: string;
}[] = [
  {
    title: '2D Image Annotation',
    description:
      'Pixel-tight bounding boxes, lane polylines, and multi-class urban traffic detection taxonomies.',
    category: '2D Image Annotation',
    image: GENERATED_IMAGES.detection2d,
  },
  {
    title: '3D LiDAR Cuboid Labeling',
    description:
      '7-DoF bounding boxes across sparse point clouds with precise yaw, elevation, and occlusion tracking.',
    category: '3D Bounding Box / Cuboid Annotation',
    image: GENERATED_IMAGES.cuboid3d,
  },
  {
    title: 'Semantic Segmentation',
    description:
      'Zero-gap pixel masks separating drivable surfaces, curbs, vehicles, vegetation, and pedestrians.',
    category: 'Semantic Segmentation',
    image: GENERATED_IMAGES.segmentation,
  },
  {
    title: 'Autonomous Sensor Fusion',
    description:
      'Calibrated LiDAR, radar, and surround-camera sequence workflows for ADAS and AV perception.',
    category: 'Autonomous Vehicle Data Annotation',
    image: GENERATED_IMAGES.sensorRig,
  },
];

export function HomePage({
  articles,
  loading,
  siteSettings,
  onNavigate,
  onSelectArticle,
}: HomePageProps) {
  const { user, isAdmin } = useAuth();

  const publishedArticles = articles.filter((a) => a.status === 'published');
  const featuredArticles = publishedArticles.filter((a) => a.featured).slice(0, 6);
  const recentArticles =
    featuredArticles.length > 0 ? featuredArticles : publishedArticles.slice(0, 6);

  const pdfCount = publishedArticles.filter(
    (a) => a.contentType === 'pdf' || Boolean(a.attachmentUrl),
  ).length;
  const projectCount = publishedArticles.filter((a) => a.contentType === 'project').length;

  const countByCategory = (category: Category) =>
    publishedArticles.filter((a) => a.category === category).length;

  return (
    <div>
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-12 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-accent tracking-wide mb-4">
              {siteSettings.authorRole}
            </p>
            <h1 className="font-display font-bold text-ink tracking-tight leading-[1.08] text-[clamp(2.25rem,4vw,3.5rem)] mb-5">
              {siteSettings.headline}
            </h1>
            <p className="text-base text-ink-muted leading-relaxed max-w-xl mb-8">
              {siteSettings.subheadline}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-accent hover:bg-accent-hover text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Library
                <ArrowRight className="w-4 h-4" />
              </button>
              {!user ? (
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-ink border border-line hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Free Account
                </button>
              ) : isAdmin ? (
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-ink border border-line hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-accent" />
                  Open Admin Dashboard
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('bookmarks')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-ink border border-line hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-accent" />
                  View Saved Library
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full lg:min-h-[400px] w-full rounded-2xl overflow-hidden border border-line bg-surface">
              <img
                src={GENERATED_IMAGES.hero}
                alt="Autonomous vehicle navigating an intersection with 3D LiDAR point cloud bounding boxes"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-canvas/70 via-transparent to-transparent"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip */}
        <div className="mt-12 pt-8 border-t border-line grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
              {loading ? '—' : publishedArticles.length}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Published Resources</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
              {CATEGORIES.length}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Knowledge Categories</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
              {loading ? '—' : projectCount}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Project Case Studies</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-ink tabular-nums">
              {loading ? '—' : pdfCount}
            </p>
            <p className="mt-1 text-xs text-ink-muted">Downloadable PDFs</p>
          </div>
        </div>
      </section>

      {/* Featured / Latest Content (dynamically driven from Firestore) */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {featuredArticles.length > 0 ? 'Featured Knowledge' : 'Latest Publications'}
            </h2>
            <p className="mt-2 text-sm text-ink-muted max-w-xl">
              Articles, project breakdowns, screenshots, and PDF guides published directly from the
              platform workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all content
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-surface border border-line rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-surface-elevated" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/3 bg-surface-elevated rounded" />
                  <div className="h-5 w-4/5 bg-surface-elevated rounded" />
                  <div className="h-3 w-full bg-surface-elevated rounded" />
                  <div className="h-3 w-2/3 bg-surface-elevated rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : recentArticles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentArticles.map((article) => (
              <ArticleCard key={article.id} article={article} onSelect={onSelectArticle} />
            ))}
          </div>
        ) : (
          <div className="bg-surface border border-line rounded-xl p-10 text-center max-w-2xl mx-auto">
            <h3 className="font-display text-lg font-semibold text-ink mb-2">
              No published resources yet
            </h3>
            <p className="text-sm text-ink-muted leading-relaxed mb-6">
              Sign in through the Admin Dashboard to publish your first Data Annotation article,
              project walkthrough, screenshot guide, or PDF document.
            </p>
            <button
              type="button"
              onClick={() => onNavigate(isAdmin ? 'admin' : 'admin-login')}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-accent hover:bg-accent-hover text-slate-950 rounded-lg transition-colors cursor-pointer"
            >
              {isAdmin ? 'Go to Admin Dashboard' : 'Admin Login'}
            </button>
          </div>
        )}
      </section>

      {/* Core Perception Focus Areas */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-line">
        <div className="mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
            Core Annotation Disciplines
          </h2>
          <p className="mt-2 text-sm text-ink-muted max-w-xl">
            Hands-on workflows spanning camera perception, LiDAR point clouds, pixel segmentation,
            and autonomous driving sensor fusion.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {FOCUS_HIGHLIGHTS.map((item) => {
            const count = countByCategory(item.category);
            return (
              <button
                key={item.category}
                type="button"
                onClick={() => onNavigate('explore', { category: item.category })}
                className="group relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-line bg-surface text-left cursor-pointer"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-canvas/95 via-canvas/45 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                  <div className="max-w-md">
                    <p className="text-xs text-accent font-medium tabular-nums mb-1">
                      {count} {count === 1 ? 'resource' : 'resources'}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-ink mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-lg border border-white/20 bg-canvas/60 flex items-center justify-center text-ink group-hover:border-accent group-hover:text-accent transition-colors shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 14 Knowledge Categories Index */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Knowledge Curriculum
            </h2>
            <p className="mt-2 text-sm text-ink-muted max-w-xl">
              Explore all 14 structured categories covering foundational concepts, industry tools,
              practical experience, and interview preparation.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 border-t border-line">
          {CATEGORIES.map((category, index) => {
            const count = countByCategory(category);
            const num = String(index + 1).padStart(2, '0');
            return (
              <button
                key={category}
                type="button"
                onClick={() => onNavigate('explore', { category })}
                className={`group flex items-center justify-between gap-4 py-4 px-2 sm:px-4 border-b border-line hover:bg-surface/60 transition-colors text-left cursor-pointer ${
                  index % 2 === 0 ? 'md:border-r md:border-line' : ''
                }`}
              >
                <div className="flex items-baseline gap-4 min-w-0">
                  <span className="font-mono text-xs text-ink-subtle tabular-nums shrink-0">
                    {num}.
                  </span>
                  <span className="text-sm sm:text-base font-medium text-ink group-hover:text-accent transition-colors truncate">
                    {category}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs text-ink-muted tabular-nums">{count}</span>
                  <ArrowUpRight className="w-4 h-4 text-ink-subtle group-hover:text-accent transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
