import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { mapAuthErrorMessage, signInSchema, signUpSchema } from '../lib/validation';
import type { AppRoute } from '../types';

interface AuthPageProps {
  onNavigate: (route: AppRoute) => void;
}

function GoogleButton({
  loading,
  label,
  onClick,
}: {
  loading: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className="w-full h-11 inline-flex items-center justify-center gap-2.5 bg-surface-elevated hover:bg-slate-800 border border-line rounded-lg text-sm font-medium text-ink transition-colors disabled:opacity-60 cursor-pointer"
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      <span>{label}</span>
    </button>
  );
}

export function SignInPage({ onNavigate }: AuthPageProps) {
  const { signInWithEmail, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your details.');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmail(parsed.data.email, parsed.data.password);
      onNavigate('explore');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onNavigate('explore');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16">
      <div className="bg-surface border border-line rounded-2xl p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold text-ink tracking-tight mb-1.5">
          Sign in to Data Annotation
        </h1>
        <p className="text-sm text-ink-muted mb-7">
          Access full technical guides, screenshots, and downloadable PDF documents.
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-sm text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="signin-email" className="block text-xs font-medium text-ink-muted mb-1.5">
              Email address
            </label>
            <input
              id="signin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="signin-password" className="text-xs font-medium text-ink-muted">
                Password
              </label>
              <button
                type="button"
                onClick={() => onNavigate('forgot-password')}
                className="text-xs text-accent hover:text-accent-hover cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-3.5 pr-10 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-subtle hover:text-ink cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover disabled:opacity-60 text-slate-950 font-medium text-sm rounded-lg transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Sign In
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-ink-subtle">
          <div className="h-px flex-1 bg-line" />
          <span>or</span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <GoogleButton loading={loading} label="Continue with Google" onClick={() => void handleGoogle()} />

        <p className="mt-7 text-center text-sm text-ink-muted">
          New here?{' '}
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="text-accent hover:text-accent-hover font-medium cursor-pointer"
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}

export function SignUpPage({ onNavigate }: AuthPageProps) {
  const { signUpWithEmail, signInWithGoogle } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = signUpSchema.safeParse({
      displayName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check your registration details.');
      return;
    }

    setLoading(true);
    try {
      await signUpWithEmail(parsed.data.displayName, parsed.data.email, parsed.data.password);
      setSuccess(true);
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onNavigate('explore');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-md mx-auto px-5 py-16">
        <div className="bg-surface border border-line rounded-2xl p-8 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-ink mb-2">Account created</h1>
          <p className="text-sm text-ink-muted leading-relaxed mb-6">
            Welcome to Data Annotation. A verification link has been sent to{' '}
            <span className="text-ink font-medium">{email}</span>. You can start exploring right
            away.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="w-full h-11 bg-accent hover:bg-accent-hover text-slate-950 font-medium text-sm rounded-lg transition-colors cursor-pointer"
          >
            Go to Knowledge Library
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-5 py-16">
      <div className="bg-surface border border-line rounded-2xl p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold text-ink tracking-tight mb-1.5">
          Create your account
        </h1>
        <p className="text-sm text-ink-muted mb-7">
          Register for free to read full guides, bookmark resources, and download PDFs.
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-sm text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="signup-name" className="block text-xs font-medium text-ink-muted mb-1.5">
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-xs font-medium text-ink-muted mb-1.5">
              Email address
            </label>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-xs font-medium text-ink-muted mb-1.5">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="signup-confirm" className="block text-xs font-medium text-ink-muted mb-1.5">
              Confirm password
            </label>
            <input
              id="signup-confirm"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover disabled:opacity-60 text-slate-950 font-medium text-sm rounded-lg transition-colors cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Account
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-ink-subtle">
          <div className="h-px flex-1 bg-line" />
          <span>or</span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <GoogleButton loading={loading} label="Sign up with Google" onClick={() => void handleGoogle()} />

        <p className="mt-7 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => onNavigate('signin')}
            className="text-accent hover:text-accent-hover font-medium cursor-pointer"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage({ onNavigate }: AuthPageProps) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter the email address registered to your account.');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16">
      <div className="bg-surface border border-line rounded-2xl p-7 sm:p-9">
        <h1 className="font-display text-2xl font-bold text-ink tracking-tight mb-1.5">
          Reset your password
        </h1>
        <p className="text-sm text-ink-muted mb-7">
          Enter your registered email address and we will send you a password reset link.
        </p>

        {sent ? (
          <div className="space-y-5">
            <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2.5 text-sm text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                If an account exists for <strong>{email}</strong>, a password reset link has been
                sent to your inbox. Check your spam folder if you do not see it.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('signin')}
              className="w-full h-11 bg-accent hover:bg-accent-hover text-slate-950 font-medium text-sm rounded-lg cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            {error && (
              <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-sm text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="reset-email" className="block text-xs font-medium text-ink-muted mb-1.5">
                Email address
              </label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover disabled:opacity-60 text-slate-950 font-medium text-sm rounded-lg cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Send Reset Link
            </button>

            <button
              type="button"
              onClick={() => onNavigate('signin')}
              className="w-full py-2 text-sm text-ink-muted hover:text-ink cursor-pointer"
            >
              Cancel and return to sign in
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function AdminLoginPage({ onNavigate }: AuthPageProps) {
  const { user, isAdmin, signInWithEmail, signInWithGoogle, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user && isAdmin) {
    onNavigate('admin');
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Enter your admin email and password.');
      return;
    }

    setLoading(true);
    try {
      const result = await signInWithEmail(parsed.data.email, parsed.data.password);
      if (!result.isAdmin) {
        await signOut();
        setError(
          'Access denied. This account is not an authorized, email-verified administrator.',
        );
        return;
      }
      onNavigate('admin');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await signInWithGoogle();
      if (!result.isAdmin) {
        await signOut();
        setError(
          'Access denied. Please sign in with your authorized administrator Google account.',
        );
        return;
      }
      onNavigate('admin');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16">
      <div className="bg-surface border border-line rounded-2xl p-7 sm:p-9">
        <div className="w-11 h-11 rounded-lg bg-surface-elevated border border-line flex items-center justify-center text-accent mb-5">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <h1 className="font-display text-2xl font-bold text-ink tracking-tight mb-1.5">
          Administrator Portal
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed mb-7">
          Restricted access for authorized administrators only. Regular user accounts cannot enter
          the content management dashboard.
        </p>

        {user && !isAdmin && (
          <div className="mb-5 p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
            Currently signed in as <strong>{user.email}</strong> (standard account). Sign in with an
            authorized administrator account to continue.
          </div>
        )}

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-sm text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-ink-muted mb-1.5">
              Authorized admin email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@domain.com"
              className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-ink-muted mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter administrator password"
              className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent-hover disabled:opacity-60 text-slate-950 font-medium text-sm rounded-lg cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Sign In to Dashboard
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs text-ink-subtle">
          <div className="h-px flex-1 bg-line" />
          <span>or</span>
          <div className="h-px flex-1 bg-line" />
        </div>

        <GoogleButton
          loading={loading}
          label="Verify Admin with Google"
          onClick={() => void handleGoogle()}
        />

        <p className="mt-7 text-center text-xs text-ink-subtle">
          Admin authorization is enforced server-side and in Firestore security rules. Public
          registration never creates administrator accounts.
        </p>
      </div>
    </div>
  );
}
