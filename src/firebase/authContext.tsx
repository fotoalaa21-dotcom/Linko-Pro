import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, isMasterAdminUser } from './config';

export interface AuthActionResult {
  ok: boolean;
  code?: string;
  redirecting?: boolean;
  needsEmailVerification?: boolean;
  errorAr?: string;
  errorEn?: string;
}

export interface AuthFeedbackError {
  code: string;
  errorAr: string;
  errorEn: string;
}

interface FirebaseAuthContextValue {
  user: User | null;
  authReady: boolean;
  isMasterAdmin: boolean;
  isVerified: boolean;
  redirectError: AuthFeedbackError | null;
  clearRedirectError: () => void;
  signInWithGoogle: () => Promise<AuthActionResult>;
  signInWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  registerWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  resendVerificationEmail: () => Promise<AuthActionResult>;
  sendResetEmail: (email: string) => Promise<AuthActionResult>;
  changePassword: (currentPass: string, newPass: string) => Promise<AuthActionResult>;
  reloadUser: () => Promise<boolean>;
  logout: (redirectTo?: string | null) => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

const REDIRECT_FALLBACK_ERROR_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
]);

function mapFirebaseAuthError(error: unknown): AuthFeedbackError {
  const code = (error as { code?: string })?.code || 'auth/unknown';
  switch (code) {
    case 'auth/operation-not-allowed':
      return {
        code,
        errorAr:
          'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في Firebase Console. يمكنك الدخول فوراً عبر Google، أو تفعيل Email/Password من Firebase Console → Authentication → Sign-in method.',
        errorEn:
          'Email/Password sign-in is not enabled yet in Firebase Console. Use Google Sign-In immediately, or enable Email/Password under Authentication → Sign-in method.',
      };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return {
        code,
        errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
        errorEn: 'Invalid email address or password.',
      };
    case 'auth/email-already-in-use':
      return {
        code,
        errorAr: 'هذا البريد الإلكتروني مسجل مسبقاً. يرجى تسجيل الدخول بدلاً من ذلك.',
        errorEn: 'This email is already registered. Please sign in instead.',
      };
    case 'auth/weak-password':
      return {
        code,
        errorAr: 'كلمة المرور ضعيفة. يرجى اختيار 8 أحرف على الأقل.',
        errorEn: 'Password is too weak. Please use at least 8 characters.',
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        errorAr: 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.',
        errorEn: 'Sign-in popup was closed before completing.',
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        errorAr: 'تم إلغاء الطلب السابق لأن هناك نافذة تسجيل دخول أخرى مفتوحة.',
        errorEn: 'Previous sign-in request was cancelled because another popup is open.',
      };
    case 'auth/popup-blocked':
      return {
        code,
        errorAr: 'قام المتصفح بحظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة أو المحاولة عبر إعادة التوجيه.',
        errorEn: 'Browser blocked the sign-in popup. Please allow popups or try redirect sign-in.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        errorAr: 'هذا النطاق غير مضاف في النطاقات المصرح بها داخل إعدادات Firebase Authentication.',
        errorEn: 'This domain is not authorized in Firebase Authentication settings.',
      };
    case 'auth/operation-not-supported-in-this-environment':
      return {
        code,
        errorAr: 'المتصفح الحالي لا يدعم هذه الطريقة في بيئة المعاينة. جرّب فتح الصفحة في تبويب مستقل أو استخدم البريد وكلمة المرور.',
        errorEn: 'This browser environment does not support popup sign-in. Try opening the app in a new tab or use email/password.',
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        errorAr: 'تخزين المتصفح (Cookies / Storage) معطّل، لذا تعذر إتمام تسجيل الدخول. فعّل ملفات تعريف الارتباط ثم أعد المحاولة.',
        errorEn: 'Browser storage/cookies are disabled, so sign-in could not complete. Please enable cookies and try again.',
      };
    case 'auth/too-many-requests':
      return {
        code,
        errorAr: 'محاولات متكررة كثيرة. يرجى الانتظار بضع دقائق ثم المحاولة مجدداً.',
        errorEn: 'Too many attempts. Please wait a few minutes and try again.',
      };
    case 'auth/requires-recent-login':
      return {
        code,
        errorAr: 'يرجى تسجيل الخروج والدخول مجدداً قبل تغيير كلمة المرور.',
        errorEn: 'Please sign in again before changing your password.',
      };
    default:
      return {
        code,
        errorAr: 'حدث خطأ أثناء المصادقة. يرجى المحاولة مرة أخرى.',
        errorEn: 'Authentication failed. Please try again.',
      };
  }
}

