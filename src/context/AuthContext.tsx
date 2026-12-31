import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  auth,
  authPersistenceReady,
  extractFriendlyFirestoreError,
  googleProvider,
  mapAuthErrorToPersian,
} from '../lib/firebase';
import { getOrCreateUserProfile, subscribeToUserProfile } from '../lib/firestoreService';
import { UserProfile } from '../types/studora';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  profileLoading: boolean;
  profileError: string | null;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  sendResetPasswordEmail: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
  retryProfileLoad: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileRetryToken, setProfileRetryToken] = useState(0);

  useEffect(() => {
    let settled = false;
    const markReady = () => {
      if (!settled) {
        settled = true;
        setAuthReady(true);
      }
    };

    const fallbackTimer = window.setTimeout(() => {
      markReady();
    }, 4000);

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        setUser(firebaseUser);
        if (!firebaseUser) {
          setProfile(null);
          setProfileError(null);
          setProfileLoading(false);
        }
        window.clearTimeout(fallbackTimer);
        markReady();
      },
      (error) => {
        console.error('Firebase Auth state error:', error);
        setUser(null);
        setProfile(null);
        setProfileLoading(false);
        window.clearTimeout(fallbackTimer);
        markReady();
      }
    );

    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribeAuth();
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      return;
    }

    let cancelled = false;
    let unsubscribeProfile: (() => void) | undefined;

    setProfileLoading(true);
    setProfileError(null);

    const bootstrap = async () => {
      try {
        const initialProfile = await getOrCreateUserProfile({
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'کاربر استودورا',
        });
        if (cancelled) return;
        setProfile(initialProfile);
        setProfileLoading(false);

        unsubscribeProfile = subscribeToUserProfile(
          user.uid,
          (liveProfile) => {
            if (!cancelled && liveProfile) {
              setProfile(liveProfile);
            }
          },
          (err) => {
            if (!cancelled) {
              setProfileError(extractFriendlyFirestoreError(err));
            }
          }
        );
      } catch (error) {
        if (!cancelled) {
          setProfileError(extractFriendlyFirestoreError(error));
          setProfileLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
      unsubscribeProfile?.();
    };
  }, [authReady, user?.uid, profileRetryToken]);

  const loginWithGoogle = useCallback(async () => {
    try {
      await authPersistenceReady;
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      throw new Error(mapAuthErrorToPersian(error));
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    try {
      await authPersistenceReady;
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      throw new Error(mapAuthErrorToPersian(error));
    }
  }, []);

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      try {
        await authPersistenceReady;
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const trimmedName = displayName.trim();
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName });
        }
        await getOrCreateUserProfile({
          uid: cred.user.uid,
          email: cred.user.email || email.trim(),
          displayName: trimmedName || email.trim().split('@')[0] || 'کاربر استودورا',
        });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-fatal if verification email rate-limited or unsupported in current environment.
        }
      } catch (error) {
        throw new Error(mapAuthErrorToPersian(error));
      }
    },
    []
  );

  const sendResetPasswordEmail = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(mapAuthErrorToPersian(error));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('ابتدا وارد حساب کاربری خود شوید.');
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(mapAuthErrorToPersian(error));
    }
  }, []);

  const refreshUserVerification = useCallback(async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    setUser(auth.currentUser);
    return auth.currentUser.emailVerified;
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      setProfile(null);
      setProfileError(null);
    } catch (error) {
      throw new Error(mapAuthErrorToPersian(error));
    }
  }, []);

  const retryProfileLoad = useCallback(() => {
    setProfileRetryToken((n) => n + 1);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        profileLoading,
        profileError,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendResetPasswordEmail,
        resendVerificationEmail,
        refreshUserVerification,
        logout,
        retryProfileLoad,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
