import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Send,
  Globe,
  ChevronDown,
  X,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Fingerprint,
} from 'lucide-react';
import { useFirebaseAuth } from '../firebase/authContext';
import { AppLang, APP_LANGUAGES, pickLang } from '../utils/i18n';
import { formatBrandDisplayName, splitBrandWordmark } from '../utils/brandName';
import { LinkoBrandMark } from './LinkoBrandMark';
import {
  clearRememberedPasskeyEmail,
  getRememberedPasskeyEmail,
  isDevicePasskeySupported,
  signInWithDevicePasskey,
} from '../utils/passkeyAuth';

export interface LoginPortalProps {
  lang: AppLang;
  onChangeLang?: (next: AppLang) => void;
  initialMode?: 'login' | 'register';
  requireMasterAdmin?: boolean;
  isModal?: boolean;
  onClose?: () => void;
  onAuthenticated?: () => void;
  siteName?: string;
  brandLogoUrl?: string;
  brandIconUrl?: string;
}

type AuthViewMode = 'login' | 'register' | 'forgot';

const GoogleGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4 shrink-0' }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

/**
 * Flowing SVG wave backdrop built exclusively from Link Pro's established brand tokens:
 * slate-900 / slate-950 / pink-950 base with pink-600, rose-500, and orange-500 waves.
 */
const BrandWaveArtwork: React.FC = () => (
  <svg
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    viewBox="0 0 420 680"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="lp-brand-bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0f172a" />
        <stop offset="52%" stopColor="#1e1024" />
        <stop offset="100%" stopColor="#500724" />
      </linearGradient>
      <linearGradient id="lp-brand-wave-pink" x1="0%" y1="0%" x2="100%" y2="45%">
        <stop offset="0%" stopColor="#db2777" stopOpacity="0.92" />
        <stop offset="55%" stopColor="#f43f5e" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#fb923c" stopOpacity="0.82" />
      </linearGradient>
      <linearGradient id="lp-brand-wave-orange" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor="#f97316" stopOpacity="0.52" />
        <stop offset="55%" stopColor="#f43f5e" stopOpacity="0.42" />
        <stop offset="100%" stopColor="#831843" stopOpacity="0.25" />
      </linearGradient>
      <linearGradient id="lp-brand-wave-deep" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e1024" stopOpacity="0.94" />
        <stop offset="100%" stopColor="#0f172a" stopOpacity="0.96" />
      </linearGradient>
      <linearGradient id="lp-brand-scrim" x1="0%" y1="45%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#0f172a" stopOpacity="0" />
        <stop offset="60%" stopColor="#0f172a" stopOpacity="0.65" />
        <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
      </linearGradient>
    </defs>

    <rect width="420" height="680" fill="url(#lp-brand-bg)" />

    <path
      d="M-20,165 C65,120 140,215 245,175 C325,145 365,105 445,130 L445,390 L-20,390 Z"
      fill="#831843"
      opacity="0.48"
    />

    <path
      d="M-20,210 C80,155 155,255 265,200 C335,165 375,140 445,165 L445,365 C355,330 270,390 170,340 C95,305 40,320 -20,350 Z"
      fill="url(#lp-brand-wave-pink)"
      opacity="0.82"
    />

    <path
      d="M-20,248 C90,215 165,280 280,235 C345,210 385,200 445,220 L445,355 C350,310 245,360 140,320 C65,290 25,305 -20,330 Z"
      fill="url(#lp-brand-wave-orange)"
    />

    <path
      d="M-20,300 C85,250 185,345 295,290 C360,258 395,255 445,275 L445,680 L-20,680 Z"
      fill="url(#lp-brand-wave-deep)"
    />

    <rect width="420" height="680" fill="url(#lp-brand-scrim)" />
  </svg>
);

