import { useState, useEffect } from 'react';
import { SuperAdmin } from '../src/components/SuperAdmin';
import { LoginPortal } from '../src/components/LoginPortal';
import { useFirebaseAuth } from '../src/firebase/authContext';
import { fetchPlatformSettings, PlatformSettingsDoc, TenantDoc } from '../src/firebase/saasService';
import { sanitizeSlug } from '../src/utils/urlSecurity';
import { AppLang, detectInitialLanguage, persistLanguage, pickLang } from '../src/utils/i18n';
import { applyBrandFavicon } from '../src/utils/mainSiteSync';
import { openSafeNewTab } from '../src/utils/smartNav';
import { Loader2 } from 'lucide-react';

export default function MasterAdminApp() {
  const { authReady, isMasterAdmin, logout } = useFirebaseAuth();
  const [lang, setLangState] = useState<AppLang>(() => detectInitialLanguage());
  const [brandSettings, setBrandSettings] = useState<PlatformSettingsDoc | null>(null);
  const setLang = (next: AppLang) => {
    setLangState(next);
    persistLanguage(next);
  };

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        window.location.href = '/';
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lang]);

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

  if (authReady && isMasterAdmin) {
    return (
      <SuperAdmin
        lang={lang}
        setLang={setLang}
        onLogout={() => void logout()}
        onImpersonateTenant={handleImpersonateTenant}
        onManageTenantServices={handleManageTenantServices}
        onViewTenantPublic={handleViewTenantPublic}
      />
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
        {!authReady ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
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
