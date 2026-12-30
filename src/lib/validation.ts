import { z } from 'zod';
import { CATEGORIES, LIMITS } from '../types';

export const signInSchema = z.object({
  email: z
    .string()
    .trim()
    .min(5, 'Enter a valid email address.')
    .max(254, 'Email is too long.')
    .regex(LIMITS.EMAIL_PATTERN, 'Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, 'Enter your full name.')
      .max(LIMITS.AUTHOR_NAME_MAX, 'Name must be 100 characters or fewer.'),
    email: z
      .string()
      .trim()
      .min(5, 'Enter a valid email address.')
      .max(254, 'Email is too long.')
      .regex(LIMITS.EMAIL_PATTERN, 'Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters for your password.')
      .max(128, 'Password is too long.'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

export const articleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(LIMITS.TITLE_MIN, `Title must be at least ${LIMITS.TITLE_MIN} characters.`)
    .max(LIMITS.TITLE_MAX, `Title must be ${LIMITS.TITLE_MAX} characters or fewer.`),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required.')
    .max(LIMITS.TITLE_MAX, 'Slug is too long.')
    .regex(LIMITS.SLUG_PATTERN, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  category: z.enum(CATEGORIES),
  summary: z
    .string()
    .trim()
    .min(LIMITS.SUMMARY_MIN, `Summary must be at least ${LIMITS.SUMMARY_MIN} characters.`)
    .max(LIMITS.SUMMARY_MAX, `Summary must be ${LIMITS.SUMMARY_MAX} characters or fewer.`),
  body: z.string().max(LIMITS.BODY_MAX, 'Article body exceeds the maximum length.'),
  contentType: z.enum(['article', 'pdf', 'image', 'project']),
  tags: z
    .array(z.string().trim().min(1).max(LIMITS.TAG_MAX_LEN))
    .max(LIMITS.TAG_MAX_COUNT, `Add at most ${LIMITS.TAG_MAX_COUNT} tags.`),
  status: z.enum(['draft', 'published']),
  featured: z.boolean(),
  readTimeMinutes: z.number().min(LIMITS.READ_TIME_MIN).max(LIMITS.READ_TIME_MAX),
});

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(LIMITS.CONTACT_NAME_MIN, 'Enter your name.')
    .max(LIMITS.CONTACT_NAME_MAX, 'Name is too long.'),
  email: z
    .string()
    .trim()
    .min(5, 'Enter a valid email address.')
    .max(254, 'Email is too long.')
    .regex(LIMITS.EMAIL_PATTERN, 'Enter a valid email address.'),
  subject: z
    .string()
    .trim()
    .min(LIMITS.CONTACT_SUBJECT_MIN, 'Enter a brief subject.')
    .max(LIMITS.CONTACT_SUBJECT_MAX, 'Subject is too long.'),
  message: z
    .string()
    .trim()
    .min(LIMITS.CONTACT_MESSAGE_MIN, 'Write at least 10 characters.')
    .max(LIMITS.CONTACT_MESSAGE_MAX, 'Message must be 2,000 characters or fewer.'),
});

export const siteSettingsSchema = z.object({
  headline: z
    .string()
    .trim()
    .min(LIMITS.SETTINGS_HEADLINE_MIN, 'Headline is too short.')
    .max(LIMITS.SETTINGS_HEADLINE_MAX, 'Headline is too long.'),
  subheadline: z
    .string()
    .trim()
    .min(LIMITS.SETTINGS_SUBHEADLINE_MIN, 'Subheadline is too short.')
    .max(LIMITS.SETTINGS_SUBHEADLINE_MAX, 'Subheadline is too long.'),
  authorName: z.string().trim().min(2).max(100),
  authorRole: z.string().trim().min(2).max(120),
  aboutBio: z
    .string()
    .trim()
    .min(LIMITS.SETTINGS_BIO_MIN, 'Bio is too short.')
    .max(LIMITS.SETTINGS_BIO_MAX, 'Bio is too long.'),
});

export function mapAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email address or password. Please check and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 8 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication → Sign-in method → Email/Password). You can use Google Sign-In now, or enable Email/Password in Firebase Console.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your connection and try again.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'Authentication failed. Please try again.';
  }
}