const BrandMark: React.FC<{
  siteName: string;
  brandLogoUrl?: string;
  brandIconUrl?: string;
  compact?: boolean;
}> = ({ siteName, brandLogoUrl, brandIconUrl, compact = false }) => {
  const displayName = formatBrandDisplayName(siteName || 'Linko Pro');
  const wordmark = splitBrandWordmark(siteName || 'Linko Pro');
  const iconSrc = brandIconUrl || brandLogoUrl;
  return (
    <div className="inline-flex items-center gap-2.5">
      {iconSrc ? (
        <div
          className={`${
            compact ? 'w-9 h-9 rounded-xl' : 'w-10 h-10 rounded-xl'
          } bg-gradient-to-tr from-[#DB2777] to-[#F97316] border border-white/25 flex items-center justify-center shrink-0 overflow-hidden shadow-sm`}
        >
          <img
            src={iconSrc}
            alt={displayName}
            width={40}
            height={40}
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-7 h-7 object-contain rounded-lg bg-white/95 p-0.5"
          />
        </div>
      ) : (
        <LinkoBrandMark
          alt={displayName}
          className={`${compact ? 'w-9 h-9' : 'w-10 h-10'} shrink-0 drop-shadow-sm`}
        />
      )}
      <span className={`${compact ? 'text-sm' : 'text-base'} inline-flex items-center gap-1.5 font-['Outfit','Cairo',sans-serif] font-black text-white tracking-tight`}>
        <span>{wordmark.main}</span>
        {wordmark.highlight && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gradient-to-r from-[#DB2777] to-[#F97316] text-white text-[10px] font-extrabold tracking-wider uppercase leading-none shadow-2xs">
            {wordmark.highlight}
          </span>
        )}
      </span>
    </div>
  );
};

interface LanguagePillProps {
  lang: AppLang;
  onChangeLang?: (next: AppLang) => void;
  variant?: 'light' | 'glass';
}

