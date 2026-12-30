import type { AppRoute } from '../types';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-canvas mt-20">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-lg font-bold tracking-tight text-ink cursor-pointer"
            >
              Data Annotation
            </button>
            <p className="text-sm text-ink-muted leading-relaxed max-w-sm">
              Practical portfolio and structured learning library covering AI/ML data labeling,
              2D/3D bounding boxes, LiDAR point clouds, semantic segmentation, and QA/QC workflows.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-ink">Platform</h2>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Explore Library
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-ink">Legal</h2>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-ink">Access</h2>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('signin')}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="hover:text-ink transition-colors cursor-pointer"
                >
                  Create Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-login')}
                  className="hover:text-accent transition-colors cursor-pointer"
                >
                  Admin Login
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-line mt-12 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-ink-subtle">
          <p>&copy; {year} Data Annotation. All rights reserved.</p>
          <p>AI/ML, LiDAR &amp; Autonomous Vehicle Data Labeling</p>
        </div>
      </div>
    </footer>
  );
}