export const FirebaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [redirectError, setRedirectError] = useState<AuthFeedbackError | null>(null);
  const redirectCheckedRef = useRef(false);

  const clearRedirectError = useCallback(() => {
    setRedirectError(null);
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!active) return;
      setUser(firebaseUser);
      setAuthReady(true);
    });

    // Capture Google sign-in result when returning from signInWithRedirect fallback
    if (!redirectCheckedRef.current) {
      redirectCheckedRef.current = true;
      void getRedirectResult(auth)
        .then((cred) => {
          if (!active || !cred?.user) return;
          setRedirectError(null);
          setUser(cred.user);
          setAuthReady(true);
        })
        .catch((error: unknown) => {
          if (!active) return;
          const mapped = mapFirebaseAuthError(error);
          if (mapped.code !== 'auth/null-user') {
            setRedirectError(mapped);
          }
        });
    }

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    // Invoke signInWithPopup as the very first synchronous call inside the user click stack
    let popupPromise: ReturnType<typeof signInWithPopup>;
    try {
      popupPromise = signInWithPopup(auth, googleProvider);
      setRedirectError(null);
    } catch (syncError) {
      setRedirectError(null);
      const syncCode = (syncError as { code?: string })?.code || '';
      if (REDIRECT_FALLBACK_ERROR_CODES.has(syncCode)) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return { ok: true, redirecting: true };
        } catch (redirectErr) {
          return { ok: false, ...mapFirebaseAuthError(redirectErr) };
        }
      }
      return { ok: false, ...mapFirebaseAuthError(syncError) };
    }

    try {
      const cred = await popupPromise;
      setUser(cred.user);
      return { ok: true };
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (REDIRECT_FALLBACK_ERROR_CODES.has(code)) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return { ok: true, redirecting: true };
        } catch (redirectErrorObj) {
          return { ok: false, ...mapFirebaseAuthError(redirectErrorObj) };
        }
      }
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setUser(cred.user);
      return { ok: true, needsEmailVerification: !cred.user.emailVerified };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  }, []);

  const registerWithEmail = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal if verification email rate limited
      }
      setUser(cred.user);
      return { ok: true, needsEmailVerification: !cred.user.emailVerified };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  }, []);

  const resendVerificationEmail = useCallback(async (): Promise<AuthActionResult> => {
    if (!auth.currentUser) {
      return { ok: false, errorAr: 'لا يوجد مستخدم مسجل حالياً.', errorEn: 'No active user session.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  }, []);

  const sendResetEmail = useCallback(async (email: string): Promise<AuthActionResult> => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  }, []);

  const changePassword = useCallback(async (currentPass: string, newPass: string): Promise<AuthActionResult> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      return { ok: false, errorAr: 'يرجى تسجيل الدخول أولاً.', errorEn: 'Please sign in first.' };
    }
    try {
      const hasPasswordProvider = currentUser.providerData.some((p) => p.providerId === 'password');
      if (!hasPasswordProvider) {
        return {
          ok: false,
          errorAr: 'حسابك مرتبط بتسجيل الدخول عبر Google؛ يتم إدارة كلمة المرور من حساب Google الخاص بك.',
          errorEn: 'Your account uses Google Sign-In. Manage your password in your Google account.',
        };
      }
      const credential = EmailAuthProvider.credential(currentUser.email, currentPass);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, newPass);
      return { ok: true };
    } catch (error) {
      return { ok: false, ...mapFirebaseAuthError(error) };
    }
  }, []);

  const reloadUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    return Boolean(auth.currentUser.emailVerified);
  }, []);

  const logout = useCallback(async (redirectTo: string | null = '/') => {
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setUser(null);
    try {
      const exactKeysToRemove = [
        'linkinpro_passkey_account_v1',
        'linkin_preselected_template',
      ];
      for (const key of exactKeysToRemove) {
        window.localStorage.removeItem(key);
      }
      const keyPrefixesToRemove = [
        'linkin_tax_invoice_v1_',
        'linkin_page_settings_v1_',
        'linkin_review_prompt_v1_',
        'linkinpro_master_',
      ];
      const keysToDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && keyPrefixesToRemove.some((prefix) => k.startsWith(prefix))) {
          keysToDelete.push(k);
        }
      }
      for (const k of keysToDelete) {
        window.localStorage.removeItem(k);
      }
      window.sessionStorage.clear();
    } catch {
      // ignore storage errors
    }
    if (redirectTo !== null) {
      window.location.href = redirectTo;
    }
  }, []);

  const value: FirebaseAuthContextValue = {
    user,
    authReady,
    isMasterAdmin: isMasterAdminUser(user),
    isVerified: Boolean(user?.emailVerified),
    redirectError,
    clearRedirectError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    sendResetEmail,
    changePassword,
    reloadUser,
    logout,
  };

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
};

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}
