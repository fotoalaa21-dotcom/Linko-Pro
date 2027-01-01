import {
  startAuthentication,
  startRegistration,
  browserSupportsWebAuthn,
} from '@simplewebauthn/browser';
import { signInWithCustomToken } from 'firebase/auth';
import { auth } from '../firebase/config';

const PASSKEY_EMAIL_STORAGE_KEY = 'linkinpro_passkey_account_v1';

export interface PasskeySummary {
  id: string;
  deviceLabel: string;
  createdAtMs: number;
  lastUsedAtMs?: number;
}

export interface PasskeyResult {
  ok: boolean;
  errorAr?: string;
  errorEn?: string;
  errorTr?: string;
  needsIamRole?: boolean;
}

export async function isDevicePasskeySupported(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    if (!browserSupportsWebAuthn()) return false;
    if (
      typeof PublicKeyCredential !== 'undefined' &&
      typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
    ) {
      return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export function getRememberedPasskeyEmail(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.localStorage.getItem(PASSKEY_EMAIL_STORAGE_KEY) || '';
    const cleaned = raw.trim().toLowerCase();
    return cleaned.includes('@') && cleaned.length <= 160 ? cleaned : '';
  } catch {
    return '';
  }
}

export function setRememberedPasskeyEmail(email: string): void {
  if (typeof window === 'undefined') return;
  const cleaned = (email || '').trim().toLowerCase();
  if (!cleaned || !cleaned.includes('@')) return;
  try {
    window.localStorage.setItem(PASSKEY_EMAIL_STORAGE_KEY, cleaned);
  } catch {
    // Ignore storage errors
  }
}

export function clearRememberedPasskeyEmail(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PASSKEY_EMAIL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function detectFriendlyDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'This device';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone (Face ID / Touch ID)';
  if (/iPad/i.test(ua)) return 'iPad (Face ID / Touch ID)';
  if (/Android/i.test(ua)) return 'Android Device';
  if (/Macintosh|Mac OS/i.test(ua)) return 'Mac (Touch ID)';
  if (/Windows/i.test(ua)) return 'Windows Hello';
  return 'Personal Device';
}

export async function listMyPasskeys(idToken: string): Promise<PasskeySummary[]> {
  try {
    const res = await fetch('/api/auth/passkey/mine', {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { passkeys?: PasskeySummary[] };
    return Array.isArray(data.passkeys) ? data.passkeys : [];
  } catch {
    return [];
  }
}

export async function removeMyPasskeys(idToken: string): Promise<PasskeyResult> {
  try {
    const res = await fetch('/api/auth/passkey/mine', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!res.ok) {
      return {
        ok: false,
        errorAr: 'تعذر حذف البصمات المرتبطة. حاول مرة أخرى.',
        errorEn: 'Could not remove linked passkeys. Please try again.',
        errorTr: 'Bağlı geçiş anahtarları kaldırılamadı.',
      };
    }
    clearRememberedPasskeyEmail();
    return { ok: true };
  } catch {
    return {
      ok: false,
      errorAr: 'تعذر الاتصال بالخادم.',
      errorEn: 'Could not reach the server.',
      errorTr: 'Sunucuya ulaşılamadı.',
    };
  }
}

export async function registerDevicePasskey(
  idToken: string,
  userEmail: string,
  deviceLabel?: string
): Promise<PasskeyResult> {
  try {
    const supported = await isDevicePasskeySupported();
    if (!supported) {
      return {
        ok: false,
        errorAr: 'هذا الجهاز أو المتصفح لا يدعم الدخول بالبصمة (Passkey).',
        errorEn: 'This device or browser does not support passkey biometrics.',
        errorTr: 'Bu cihaz veya tarayıcı biyometrik girişi desteklemiyor.',
      };
    }

    const optRes = await fetch('/api/auth/passkey/register/options', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({}),
    });
    const optData = (await optRes.json()) as {
      ok?: boolean;
      challengeId?: string;
      options?: Parameters<typeof startRegistration>[0]['optionsJSON'];
      error?: string;
    };
    if (!optRes.ok || !optData.ok || !optData.options || !optData.challengeId) {
      return {
        ok: false,
        errorAr: optData.error || 'تعذر بدء إعداد البصمة. تأكد من تسجيل الدخول بحساب موثق.',
        errorEn: optData.error || 'Could not start passkey setup.',
        errorTr: optData.error || 'Biyometrik kurulum başlatılamadı.',
      };
    }

    const attResp = await startRegistration({ optionsJSON: optData.options });

    const verifyRes = await fetch('/api/auth/passkey/register/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        challengeId: optData.challengeId,
        credential: attResp,
        deviceLabel: deviceLabel || detectFriendlyDeviceLabel(),
      }),
    });
    const verifyData = (await verifyRes.json()) as { ok?: boolean; error?: string };
    if (!verifyRes.ok || !verifyData.ok) {
      return {
        ok: false,
        errorAr: verifyData.error || 'تعذر حفظ البصمة على الخادم.',
        errorEn: verifyData.error || 'Could not save passkey on server.',
        errorTr: verifyData.error || 'Geçiş anahtarı kaydedilemedi.',
      };
    }

    setRememberedPasskeyEmail(userEmail);
    return { ok: true };
  } catch (err) {
    const name = (err as { name?: string })?.name || '';
    if (name === 'NotAllowedError' || name === 'AbortError') {
      return {
        ok: false,
        errorAr: 'تم إلغاء التحقق بالبصمة.',
        errorEn: 'Biometric prompt was cancelled.',
        errorTr: 'Biyometrik doğrulama iptal edildi.',
      };
    }
    return {
      ok: false,
      errorAr: 'تعذر تفعيل البصمة على هذا الجهاز. حاول من متصفح Safari أو Chrome.',
      errorEn: 'Could not enable passkey on this device.',
      errorTr: 'Bu cihazda biyometrik giriş etkinleştirilemedi.',
    };
  }
}