const LanguagePill: React.FC<LanguagePillProps> = ({ lang, onChangeLang, variant = 'light' }) => {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  if (!onChangeLang) return null;

  const shortCode = lang.toUpperCase();
  const isGlass = variant === 'glass';

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-9 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-extrabold transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/50 ${
          isGlass
            ? 'bg-white/15 backdrop-blur-md border border-white/25 text-white hover:bg-white/25'
            : 'bg-white border border-pink-100 text-slate-800 hover:border-pink-200 hover:bg-[#FFF5F7] shadow-2xs'
        }`}
        aria-label={pickLang(lang, 'تغيير اللغة', 'Switch language', 'Dil değiştir')}
        aria-expanded={open}
      >
        <Globe className={`w-3.5 h-3.5 shrink-0 ${isGlass ? 'text-orange-300' : 'text-pink-600'}`} />
        <span className="tabular-nums">{shortCode}</span>
        <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute top-full mt-1.5 end-0 z-30 min-w-[136px] rounded-xl bg-white border border-pink-100 shadow-xl py-1.5">
          {APP_LANGUAGES.map((item) => {
            const active = item.id === lang;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onChangeLang(item.id);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:bg-[#FFF5F7] ${
                  active
                    ? 'bg-[#FFF5F7] text-pink-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{item.nativeLabel}</span>
                <span className="text-[10px] font-extrabold opacity-75">{item.id.toUpperCase()}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const LoginPortal: React.FC<LoginPortalProps> = ({
  lang,
  onChangeLang,
  initialMode = 'login',
  requireMasterAdmin = false,
  isModal = false,
  onClose,
  onAuthenticated,
  siteName = 'Linko Pro',
  brandLogoUrl,
  brandIconUrl,
}) => {
  const isAr = lang === 'ar';
  const {
    user,
    authReady,
    isMasterAdmin,
    isVerified,
    redirectError,
    clearRedirectError,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    sendResetEmail,
    reloadUser,
    logout,
  } = useFirebaseAuth();

  const [authMode, setAuthMode] = useState<AuthViewMode>(
    requireMasterAdmin ? 'login' : initialMode
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [rememberedPasskeyEmail, setRememberedPasskeyEmail] = useState('');

  useEffect(() => {
    let active = true;
    void isDevicePasskeySupported().then((ok) => {
      if (active && ok) {
        setPasskeySupported(true);
        setRememberedPasskeyEmail(getRememberedPasskeyEmail());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const resolvedBrandName = formatBrandDisplayName(siteName || 'Linko Pro');

  useEffect(() => {
    if (!requireMasterAdmin) {
      setAuthMode(initialMode);
    }
  }, [initialMode, requireMasterAdmin]);

  useEffect(() => {
    if (!authReady || !user) return;
    if (requireMasterAdmin && isMasterAdmin && onAuthenticated) {
      onAuthenticated();
    } else if (!requireMasterAdmin && isVerified && onAuthenticated) {
      onAuthenticated();
    }
  }, [authReady, user, isMasterAdmin, isVerified, requireMasterAdmin, onAuthenticated]);

  // Close modal on Escape key & lock body scroll when opened as overlay modal
  useEffect(() => {
    if (!isModal) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModal, onClose]);

  const handleGoogleSignIn = () => {
    const authPromise = signInWithGoogle();
    setErrorMsg('');
    setSuccessMsg('');
    clearRedirectError();
    setIsSubmitting(true);
    void authPromise
      .then((res) => {
        if (res.redirecting) {
          return;
        }
        if (!res.ok) {
          setErrorMsg(isAr ? res.errorAr || '' : res.errorEn || '');
        }
        setIsSubmitting(false);
      })
      .catch(() => {
        setErrorMsg(
          pickLang(
            lang,
            'حدث خطأ أثناء تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.',
            'Google sign-in failed. Please try again.',
            'Google ile giriş başarısız oldu. Lütfen tekrar deneyin.'
          )
        );
        setIsSubmitting(false);
      });
  };

  const handlePasskeySignIn = async () => {
    const targetEmail = rememberedPasskeyEmail || email.trim().toLowerCase();
    if (!targetEmail) {
      setErrorMsg(
        pickLang(
          lang,
          'أدخل البريد الإلكتروني المرتبط بالبصمة أولاً.',
          'Enter your email linked to the passkey first.',
          'Önce geçiş anahtarına bağlı e-posta adresinizi girin.'
        )
      );
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setIsSubmitting(true);
    try {
      const res = await signInWithDevicePasskey(targetEmail);
      if (!res.ok) {
        setErrorMsg(pickLang(lang, res.errorAr || '', res.errorEn || '', res.errorTr || ''));
        setRememberedPasskeyEmail(getRememberedPasskeyEmail());
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClearPasskeyAccount = () => {
    clearRememberedPasskeyEmail();
    setRememberedPasskeyEmail('');
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim().toLowerCase();

    if (authMode === 'forgot') {
      if (!cleanEmail) {
        setErrorMsg(
          pickLang(
            lang,
            'أدخل بريدك الإلكتروني أولاً لاستلام رابط إعادة تعيين كلمة المرور.',
            'Enter your email first to receive a password reset link.',
            'Şifre sıfırlama bağlantısı almak için önce e-posta adresinizi girin.'
          )
        );
        return;
      }
      setIsSubmitting(true);
      try {
        const res = await sendResetEmail(cleanEmail);
        if (!res.ok) {
          setErrorMsg(isAr ? res.errorAr || '' : res.errorEn || '');
        } else {
          setSuccessMsg(
            pickLang(
              lang,
              'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.',
              'Password reset email sent.',
              'Şifre sıfırlama e-postası gönderildi.'
            )
          );
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!cleanEmail || !password) {
      setErrorMsg(
        pickLang(
          lang,
          'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
          'Please enter email and password.',
          'Lütfen e-posta adresinizi ve şifrenizi girin.'
        )
      );
      return;
    }

    if (authMode === 'register') {
      if (password.length < 8) {
        setErrorMsg(
          pickLang(
            lang,
            'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.',
            'Password must be at least 8 characters.',
            'Şifre en az 8 karakter olmalıdır.'
          )
        );
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg(
          pickLang(
            lang,
            'كلمتا المرور غير متطابقتين.',
            'Passwords do not match.',
            'Şifreler eşleşmiyor.'
          )
        );
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const res =
        authMode === 'register'
          ? await registerWithEmail(cleanEmail, password)
          : await signInWithEmail(cleanEmail, password);

      if (!res.ok) {
        setErrorMsg(isAr ? res.errorAr || '' : res.errorEn || '');
        return;
      }

      if (res.needsEmailVerification) {
        setSuccessMsg(
          pickLang(
            lang,
            'تم إرسال رابط توثيق إلى بريدك الإلكتروني. افتح الرابط ثم اضغط على زر التحديث أدناه للمتابعة.',
            'A verification link has been sent to your email. Click it, then refresh below to continue.',
            'E-posta adresinize doğrulama bağlantısı gönderildi. Bağlantıya tıkladıktan sonra aşağıdan yenileyin.'
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const verified = await reloadUser();
      if (!verified) {
        setErrorMsg(
          pickLang(
            lang,
            'لم يتم تأكيد البريد بعد. تحقق من صندوق الوارد أو مجلد الرسائل غير المرغوب فيها ثم أعد المحاولة.',
            'Email is not verified yet. Please check your inbox or spam folder and try again.',
            'E-posta henüz doğrulanmadı. Gelen kutunuzu veya spam klasörünü kontrol edin.'
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await resendVerificationEmail();
      if (!res.ok) {
        setErrorMsg(isAr ? res.errorAr || '' : res.errorEn || '');
      } else {
        setSuccessMsg(
          pickLang(
            lang,
            'تم إعادة إرسال رابط التوثيق إلى بريدك.',
            'Verification email resent.',
            'Doğrulama e-postası yeniden gönderildi.'
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const switchMode = (next: AuthViewMode) => {
    setAuthMode(next);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const wrapOverlay = (content: React.ReactNode) => {
    if (!isModal) {
      return <div className="w-full py-6 sm:py-10 px-4">{content}</div>;
    }
    return (
      <div
        role="dialog"
        aria-modal="true"
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) {
            onClose();
          }
        }}
        className="fixed inset-0 z-50 bg-black/45 backdrop-blur-md flex flex-col lg:items-center lg:justify-center lg:py-8 lg:px-6 overflow-y-auto overflow-x-hidden"
      >
        {content}
      </div>
    );
  };

  // Case A: User is signed in, but email is not verified yet
  if (authReady && user && !isVerified) {
    return wrapOverlay(
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md mx-auto my-auto bg-white rounded-3xl border border-pink-100 shadow-2xl p-8 space-y-5 text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-[#FFF5F7] border border-pink-200 text-pink-600 flex items-center justify-center mx-auto">
          <Mail className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900">
            {pickLang(lang, 'توثيق البريد الإلكتروني مطلوب', 'Email Verification Required', 'E-posta Doğrulaması Gerekli')}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {pickLang(
              lang,
              `حفاظاً على أمان حسابك وخصوصية بياناتك، يرجى توثيق البريد (${user.email}) قبل المتابعة.`,
              `To protect your account security, please verify (${user.email}) before continuing.`,
              `Hesap güvenliğiniz için devam etmeden önce (${user.email}) adresini doğrulayın.`
            )}
          </p>
        </div>

        {errorMsg && (
          <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
            {successMsg}
          </div>
        )}

        <div className="space-y-2.5 pt-2">
          <button
            onClick={handleCheckVerification}
            disabled={isSubmitting}
            className="w-full min-h-[44px] py-3 rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-orange-500 hover:opacity-95 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all duration-200 shadow-md shadow-pink-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{pickLang(lang, 'تم التوثيق — متابعة الدخول', 'I Verified — Continue', 'Doğruladım — Devam Et')}</span>
          </button>

          <button
            onClick={handleResendVerification}
            disabled={isSubmitting}
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{pickLang(lang, 'إعادة إرسال رابط التوثيق', 'Resend Verification Email', 'Doğrulama E-postasını Yeniden Gönder')}</span>
          </button>

          <button
            onClick={() => void logout(null)}
            className="w-full min-h-[40px] py-2 rounded-xl text-rose-700 hover:bg-rose-50 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{pickLang(lang, 'تسجيل الخروج واستخدام حساب Google', 'Sign Out & Use Google', 'Çıkış Yap ve Google Kullan')}</span>
          </button>
        </div>
      </div>
    );
  }

  // Case B: Master Admin portal accessed by a non-master verified user
  if (authReady && user && requireMasterAdmin && !isMasterAdmin) {
    return wrapOverlay(
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md mx-auto my-auto bg-white rounded-3xl border border-rose-200 shadow-2xl p-8 space-y-5 text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-900">
            {pickLang(lang, 'الدخول محصور بحساب الماستر فقط', 'Master Admin Access Only', 'Yalnızca Master Yönetici Erişimi')}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {pickLang(
              lang,
              `أنت مسجل حالياً بالحساب (${user.email}). لوحة التحكم العليا محمية ومحصورة حصرياً بحساب مالك المنصة الموثق.`,
              `You are signed in as (${user.email}). Master Admin access is strictly restricted to the verified platform owner account.`,
              `Şu anda (${user.email}) ile giriş yaptınız. Master panel yalnızca yetkili platform sahibi hesabına açıktır.`
            )}
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            onClick={() => void logout(null)}
            className="w-full min-h-[44px] py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer flex items-center justify-center gap-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
          >
            <LogOut className="w-4 h-4" />
            <span>{pickLang(lang, 'تسجيل الخروج والدخول بحساب الماستر', 'Sign Out & Switch Account', 'Çıkış Yap ve Hesap Değiştir')}</span>
          </button>
          <a
            href="/dashboard/"
            className="w-full min-h-[44px] py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center transition-colors duration-200"
          >
            {pickLang(lang, 'الانتقال إلى لوحة العميل الخاصة بك', 'Go to Your Client Dashboard', 'Müşteri Paneline Git')}
          </a>
        </div>
      </div>
    );
  }

  const panelHeading =
    authMode === 'register'
      ? pickLang(lang, 'ابدأ رحلتك الآن', 'Create Your Space', 'Hesabınızı Oluşturun')
      : authMode === 'forgot'
        ? pickLang(lang, 'استعادة الوصول', 'Recover Access', 'Erişimi Kurtar')
        : pickLang(lang, 'أهلاً بعودتك', 'Welcome Back', 'Tekrar Hoş Geldiniz');

  const panelSubtitle =
    authMode === 'register'
      ? pickLang(
          lang,
          'أنشئ صفحتك الذكية وبطاقات NFC وأدر جميع روابطك من مكان واحد مع تجربة مجانية لمدة 7 أيام.',
          'Build your smart bio page and NFC cards with a 7-day free trial from one secure place.',
          '7 günlük ücretsiz deneme ile akıllı biyografi sayfanızı ve NFC kartlarınızı tek yerden yönetin.'
        )
      : authMode === 'forgot'
        ? pickLang(
            lang,
            'أدخل بريدك الإلكتروني وسنرسل لك رابطاً آمناً لإعادة تعيين كلمة المرور فوراً.',
            'Enter your email and we will send you a secure password reset link right away.',
            'E-posta adresinizi girin, size güvenli bir şifre sıfırlama bağlantısı gönderelim.'
          )
        : pickLang(
            lang,
            'أكمل من حيث توقفت وأدر صفحتك وروابطك وبطاقات NFC من مكان واحد بسهولة وأمان.',
            'Pick up where you left off and manage your smart bio page and NFC cards securely in one place.',
            'Kaldığınız yerden devam edin ve sayfanızı, bağlantılarınızı ve NFC kartlarınızı güvenle yönetin.'
          );

  const formTitle =
    authMode === 'register'
      ? pickLang(lang, 'إنشاء حساب جديد', 'Create Account', 'Yeni Hesap Oluştur')
      : authMode === 'forgot'
        ? pickLang(lang, 'نسيت كلمة المرور؟', 'Reset Password', 'Şifre Sıfırlama')
        : pickLang(lang, 'تسجيل الدخول', 'Sign In', 'Giriş Yap');

  const formSubtitle =
    authMode === 'register'
      ? pickLang(
          lang,
          'ابدأ تجربتك المجانية لمدة 7 أيام بدون بطاقة ائتمان.',
          'Start your 7-day free trial with no credit card required.',
          'Kredi kartı olmadan 7 günlük ücretsiz denemenizi başlatın.'
        )
      : authMode === 'forgot'
        ? pickLang(
            lang,
            'أدخل بريدك الإلكتروني المسجّل لإرسال رابط إعادة التعيين.',
            'Enter your registered email to receive a reset link.',
            'Sıfırlama bağlantısı almak için kayıtlı e-postanızı girin.'
          )
        : pickLang(
            lang,
            'أدخل بيانات حسابك أو استخدم طريقة الدخول المتاحة لك.',
            'Enter your account details or choose your preferred sign-in method.',
            'Hesap bilgilerinizi girin veya tercih ettiğiniz giriş yöntemini seçin.'
          );

  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  return wrapOverlay(
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      onClick={(e) => e.stopPropagation()}
      className={`w-full mx-auto bg-white overflow-hidden flex flex-col md:flex-row relative ${
        isModal
          ? 'min-h-screen md:min-h-0 md:my-auto md:max-w-5xl md:rounded-3xl md:shadow-2xl md:shadow-black/30 md:border md:border-pink-100/80'
          : 'min-h-0 max-w-5xl rounded-3xl border border-pink-100 shadow-xl'
      }`}
    >
      {/* Side / Header Brand Panel using Link Pro's established palette */}
      <div className="w-full md:w-1/2 relative bg-slate-950 text-white flex flex-col justify-between overflow-hidden shrink-0 md:min-h-[620px]">
        <BrandWaveArtwork />

        <div className="relative z-10 flex flex-col justify-between h-full px-5 pt-5 pb-11 lg:px-8 lg:pt-8 lg:pb-8">
          {/* Top Row: Brand mark (+ Mobile language & close controls) */}
          <div className="flex items-center justify-between gap-3">
            <BrandMark
              siteName={resolvedBrandName}
              brandLogoUrl={brandLogoUrl}
              brandIconUrl={brandIconUrl}
              compact
            />

            <div className="flex items-center gap-2 md:hidden">
              <LanguagePill lang={lang} onChangeLang={onChangeLang} variant="glass" />
              {onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-white hover:bg-white/25 flex items-center justify-center cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                  aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <a
                  href="/"
                  className="px-2.5 py-1.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-white text-xs font-bold flex items-center gap-1"
                >
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  <span>{pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}</span>
                </a>
              )}
            </div>
          </div>

          {/* Mobile compact welcome heading */}
          <div className="md:hidden pt-5">
            <h2 className="text-xl font-black text-white leading-tight">{panelHeading}</h2>
          </div>

          {/* Desktop middle welcome copy */}
          <div className="hidden md:block my-auto py-10 space-y-3 text-start">
            <h2 className="text-3xl font-black text-white leading-tight tracking-tight">
              {panelHeading}
            </h2>
            <p className="text-sm text-white/90 leading-relaxed max-w-[270px] font-medium">
              {panelSubtitle}
            </p>
          </div>

          {/* Desktop bottom trust line */}
          <div className="hidden md:block pt-5 border-t border-white/15 space-y-1.5 text-start">
            <p className="text-xs font-extrabold text-white">
              {pickLang(
                lang,
                'دخول آمن ومباشر إلى لوحة التحكم',
                'Direct & secure workspace access',
                'Kontrol paneline güvenli doğrudan erişim'
              )}
            </p>
            <p className="text-[11px] text-white/80 font-semibold flex items-center gap-2 flex-wrap">
              <span>{pickLang(lang, 'دعم البصمة', 'Passkey Support', 'Biyometrik destek')}</span>
              <span aria-hidden="true">·</span>
              <span>{pickLang(lang, 'حساب Google الموثق', 'Verified Google Sign-In', 'Google ile giriş')}</span>
              <span aria-hidden="true">·</span>
              <span>{pickLang(lang, '3 لغات', '3 Languages', '3 Dil')}</span>
            </p>
          </div>
        </div>

        {/* Mobile horizontal white wave seam */}
        <svg
          className="md:hidden absolute -bottom-px inset-x-0 w-full h-7 text-white pointer-events-none z-10"
          viewBox="0 0 400 32"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,16 C85,34 195,-4 300,18 C345,27 378,24 400,16 L400,32 L0,32 Z" fill="currentColor" />
        </svg>

        {/* Desktop vertical white wave seam hugging the form side */}
        <svg
          className={`hidden md:block absolute top-0 bottom-0 w-10 h-full text-white pointer-events-none z-20 ${
            isAr ? '-left-px' : '-right-px scale-x-[-1]'
          }`}
          viewBox="0 0 44 640"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,0 L28,0 C10,120 42,225 22,340 C4,445 36,530 16,640 L0,640 Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {/* Form Panel (50% on desktop) */}
      <div className="w-full md:w-1/2 bg-white flex-1 flex flex-col justify-between px-5 sm:px-8 lg:px-12 py-6 lg:py-8">
        {/* Desktop top bar: Language switcher + Close button */}
        <div className="hidden md:flex items-center justify-between gap-3 mb-4">
          <div>
            <LanguagePill lang={lang} onChangeLang={onChangeLang} variant="light" />
          </div>
          <div>
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-[#FFF5F7] border border-slate-200 hover:border-pink-200 text-slate-600 hover:text-pink-700 flex items-center justify-center cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
                aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <a
                href="/"
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                <span>{pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}</span>
              </a>
            )}
          </div>
        </div>

        {/* Centered Auth Form */}
        <div className="w-full max-w-[400px] mx-auto my-auto space-y-5">
          {/* Heading */}
          <div className="space-y-1 text-start">
            <h1 className="text-2xl sm:text-[26px] font-black text-slate-900 tracking-tight">
              {formTitle}
            </h1>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              {formSubtitle}
            </p>
          </div>

          {(errorMsg || redirectError) && (
            <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2 text-start">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="leading-relaxed">
                {errorMsg || (isAr ? redirectError?.errorAr : redirectError?.errorEn)}
              </span>
            </div>
          )}

          {successMsg && (
            <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-start gap-2 text-start">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span className="leading-relaxed">{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {/* Email */}
            <div className="space-y-1.5 text-start">
              <label htmlFor="login-email" className="text-xs font-extrabold text-slate-800 block">
                {pickLang(lang, 'البريد الإلكتروني', 'Email Address', 'E-posta Adresi')}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-pink-600 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@business.com"
                  required
                  autoComplete="email"
                  dir="ltr"
                  className={`w-full min-h-[44px] h-11 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-pink-200 focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 ${
                    isAr ? 'pe-10 ps-3.5 text-left' : 'ps-10 pe-3.5 text-left'
                  }`}
                />
              </div>
            </div>

            {/* Password (hidden in forgot mode) */}
            {authMode !== 'forgot' && (
              <div className="space-y-1.5 text-start">
                <label htmlFor="login-password" className="text-xs font-extrabold text-slate-800 block">
                  {pickLang(lang, 'كلمة المرور', 'Password', 'Şifre')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-pink-600 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={8}
                    autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                    dir="ltr"
                    className={`w-full min-h-[44px] h-11 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-pink-200 focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 ${
                      isAr ? 'pe-10 ps-10 text-left' : 'ps-10 pe-10 text-left'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="w-9 h-9 rounded-lg absolute top-1/2 -translate-y-1/2 end-1 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
                    aria-label={pickLang(lang, 'إظهار أو إخفاء كلمة المرور', 'Toggle password visibility', 'Şifreyi göster/gizle')}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {/* Confirm Password (register mode only) */}
            {authMode === 'register' && !requireMasterAdmin && (
              <div className="space-y-1.5 text-start">
                <label htmlFor="login-confirm-password" className="text-xs font-extrabold text-slate-800 block">
                  {pickLang(lang, 'تأكيد كلمة المرور', 'Confirm Password', 'Şifreyi Onayla')}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-pink-600 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                  <input
                    id="login-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    dir="ltr"
                    className={`w-full min-h-[44px] h-11 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 hover:border-pink-200 focus:outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 ${
                      isAr ? 'pe-10 ps-3.5 text-left' : 'ps-10 pe-3.5 text-left'
                    }`}
                  />
                </div>
              </div>
            )}

            {/* Forgot password & switch passkey account row */}
            {authMode === 'login' && (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                {passkeySupported && rememberedPasskeyEmail ? (
                  <button
                    type="button"
                    onClick={handleClearPasskeyAccount}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
                  >
                    {pickLang(lang, 'تغيير حساب البصمة', 'Switch passkey account', 'Biyometrik hesabı değiştir')}
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-xs font-extrabold text-pink-700 hover:text-rose-600 cursor-pointer transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
                >
                  {pickLang(lang, 'نسيت كلمة المرور؟', 'Forgot password?', 'Şifremi unuttum?')}
                </button>
              </div>
            )}

            {authMode === 'forgot' && (
              <div className="flex items-center justify-start pt-0.5">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
                >
                  <BackIcon className="w-3.5 h-3.5" />
                  <span>{pickLang(lang, 'العودة لتسجيل الدخول', 'Back to sign in', 'Girişe dön')}</span>
                </button>
              </div>
            )}

            {/* Single Dominant Primary CTA (Link Pro's signature pink-600 -> rose-500 -> orange-500 gradient) */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] h-11 rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-orange-500 hover:opacity-95 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all duration-200 shadow-lg shadow-pink-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 focus-visible:ring-offset-2 mt-1"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isSubmitting
                  ? pickLang(lang, 'جاري التحقق...', 'Processing...', 'İşleniyor...')
                  : authMode === 'register'
                    ? pickLang(lang, 'إنشاء حساب جديد', 'Create Account', 'Hesap Oluştur')
                    : authMode === 'forgot'
                      ? pickLang(lang, 'إرسال رابط إعادة التعيين', 'Send Reset Link', 'Sıfırlama Bağlantısı Gönder')
                      : pickLang(lang, 'تسجيل الدخول', 'Sign In', 'Giriş Yap')}
              </span>
            </button>

            {/* Real WebAuthn Fingerprint / Passkey Sign-In button (shown whenever device supports Passkeys) */}
            {authMode === 'login' && passkeySupported && (
              <button
                type="button"
                onClick={() => void handlePasskeySignIn()}
                disabled={isSubmitting}
                className="w-full min-h-[44px] h-11 px-3 rounded-xl border border-slate-200 bg-white hover:bg-[#FFF5F7] hover:border-pink-200 text-slate-900 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
              >
                <Fingerprint className="w-4 h-4 text-pink-600 shrink-0" />
                <span className="truncate">
                  {rememberedPasskeyEmail
                    ? pickLang(
                        lang,
                        `الدخول بالبصمة · ${rememberedPasskeyEmail}`,
                        `Sign in with Passkey · ${rememberedPasskeyEmail}`,
                        `Biyometrik Giriş · ${rememberedPasskeyEmail}`
                      )
                    : pickLang(
                        lang,
                        'الدخول بالبصمة',
                        'Sign in with Passkey',
                        'Biyometrik Giriş'
                      )}
                </span>
              </button>
            )}
          </form>

          {/* Social Sign-In (hidden in forgot mode) */}
          {authMode !== 'forgot' && (
            <>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[11px] text-slate-600 font-bold">
                  {pickLang(lang, 'أو المتابعة عبر', 'Or continue with', 'Veya şununla devam et')}
                </span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting}
                className="w-full min-h-[44px] h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-[#FFF5F7] hover:border-pink-200 text-slate-800 text-sm font-extrabold flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
              >
                <GoogleGlyph className="w-4 h-4 shrink-0" />
                <span>
                  {pickLang(
                    lang,
                    'المتابعة بحساب Google',
                    'Continue with Google',
                    'Google ile devam et'
                  )}
                </span>
              </button>
            </>
          )}

          {/* Switch Login <-> Register */}
          {!requireMasterAdmin && authMode !== 'forgot' && (
            <div className="text-center text-xs font-semibold text-slate-600 pt-1">
              {authMode === 'login' ? (
                <>
                  <span>{pickLang(lang, 'جديد هنا؟', 'New here?', 'Yeni misiniz?')} </span>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-black text-pink-700 hover:text-rose-600 cursor-pointer transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
                  >
                    {pickLang(lang, 'إنشاء حساب جديد', 'Create an account', 'Yeni hesap oluştur')}
                  </button>
                </>
              ) : (
                <>
                  <span>{pickLang(lang, 'لديك حساب بالفعل؟', 'Already have an account?', 'Zaten hesabınız var mı?')} </span>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-black text-pink-700 hover:text-rose-600 cursor-pointer transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40"
                  >
                    {pickLang(lang, 'تسجيل الدخول', 'Sign in', 'Giriş yap')}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Bottom Footer */}
        <div className="mt-6 pt-3 flex items-center justify-between text-[11px] text-slate-500 font-semibold w-full max-w-[400px] mx-auto">
          <span>{resolvedBrandName}</span>
          <span className="tabular-nums">© 2026</span>
        </div>
      </div>
    </div>
  );
};
