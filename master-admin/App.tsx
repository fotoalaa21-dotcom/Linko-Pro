import { useState, useEffect, Suspense } from 'react';
import { LoginPortal } from '../src/components/LoginPortal';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { useFirebaseAuth } from '../src/firebase/authContext';
import { fetchPlatformSettings, PlatformSettingsDoc, TenantDoc } from '../src/firebase/saasService';
import { sanitizeSlug } from '../src/utils/urlSecurity';
import { AppLang, detectInitialLanguage, persistLanguage, pickLang } from '../src/utils/i18n';
import { applyBrandFavicon } from '../src/utils/mainSiteSync';
import { openSafeNewTab } from '../src/utils/smartNav';
import { lazyWithRetry } from '../src/utils/lazyWithRetry';
import { useAuthReadyTimeout, useDocumentLanguageSync, useSsoCodeExchange } from '../src/utils/useAppShell';
import { AlertCircle, Loader2 } from 'lucide-react';

const SuperAdmin = lazyWithRetry(() =>
  import('../src/components/SuperAdmin').then((m) => ({ default: m.SuperAdmin }))
);

export default function MasterAdminApp() {
  const { authReady, isMasterAdmin, logout } = useFirebaseAuth();
  const [lang, setLangState] = useState<AppLang>(() => detectInitialLanguage());
  const [brandSettings, setBrandSettings] = useState<PlatformSettingsDoc | null>(null);
  const setLang = (next: AppLang) => {
    setLangState(next);
    persistLanguage(next);
  };

  useDocumentLanguageSync(lang);
  const { ssoState, ssoError, setSsoState } = useSsoCodeExchange();
  const authTimedOut = useAuthReadyTimeout(!authReady || ssoState === 'verifying', 6000);

  useEffect(() => {
    void fetchPlatformSettings().then((s) => {
      setBrandSettings(s);
      applyBrandFavicon(s.brandIconUrl || s.brandLogoUrl);
    });
  }, []);

  const handleImpersonateTenant = (target: TenantDoc) => {
    openSafeNewTab(`/dashboard/?tenantId=${encodeURIComponent(target.id)}`);
  };

  const handleManageTenantServices = (target: TenantDoc) => {
    openSafeNewTab(`/dashboard/?tenantId=${encodeURIComponent(target.id)}`);
  };

  const handleViewTenantPublic = (slug: string) => {
    const safeSlug = encodeURIComponent(sanitizeSlug(slug, ''));
    openSafeNewTab(`/public-view/?slug=${safeSlug}`);
  };

  if (authReady && ssoState === 'idle' && isMasterAdmin) {
    return (
      <ErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-screen bg-slate-950 text-slate-300 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            </div>
          }
        >
          <SuperAdmin
            lang={lang}
            setLang={setLang}
            onLogout={() => void logout()}
            onImpersonateTenant={handleImpersonateTenant}
            onManageTenantServices={handleManageTenantServices}
            onViewTenantPublic={handleViewTenantPublic}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-center items-center relative py-6 px-4">
      <div className="absolute top-4 start-4 z-50 flex items-center gap-2">
        <a
          href="/"
          className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold backdrop-blur-md border border-white/15 transition flex items-center gap-1.5 cursor-pointer"
        >
          <span>{pickLang(lang, 'العودة للرئيسية', 'Back to Home', 'Ana Sayfa')}</span>
        </a>
      </div>
      <div className="w-full max-w-[940px] mx-auto">
        {!authReady || ssoState === 'verifying' ? (
          <div className="flex flex-col items-center justify-center gap-4 py-24 text-slate-300 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
            {ssoState === 'verifying' && (
              <span className="text-xs font-bold">
                {pickLang(
                  lang,
                  'جاري التحقق من دخولك الموحّد عبر علاء ريكلام...',
                  'Verifying your Alaa Reklam Single Sign-On...',
                  'Alaa Reklam Tek Oturum Açma doğrulanıyor...'
                )}
              </span>
            )}
            {authTimedOut && (
              <div className="space-y-3 pt-2">
                <p className="text-xs text-slate-400">
                  {pickLang(
                    lang,
                    'استغرق التحقق وقتاً أطول من المعتاد.',
                    'Verification is taking longer than expected.',
                    'Doğrulama beklenenden uzun sürüyor.'
                  )}
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition cursor-pointer"
                  >
                    {pickLang(lang, 'إعادة المحاولة', 'Retry', 'Tekrar Dene')}
                  </button>
                  <a
                    href="/"
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
                  >
                    {pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}
                  </a>
                </div>
              </div>
            )}
          </div>
        ) : ssoState === 'error' ? (
          <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-slate-900 border border-rose-500/40 shadow-lg text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-100">
              {ssoError ||
                pickLang(
                  lang,
                  'تعذّر إتمام تسجيل الدخول الموحّد. يرجى تسجيل الدخول بحساب الإدارة يدوياً.',
                  'Single Sign-On could not be completed. Please sign in manually.',
                  'Tek Oturum Açma tamamlanamadı. Lütfen manuel giriş yapın.'
                )}
            </p>
            <button
              type="button"
              onClick={() => setSsoState('idle')}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition cursor-pointer"
            >
              {pickLang(lang, 'تسجيل الدخول يدوياً', 'Sign In Manually', 'Manuel Giriş Yap')}
            </button>
          </div>
        ) : (
          <LoginPortal
            lang={lang}
            onChangeLang={setLang}
            requireMasterAdmin
            onClose={() => { window.location.href = '/'; }}
            siteName={brandSettings?.siteName}
            brandLogoUrl={brandSettings?.brandLogoUrl}
            brandIconUrl={brandSettings?.brandIconUrl}
          />
        )}
      </div>
    </div>
  );
}