export async function signInWithDevicePasskey(email: string): Promise<PasskeyResult> {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return {
      ok: false,
      errorAr: 'أدخل البريد الإلكتروني المرتبط بالبصمة أولاً.',
      errorEn: 'Enter the email linked to your passkey first.',
      errorTr: 'Önce geçiş anahtarına bağlı e-posta adresinizi girin.',
    };
  }

  try {
    const optRes = await fetch('/api/auth/passkey/login/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail }),
    });
    const optData = (await optRes.json()) as {
      ok?: boolean;
      challengeId?: string;
      options?: Parameters<typeof startAuthentication>[0]['optionsJSON'];
      error?: string;
      code?: string;
    };

    if (optRes.status === 400 || optRes.status === 404 || optData.code === 'no_passkey') {
      clearRememberedPasskeyEmail();
      return {
        ok: false,
        errorAr: 'تعذر بدء الدخول بالبصمة لهذا الحساب على هذا النطاق. يمكنك المتابعة عبر Google أو البريد الإلكتروني.',
        errorEn: 'Unable to start passkey sign-in for this account on this domain. You can continue with Google or email.',
        errorTr: 'Bu hesap için bu alanda biyometrik giriş başlatılamadı. Google veya e-posta ile devam edebilirsiniz.',
      };
    }

    if (!optRes.ok || !optData.ok || !optData.options || !optData.challengeId) {
      return {
        ok: false,
        errorAr: optData.error || 'تعذر بدء تسجيل الدخول بالبصمة.',
        errorEn: optData.error || 'Could not start passkey sign-in.',
        errorTr: optData.error || 'Biyometrik giriş başlatılamadı.',
      };
    }

    const assertionResp = await startAuthentication({ optionsJSON: optData.options });

    const verifyRes = await fetch('/api/auth/passkey/login/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        challengeId: optData.challengeId,
        credential: assertionResp,
      }),
    });
    const verifyData = (await verifyRes.json()) as {
      ok?: boolean;
      customToken?: string;
      email?: string;
      code?: string;
      error?: string;
    };

    if (verifyRes.status === 503 || verifyData.code === 'token_signing_not_configured') {
      return {
        ok: false,
        needsIamRole: true,
        errorAr:
          'تم التحقق من البصمة بنجاح، لكن إنشاء جلسة الدخول يحتاج تفعيل صلاحية Service Account Token Creator لمشروع Firebase.',
        errorEn:
          'Biometric verified, but session signing requires the Service Account Token Creator IAM role on the Firebase project.',
        errorTr:
          'Biyometrik doğrulandı, ancak oturum imzalamak için Firebase projesinde Service Account Token Creator rolü gerekiyor.',
      };
    }

    if (!verifyRes.ok || !verifyData.ok || !verifyData.customToken) {
      return {
        ok: false,
        errorAr: verifyData.error || 'فشل التحقق من البصمة. حاول مرة أخرى أو استخدم Google / البريد.',
        errorEn: verifyData.error || 'Passkey verification failed.',
        errorTr: verifyData.error || 'Biyometrik doğrulama başarısız.',
      };
    }

    await signInWithCustomToken(auth, verifyData.customToken);
    setRememberedPasskeyEmail(verifyData.email || cleanEmail);
    return { ok: true };
  } catch (err) {
    const name = (err as { name?: string })?.name || '';
    if (name === 'NotAllowedError' || name === 'AbortError') {
      return {
        ok: false,
        errorAr: 'تم إلغاء التحقق بالبصمة.',
        errorEn: 'Biometric prompt was cancelled.',
        errorTr: 'Biyometrik doğrulama iptal edildi.',
      };
    }
    return {
      ok: false,
      errorAr: 'تعذر إتمام الدخول بالبصمة. يمكنك المتابعة بحساب Google أو البريد وكلمة المرور.',
      errorEn: 'Could not complete passkey sign-in. You can continue with Google or email.',
      errorTr: 'Biyometrik giriş tamamlanamadı. Google veya e-posta ile devam edebilirsiniz.',
    };
  }
}
