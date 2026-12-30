import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { checkServerAdmin } from '../lib/api';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { ADMIN_BOOTSTRAP_EMAIL, type UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ user: User; isAdmin: boolean }>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<User>;
  signInWithGoogle: () => Promise<{ user: User; isAdmin: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAdminStatus: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function resolveAdminStatus(u: User | null): Promise<boolean> {
  if (!u || !u.emailVerified) return false;
  if (u.email && u.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase()) {
    return true;
  }
  const serverResult = await checkServerAdmin();
  if (serverResult) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', u.uid));
    return snap.exists() && snap.data()?.active === true;
  } catch {
    return false;
  }
}

async function ensureUserProfile(u: User, fallbackName?: string): Promise<UserProfile | null> {
  if (!u.email) return null;
  const userRef = doc(db, 'users', u.uid);
  try {
    const existingSnap = await getDoc(userRef);
    if (existingSnap.exists()) {
      return existingSnap.data() as UserProfile;
    }
    const cleanName = (fallbackName || u.displayName || u.email.split('@')[0] || 'Member').slice(
      0,
      100,
    );
    const payload = {
      uid: u.uid,
      displayName: cleanName,
      email: u.email,
      role: 'user' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, payload);
    return {
      uid: u.uid,
      displayName: cleanName,
      email: u.email,
      role: 'user',
    };
  } catch (err) {
    console.warn('Could not sync user profile:', err);
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const [adminFlag, userProf] = await Promise.all([
          resolveAdminStatus(nextUser),
          ensureUserProfile(nextUser),
        ]);
        setIsAdmin(adminFlag);
        setProfile(userProf);
      } catch (err) {
        console.error('Auth hydration error:', err);
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const adminFlag = await resolveAdminStatus(cred.user);
    const userProf = await ensureUserProfile(cred.user);
    setUser(cred.user);
    setIsAdmin(adminFlag);
    setProfile(userProf);
    return { user: cred.user, isAdmin: adminFlag };
  };

  const signUpWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanName = name.trim().slice(0, 100);
    await updateProfile(cred.user, { displayName: cleanName });
    try {
      await sendEmailVerification(cred.user);
    } catch (verifyErr) {
      console.warn('Email verification send skipped:', verifyErr);
    }

    const userRef = doc(db, 'users', cred.user.uid);
    try {
      await setDoc(userRef, {
        uid: cred.user.uid,
        displayName: cleanName,
        email: cred.user.email || email.trim(),
        role: 'user',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${cred.user.uid}`);
    }

    const newProfile: UserProfile = {
      uid: cred.user.uid,
      displayName: cleanName,
      email: cred.user.email || email.trim(),
      role: 'user',
    };
    setUser(cred.user);
    setProfile(newProfile);
    setIsAdmin(false);
    return cred.user;
  };

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    const adminFlag = await resolveAdminStatus(cred.user);
    const userProf = await ensureUserProfile(cred.user);
    setUser(cred.user);
    setIsAdmin(adminFlag);
    setProfile(userProf);
    return { user: cred.user, isAdmin: adminFlag };
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('You must be signed in.');
    await sendEmailVerification(auth.currentUser);
  };

  const refreshAdminStatus = async () => {
    const current = auth.currentUser;
    if (!current) {
      setIsAdmin(false);
      return false;
    }
    await current.reload();
    const flag = await resolveAdminStatus(current);
    setIsAdmin(flag);
    return flag;
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      isAdmin,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      resetPassword,
      resendVerificationEmail,
      refreshAdminStatus,
      signOut,
    }),
    [user, profile, authReady, isAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
