import { useState } from 'react';
import { Bookmark, ChevronDown, LayoutDashboard, LogOut, Menu, Shield, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute, Category } from '../types';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, params?: { category?: Category | 'All' }) => void;
}

export function Navbar({ currentRoute, onNavigate }: NavbarProps) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: { label: string; route: AppRoute }[] = [
    { label: 'Home', route: 'home' },
    { label: 'Explore', route: 'explore' },
    { label: 'About', route: 'about' },
    { label: 'Contact', route: 'contact' },
  ];

  const handleLink = (route: AppRoute) => {
    setMobileOpen(false);
    setMenuOpen(false);
    onNavigate(route);
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await signOut();
    onNavigate('home');
  };

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Account';

  return (
    <header className="sticky top-0 z-40 w-full bg-canvas/90 backdrop-blur-md border-b border-line">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-display text-lg font-bold tracking-tight text-ink hover:text-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Data Annotation
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const active =
              currentRoute === item.route ||
              (item.route === 'explore' && currentRoute === 'article');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleLink(item.route)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b ${
                  active
                    ? 'text-ink border-accent'
                    : 'text-ink-muted border-transparent hover:text-ink hover:border-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          {user && !isAdmin && (
            <button
              type="button"
              onClick={() => handleLink('bookmarks')}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b ${
                currentRoute === 'bookmarks'
                  ? 'text-ink border-accent'
                  : 'text-ink-muted border-transparent hover:text-ink hover:border-slate-600'
              }`}
            >
              Saved
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLink('admin')}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b ${
                currentRoute === 'admin'
                  ? 'text-accent-hover border-accent'
                  : 'text-accent border-transparent hover:text-accent-hover'
              }`}
            >
              Dashboard
            </button>
          )}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0 relative">
          {!user ? (
            <button
              type="button"
              onClick={() => handleLink('signin')}
              className="px-4 py-2 text-sm font-medium bg-accent hover:bg-accent-hover text-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-ink bg-surface border border-line hover:border-slate-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[200px]"
              >
                <span className="truncate">{displayName}</span>
                <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />
              </button>
              {menuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-surface border border-line rounded-xl py-1.5 z-20 shadow-xl shadow-black/40">
                    <div className="px-4 py-2.5 border-b border-line">
                      <p className="text-sm font-medium text-ink truncate">{displayName}</p>
                      <p className="text-xs text-ink-muted truncate">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLink('bookmarks')}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
                    >
                      <Bookmark className="w-4 h-4" />
                      Saved Library
                    </button>
                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={() => handleLink('admin')}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-accent hover:bg-surface-elevated transition-colors cursor-pointer"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        Admin Dashboard
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleLink('admin-login')}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink-muted hover:text-ink hover:bg-surface-elevated transition-colors cursor-pointer"
                      >
                        <Shield className="w-4 h-4" />
                        Admin Portal
                      </button>
                    )}
                    <div className="border-t border-line mt-1 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-400 hover:bg-surface-elevated transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-ink hover:bg-surface border border-transparent hover:border-line transition-colors cursor-pointer shrink-0"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-surface border-b border-line px-5 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleLink(item.route)}
              className={`block w-full text-left px-3 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                currentRoute === item.route
                  ? 'text-ink bg-surface-elevated'
                  : 'text-ink-muted hover:text-ink hover:bg-surface-elevated/60'
              }`}
            >
              {item.label}
            </button>
          ))}
          {user && (
            <button
              type="button"
              onClick={() => handleLink('bookmarks')}
              className="block w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-elevated/60 transition-colors cursor-pointer"
            >
              Saved Library
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              onClick={() => handleLink('admin')}
              className="block w-full text-left px-3 py-3 rounded-lg text-sm font-medium text-accent hover:bg-surface-elevated/60 transition-colors cursor-pointer"
            >
              Admin Dashboard
            </button>
          )}
          <div className="pt-3 mt-2 border-t border-line space-y-2">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleLink('signin')}
                  className="w-full py-3 px-4 text-sm font-medium bg-accent text-slate-950 rounded-lg cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleLink('signup')}
                  className="w-full py-3 px-4 text-sm font-medium text-ink border border-line rounded-lg cursor-pointer"
                >
                  Create Account
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full py-3 px-4 text-sm font-medium text-rose-400 border border-line rounded-lg cursor-pointer"
              >
                Sign Out ({displayName})
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
