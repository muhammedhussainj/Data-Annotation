import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendly = 'Something went wrong while loading this view. Please reload and try again.';
    if (this.state.message.includes('Missing or insufficient permissions')) {
      friendly = 'You do not have permission to view or modify this resource.';
    }

    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-surface border border-line rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-5 text-rose-400">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold text-ink mb-2">Unable to display page</h1>
          <p className="text-sm text-ink-muted leading-relaxed mb-6">{friendly}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.href = '/';
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-accent hover:bg-accent-hover text-slate-950 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Return Home
          </button>
        </div>
      </div>
    );
  }
}
