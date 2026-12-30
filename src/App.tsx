import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import { AdminDashboard } from './pages/AdminDashboard';
import { ArticleDetailPage } from './pages/ArticleDetailPage';
import {
  AdminLoginPage,
  ForgotPasswordPage,
  SignInPage,
  SignUpPage,
} from './pages/AuthPages';
import { BookmarksPage } from './pages/BookmarksPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/StaticPages';
import {
  DEFAULT_SITE_SETTINGS,
  type AppRoute,
  type Article,
  type BookmarkItem,
  type Category,
  type SiteSettings,
} from './types';

function AppShell() {
  const { user, authReady, isAdmin } = useAuth();
  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [editArticle, setEditArticle] = useState<Article | null>(null);

  const [articles, setArticles] = useState<Article[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);

  // Live subscription to articles: admins see drafts + published; everyone else sees strictly published
  useEffect(() => {
    if (!authReady) return;
    setLoadingArticles(true);

    const q = isAdmin
      ? query(collection(db, 'articles'), limit(100))
      : query(collection(db, 'articles'), where('status', '==', 'published'), limit(100));

    const toMillis = (v: unknown): number => {
      if (v && typeof v === 'object' && 'toMillis' in v && typeof (v as { toMillis: () => number }).toMillis === 'function') {
        return (v as { toMillis: () => number }).toMillis();
      }
      if (v instanceof Date) return v.getTime();
      return 0;
    };

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Article, 'id'>),
          }))
          .sort((a, b) => toMillis(b.updatedAt || b.createdAt) - toMillis(a.updatedAt || a.createdAt));
        setArticles(rows);
        setLoadingArticles(false);
        setActiveArticle((cur) => {
          if (!cur) return cur;
          return rows.find((r) => r.id === cur.id) || cur;
        });
      },
      (err) => {
        setLoadingArticles(false);
        handleFirestoreError(err, OperationType.LIST, 'articles');
      },
    );

    return unsubscribe;
  }, [authReady, isAdmin]);

  // Fetch editable site profile settings once
  useEffect(() => {
    let active = true;
    getDoc(doc(db, 'siteSettings', 'profile'))
      .then((snap) => {
        if (active && snap.exists()) {
          setSiteSettings(snap.data() as SiteSettings);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load user bookmarks when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setBookmarks([]);
      return;
    }
    const path = `bookmarks/${user.uid}/items`;
    const unsubscribe = onSnapshot(
      query(collection(db, path), limit(100)),
      (snap) => {
        setBookmarks(snap.docs.map((d) => d.data() as BookmarkItem));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsubscribe;
  }, [authReady, user]);

  const navigate = useCallback((nextRoute: AppRoute, params?: { category?: Category | 'All' }) => {
    if (params?.category) {
      setSelectedCategory(params.category);
    } else if (nextRoute === 'explore' && !params?.category) {
      setSelectedCategory('All');
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectArticle = useCallback((article: Article) => {
    setActiveArticle(article);
    setRoute('article');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleEditArticle = useCallback((article: Article) => {
    setEditArticle(article);
    setRoute('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleBookmark = useCallback(
    async (article: Article) => {
      if (!user) return;
      const ref = doc(db, 'bookmarks', user.uid, 'items', article.id);
      const exists = bookmarks.some((b) => b.articleId === article.id);
      try {
        if (exists) {
          await deleteDoc(ref);
        } else {
          await setDoc(ref, {
            articleId: article.id,
            title: article.title.slice(0, 180),
            category: article.category.slice(0, 100),
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          exists ? OperationType.DELETE : OperationType.CREATE,
          `bookmarks/${user.uid}/items/${article.id}`,
        );
      }
    },
    [user, bookmarks],
  );

  const isCurrentBookmarked = Boolean(
    activeArticle && bookmarks.some((b) => b.articleId === activeArticle.id),
  );

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Navbar currentRoute={route} onNavigate={navigate} />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            articles={articles}
            loading={loadingArticles}
            siteSettings={siteSettings}
            onNavigate={navigate}
            onSelectArticle={handleSelectArticle}
          />
        )}

        {route === 'explore' && (
          <ExplorePage
            key={selectedCategory}
            articles={articles}
            loading={loadingArticles}
            initialCategory={selectedCategory}
            onSelectArticle={handleSelectArticle}
          />
        )}

        {route === 'article' && activeArticle && (
          <ArticleDetailPage
            article={activeArticle}
            allArticles={articles}
            isBookmarked={isCurrentBookmarked}
            onToggleBookmark={handleToggleBookmark}
            onBack={() => navigate('explore')}
            onNavigate={navigate}
            onSelectArticle={handleSelectArticle}
            onEditArticle={handleEditArticle}
          />
        )}

        {route === 'bookmarks' && (
          <BookmarksPage
            bookmarks={bookmarks}
            articles={articles}
            onSelectArticle={handleSelectArticle}
            onNavigate={navigate}
          />
        )}

        {route === 'signin' && <SignInPage onNavigate={navigate} />}
        {route === 'signup' && <SignUpPage onNavigate={navigate} />}
        {route === 'forgot-password' && <ForgotPasswordPage onNavigate={navigate} />}
        {route === 'admin-login' && <AdminLoginPage onNavigate={navigate} />}

        {route === 'admin' && (
          <AdminDashboard
            articles={articles}
            siteSettings={siteSettings}
            initialEditArticle={editArticle}
            onClearInitialEdit={() => setEditArticle(null)}
            onNavigate={navigate}
            onSelectArticle={handleSelectArticle}
            onSiteSettingsUpdated={setSiteSettings}
          />
        )}

        {route === 'about' && <AboutPage siteSettings={siteSettings} onNavigate={navigate} />}
        {route === 'contact' && <ContactPage />}
        {route === 'privacy' && <PrivacyPage />}
        {route === 'terms' && <TermsPage />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
