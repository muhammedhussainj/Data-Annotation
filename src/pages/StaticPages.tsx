import React, { useState } from 'react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Loader2, Send } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { contactSchema } from '../lib/validation';
import { CATEGORIES, GENERATED_IMAGES, type AppRoute, type SiteSettings } from '../types';

export function AboutPage({
  siteSettings,
  onNavigate,
}: {
  siteSettings: SiteSettings;
  onNavigate: (route: AppRoute) => void;
}) {
  const paragraphs = siteSettings.aboutBio
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-8 py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs font-medium text-accent">{siteSettings.authorRole}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            About {siteSettings.authorName}
          </h1>
          <div className="space-y-4 text-base text-ink-muted leading-relaxed">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>
          <div className="pt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="px-5 py-2.5 text-sm font-medium bg-accent hover:bg-accent-hover text-slate-950 rounded-lg cursor-pointer"
            >
              Browse Knowledge Library
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-5 py-2.5 text-sm font-medium text-ink border border-line hover:border-slate-500 rounded-lg cursor-pointer"
            >
              Get in Touch
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl overflow-hidden border border-line bg-surface">
            <img
              src={GENERATED_IMAGES.sensorRig}
              alt="Autonomous vehicle LiDAR and camera sensor array"
              referrerPolicy="no-referrer"
              className="w-full aspect-[4/3] object-cover"
            />
            <div className="p-5 border-t border-line">
              <p className="text-sm font-medium text-ink mb-2">Coverage Areas</p>
              <p className="text-xs text-ink-muted leading-relaxed">
                {CATEGORIES.slice(0, 8).join(' · ')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = contactSchema.safeParse({ name, email, subject, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your message fields.');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'contactMessages'), {
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: 'new',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'contactMessages');
      } catch {
        setError('Unable to send your message right now. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-5 sm:px-8 py-14">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
          Contact
        </h1>
        <p className="mt-2 text-sm text-ink-muted leading-relaxed">
          Have a question about 2D/3D annotation projects, LiDAR quality assurance, or collaboration
          opportunities? Send a message directly to the administrator inbox.
        </p>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-7 sm:p-9">
        {submitted ? (
          <div className="text-center py-6 space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h2 className="font-display text-xl font-semibold text-ink">Message sent</h2>
            <p className="text-sm text-ink-muted max-w-md mx-auto">
              Thank you for reaching out. Your inquiry has been saved securely for the administrator
              to review.
            </p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="px-5 py-2.5 text-sm font-medium text-ink border border-line hover:border-slate-500 rounded-lg cursor-pointer"
            >
              Send Another Message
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-xs font-medium text-ink-muted mb-1.5">
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Project inquiry, feedback, or question"
                className="w-full h-11 px-3.5 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-ink-muted mb-1.5">
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details about your question or project..."
                className="w-full px-3.5 py-3 bg-canvas border border-line rounded-lg text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-accent hover:bg-accent-hover disabled:opacity-60 text-slate-950 font-medium text-sm rounded-lg transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Send Message
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
        Privacy Policy
      </h1>
      <p className="text-xs text-ink-subtle">Last updated: December 2026</p>

      <div className="article-prose space-y-5">
        <p>
          Data Annotation respects your privacy and limits data collection to what is strictly
          necessary to operate user accounts, deliver learning materials, and respond to contact
          inquiries.
        </p>

        <h2>Information We Collect</h2>
        <ul>
          <li>
            <strong>Account Details:</strong> Name, email address, and authentication identifiers
            managed securely through Firebase Authentication.
          </li>
          <li>
            <strong>Saved Preferences:</strong> Articles and resources you choose to bookmark inside
            your private library.
          </li>
          <li>
            <strong>Contact Messages:</strong> Name, email address, subject, and message text
            submitted voluntarily via the Contact page.
          </li>
        </ul>

        <h2>How We Protect Your Data</h2>
        <p>
          User profiles and contact submissions are isolated using strict role-based security rules
          so normal visitors and other members can never view your personal details. Protected PDF
          documents require verified session tokens to stream or download.
        </p>

        <h2>Cookies &amp; Third-Party Services</h2>
        <p>
          Authentication state is managed directly by Firebase Authentication. We do not sell user
          emails or personal records to third parties.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-14 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
        Terms &amp; Conditions
      </h1>
      <p className="text-xs text-ink-subtle">Last updated: December 2026</p>

      <div className="article-prose space-y-5">
        <p>
          By accessing or registering on Data Annotation, you agree to use the platform and its
          educational resources responsibly and in compliance with these terms.
        </p>

        <h2>Educational Use of Content</h2>
        <p>
          Articles, screenshots, project walkthroughs, and PDF resources published on this platform
          are provided for educational and portfolio reference purposes. Do not redistribute paid or
          proprietary downloadable documents without permission.
        </p>

        <h2>Account Security</h2>
        <p>
          You are responsible for maintaining the confidentiality of your account credentials and
          for any activity occurring under your account. Administrator access is restricted strictly
          to authorized accounts.
        </p>

        <h2>File Uploads &amp; Conduct</h2>
        <p>
          All uploaded documents undergo automated file type, signature, and size validation. Any
          attempt to bypass authentication, scrape private endpoints, or disrupt platform operations
          is prohibited.
        </p>
      </div>
    </div>
  );
}
