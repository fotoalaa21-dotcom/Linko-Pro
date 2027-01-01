import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
import type { DashboardTab } from '../src/components/Dashboard';
import { LoginPortal } from '../src/components/LoginPortal';
import { SubscriptionBanner } from '../src/components/SubscriptionBanner';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { LinkoBrandMark } from '../src/components/LinkoBrandMark';
import { useFirebaseAuth } from '../src/firebase/authContext';
import {
  DEFAULT_PLATFORM_SETTINGS,
  fetchMyRenewalRequests,
  fetchMyTenant,
  fetchPlatformSettings,
  fetchPublicProfileWithContent,
  fetchTenantById,
  isTenantSubscriptionActive,
  mapFirestoreToTenantProfile,
  PlatformSettingsDoc,
  PublicProfileDoc,
  RenewalRequestDoc,
  saveWorkspaceProfileAndLinks,
  TenantDoc,
} from '../src/firebase/saasService';
import { INITIAL_TENANT_PROFILE } from '../src/data/mockData';
import { TenantProfile } from '../src/types';
import { sanitizeSlug } from '../src/utils/urlSecurity';
import { formatBrandDisplayName } from '../src/utils/brandName';
import { sanitizeTemplateSlug } from '../src/utils/templatePreview';
import { AppLang, detectInitialLanguage, persistLanguage, pickLang } from '../src/utils/i18n';
import {
  applyBrandFavicon,
  syncMainSiteSubscriptionStatus,
} from '../src/utils/mainSiteSync';
import { lazyWithRetry } from '../src/utils/lazyWithRetry';
import { useAuthReadyTimeout, useDocumentLanguageSync, useSsoCodeExchange } from '../src/utils/useAppShell';
import { readTabFromSearch, useUnsavedChangesWarning } from '../src/utils/smartNav';
import { LangSwitcher } from '../src/components/LangSwitcher';
import { AlertCircle, Eye, ShieldCheck, LogOut, Loader2 } from 'lucide-react';

const Dashboard = lazyWithRetry(() =>
  import('../src/components/Dashboard').then((m) => ({ default: m.Dashboard }))
);
const TenantOnboarding = lazyWithRetry(() =>
  import('../src/components/TenantOnboarding').then((m) => ({ default: m.TenantOnboarding }))
);

export default function AccountDashboardApp() {
  const { user, authReady, isMasterAdmin, isVerified, logout } = useFirebaseAuth();

  const [lang, setLangState] = useState<AppLang>(() => detectInitialLanguage());
  const setLang = (next: AppLang) => {
    setLangState(next);
    persistLanguage(next);
  };
  const isAr = lang === 'ar';

  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsDoc>(DEFAULT_PLATFORM_SETTINGS);
  const [tenantDoc, setTenantDoc] = useState<TenantDoc | null>(null);
  const [tenantProfile, setTenantProfile] = useState<TenantProfile>(INITIAL_TENANT_PROFILE);
  const [savedLinkIds, setSavedLinkIds] = useState<string[]>([]);
  const [renewalRequests, setRenewalRequests] = useState<RenewalRequestDoc[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [refreshingSubStatus, setRefreshingSubStatus] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [lastSavedSnapshot, setLastSavedSnapshot] = useState<string>('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const loadedTenantIdRef = useRef<string>('');

  const { ssoState, ssoError, setSsoState } = useSsoCodeExchange();
  const authTimedOut = useAuthReadyTimeout(!authReady || ssoState === 'verifying', 6000);

  const initialRequestedSlug =
    typeof window !== 'undefined'
      ? sanitizeSlug(new URLSearchParams(window.location.search).get('slug') || '', '')
      : '';

  const initialRequestedTemplate = (() => {
    if (typeof window === 'undefined') return '';
    const fromQuery = sanitizeTemplateSlug(new URLSearchParams(window.location.search).get('template') || '');
    if (fromQuery) return fromQuery;
    try {
      return sanitizeTemplateSlug(window.localStorage.getItem('linkin_preselected_template') || '');
    } catch {
      return '';
    }
  })();

  const masterTargetTenantId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('tenantId') || ''
      : '';

  const allowedTabs: DashboardTab[] = [
    'overview',
    'inquiries',
    'nfc_studio',
    'themes',
    'qr_studio',
    'analytics',
    'billing',
    'languages',
    'custom_domain',
    'account_settings',
    'affiliate',
  ];
  const initialTab: DashboardTab | undefined =
    typeof window !== 'undefined'
      ? readTabFromSearch(allowedTabs) ?? undefined
      : undefined;

  useDocumentLanguageSync(lang);

  useEffect(() => {
    void fetchPlatformSettings().then((settings) => {
      setPlatformSettings(settings);
      applyBrandFavicon(settings.brandIconUrl || settings.brandLogoUrl);
    });
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (ssoState !== 'idle') return;
    if (!authReady || !user || !isVerified) return;
    if (isMasterAdmin && !masterTargetTenantId) {
      setTenantDoc(null);
      setRenewalRequests([]);
      return;
    }
    setLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      let targetTenant: TenantDoc | null = null;
      if (isMasterAdmin && masterTargetTenantId) {
        targetTenant = await fetchTenantById(masterTargetTenantId);
      } else {
        targetTenant = await fetchMyTenant(user.uid);
      }

      if (!targetTenant) {
        setTenantDoc(null);
        setRenewalRequests([]);
        return;
      }

      // Auto-sync subscription status with Alaa Reklam Main Site (cached 5 min)
      try {
        const syncRes = await syncMainSiteSubscriptionStatus(targetTenant.id);
        if (syncRes?.ok && syncRes.updatedTenant && !syncRes.cached) {
          const refreshedTenant = await fetchTenantById(targetTenant.id);
          if (refreshedTenant) {
            targetTenant = refreshedTenant;
          }
        }
      } catch {
        // Non-fatal: continue loading dashboard even if Main Site sync is unreachable
      }

      setTenantDoc(targetTenant);
      const shouldLoadRenewals = targetTenant.ownerUid === user.uid;
      const [profileResult, renewalsResult] = await Promise.allSettled([
        fetchPublicProfileWithContent(targetTenant.slug, { includeOwnerData: true }),
        shouldLoadRenewals ? fetchMyRenewalRequests(user.uid) : Promise.resolve<RenewalRequestDoc[]>([]),
      ]);

      if (profileResult.status === 'fulfilled') {
        const profileRes = profileResult.value;
        if (profileRes.state === 'ok') {
          const mapped = mapFirestoreToTenantProfile(
            profileRes.profile,
            profileRes.links,
            targetTenant,
            profileRes.stats,
            profileRes.services
          );
          setTenantProfile(mapped);
          loadedTenantIdRef.current = targetTenant.id;
          setLastSavedSnapshot(JSON.stringify(mapped));
          setSavedLinkIds(profileRes.links.map((l) => l.id));
        }
      } else {
        throw profileResult.reason;
      }

      if (shouldLoadRenewals && renewalsResult.status === 'fulfilled') {
        setRenewalRequests(renewalsResult.value);
      }
    } catch {
      setWorkspaceError(
        pickLang(
          lang,
          'تعذر تحميل بيانات لوحة التحكم. تحقق من الاتصال ثم أعد المحاولة.',
          'Failed to load your workspace data. Please check your connection and retry.',
          'Çalışma alanı verileri yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.'
        )
      );
    } finally {
      setLoadingWorkspace(false);
    }
  }, [ssoState, authReady, user, isVerified, isMasterAdmin, masterTargetTenantId, lang]);

  const handleRefreshAnalytics = useCallback(async () => {
    if (!tenantDoc) return;
    const profileRes = await fetchPublicProfileWithContent(tenantDoc.slug, { includeOwnerData: true });
    if (profileRes.state === 'ok') {
      setTenantProfile((prev) => {
        const clickMap = new Map(profileRes.links.map((l) => [l.id, l.clicks || 0]));
        return {
          ...prev,
          totalViews: profileRes.stats.viewsCount,
          totalClicks: profileRes.stats.clicksCount,
          inquiriesCount: profileRes.stats.inquiriesCount ?? prev.inquiriesCount,
          links: prev.links.map((l) =>
            clickMap.has(l.id) ? { ...l, clicks: clickMap.get(l.id) ?? l.clicks } : l
          ),
        };
      });
    }
  }, [tenantDoc]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleOnboardingCreated = async (createdTenant: TenantDoc, createdProfile: PublicProfileDoc) => {
    setTenantDoc(createdTenant);
    const profileRes = await fetchPublicProfileWithContent(createdProfile.slug, { includeOwnerData: true });
    if (profileRes.state === 'ok') {
      const mapped = mapFirestoreToTenantProfile(
        profileRes.profile,
        profileRes.links,
        createdTenant,
        profileRes.stats,
        profileRes.services
      );
      setTenantProfile(mapped);
      loadedTenantIdRef.current = createdTenant.id;
      setLastSavedSnapshot(JSON.stringify(mapped));
      setSavedLinkIds(profileRes.links.map((l) => l.id));
    } else {
      const mapped = mapFirestoreToTenantProfile(createdProfile, [], createdTenant, null, []);
      setTenantProfile(mapped);
      loadedTenantIdRef.current = createdTenant.id;
      setLastSavedSnapshot(JSON.stringify(mapped));
      setSavedLinkIds([]);
    }
  };

  const handleSaveToCloud = async () => {
    if (!tenantDoc) return;
    const isMasterManagingOther = isMasterAdmin && tenantDoc.ownerUid !== user?.uid;
    if (!isMasterManagingOther && !isTenantSubscriptionActive(tenantDoc)) {
      setSaveFeedback({
        type: 'error',
        text: isAr
          ? 'حسابك في وضع القراءة فقط لانتهاء الصلاحية. قدّم طلب تجديد لإعادة التفعيل.'
          : 'Your account is in read-only mode due to expiration. Request renewal to resume editing.',
      });
      return;
    }

    setIsSaving(true);
    setSaveFeedback(null);
    try {
      await saveWorkspaceProfileAndLinks(tenantDoc, tenantProfile, savedLinkIds);
      setLastSavedSnapshot(JSON.stringify(tenantProfile));
      setSavedLinkIds(
        tenantProfile.links
          .slice(0, 50)
          .map((l) => l.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64))
          .filter(Boolean)
      );
      setSaveFeedback({
        type: 'success',
        text: isAr
          ? 'تم حفظ كافة التغييرات والروابط في قاعدة بيانات Firestore بنجاح!'
          : 'All profile changes and links saved to Firestore!',
      });
      setTimeout(() => setSaveFeedback(null), 4000);
    } catch {
      setSaveFeedback({
        type: 'error',
        text: isAr
          ? 'تعذر الحفظ في Firestore. تأكد من سريان اشتراكك وصحة البيانات المدخلة.'
          : 'Failed to save to Firestore. Verify your subscription status and input lengths.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const refreshRequests = async () => {
    if (!user) return;
    const reqs = await fetchMyRenewalRequests(user.uid);
    setRenewalRequests(reqs);
  };

  const handleCheckSubscriptionStatus = useCallback(async () => {
    if (!tenantDoc || refreshingSubStatus) return;
    setRefreshingSubStatus(true);
    try {
      const syncRes = await syncMainSiteSubscriptionStatus(tenantDoc.id, { forceRefresh: true });
      if (!syncRes) {
        setSaveFeedback({
          type: 'error',
          text: pickLang(
            lang,
            'تعذر الاتصال بخادم التحقق من الاشتراك. حاول مرة أخرى بعد قليل.',
            'Could not reach subscription status server. Please try again shortly.',
            'Abonelik durumu sunucusuna ulaşılamadı. Lütfen biraz sonra tekrar deneyin.'
          ),
        });
        window.setTimeout(() => setSaveFeedback(null), 5000);
        return;
      }

      if (!syncRes.ok) {
        const isConfigMissing =
          syncRes.errorCode === 'MISSING_MAIN_SITE_URL' || syncRes.errorCode === 'MISSING_SYNC_KEY';
        setSaveFeedback({
          type: 'error',
          text: pickLang(
            lang,
            isConfigMissing
              ? 'ربط المتجر الرئيسي غير مفعّل في إعدادات الخادم حالياً.'
              : 'تعذر تحديث حالة الاشتراك حالياً. حاول مرة أخرى.',
            isConfigMissing
              ? 'Main store integration is not configured on the server yet.'
              : 'Could not refresh subscription status right now.',
            'Abonelik durumu şu anda güncellenemedi. Lütfen tekrar deneyin.'
          ),
        });
        window.setTimeout(() => setSaveFeedback(null), 5000);
        return;
      }

      const [freshTenant, freshReqs] = await Promise.all([
        fetchTenantById(tenantDoc.id),
        tenantDoc.ownerUid === user?.uid
          ? fetchMyRenewalRequests(user.uid)
          : Promise.resolve<RenewalRequestDoc[] | null>(null),
      ]);

      if (freshTenant) {
        setTenantDoc(freshTenant);
        const mappedPlan: 'free' | 'pro' | 'business' =
          freshTenant.plan === 'enterprise'
            ? 'business'
            : freshTenant.plan === 'pro'
              ? 'pro'
              : 'free';
        setTenantProfile((prev) => ({
          ...prev,
          plan: mappedPlan,
        }));
      }
      if (freshReqs) {
        setRenewalRequests(freshReqs);
      }

      if (syncRes.status === 'approved' && syncRes.updatedTenant) {
        setSaveFeedback({
          type: 'success',
          text: pickLang(
            lang,
            'تم التحقق من متجر علاء ريكلام وتفعيل اشتراكك وتحديث تاريخ الصلاحية بنجاح!',
            'Verified with Alaa Reklam store! Your subscription is now active and updated.',
            'Alaa Reklam mağazasından doğrulandı! Aboneliğiniz etkinleştirildi.'
          ),
        });
      } else if (syncRes.status === 'approved') {
        setSaveFeedback({
          type: 'success',
          text: pickLang(
            lang,
            'اشتراكك مفعّل ومحدّث بالفعل وفق آخر بيانات المتجر الرئيسي.',
            'Your subscription is already active and up to date with the main store.',
            'Aboneliğiniz ana mağaza verileriyle güncel ve aktif.'
          ),
        });
      } else if (syncRes.status === 'pending') {
        setSaveFeedback({
          type: 'success',
          text: pickLang(
            lang,
            'طلب التجديد لا يزال قيد المراجعة في متجر علاء ريكلام.',
            'Your renewal request is still pending approval on Alaa Reklam store.',
            'Yenileme talebiniz Alaa Reklam mağazasında hâlâ onay bekliyor.'
          ),
        });
      } else if (syncRes.status === 'rejected') {
        setSaveFeedback({
          type: 'error',
          text: pickLang(
            lang,
            'تم رفض آخر طلب تجديد في المتجر الرئيسي. يرجى مراجعة البيانات أو التواصل مع الدعم.',
            'Your latest renewal request was rejected by the main store.',
            'Son yenileme talebiniz ana mağaza tarafından reddedildi.'
          ),
        });
      } else {
        setSaveFeedback({
          type: 'success',
          text: pickLang(
            lang,
            'تم تحديث الحالة: لا يوجد اشتراك خارجي فعّال مسجّل لهذا الحساب في المتجر الرئيسي.',
            'Status checked: no active external store subscription found for this account.',
            'Durum kontrol edildi: Ana mağazada bu hesap için aktif harici abonelik bulunamadı.'
          ),
        });
      }
      window.setTimeout(() => setSaveFeedback(null), 5000);
    } finally {
      setRefreshingSubStatus(false);
    }
  }, [tenantDoc, refreshingSubStatus, lang, user?.uid]);

  const handleLogout = async () => {
    if (hasUnsavedChanges) {
      const confirmed = window.confirm(
        pickLang(
          lang,
          'لديك تعديلات غير محفوظة. هل تريد تسجيل الخروج وتجاهل التعديلات؟',
          'You have unsaved changes. Sign out and discard changes?',
          'Kaydedilmemiş değişiklikleriniz var. Çıkış yapıp değişiklikleri silmek istiyor musunuz?'
        )
      );
      if (!confirmed) return;
    }
    setIsLoggingOut(true);
    setTenantDoc(null);
    setTenantProfile(INITIAL_TENANT_PROFILE);
    setSavedLinkIds([]);
    setRenewalRequests([]);
    setLastSavedSnapshot('');
    loadedTenantIdRef.current = '';
    await logout('/');
  };

  const isMasterManagingOther = Boolean(isMasterAdmin && tenantDoc && tenantDoc.ownerUid !== user?.uid);
  const canEdit = Boolean(tenantDoc && (isMasterManagingOther || isTenantSubscriptionActive(tenantDoc)));
  const hasUnsavedChanges = useMemo(() => {
    if (isLoggingOut || !tenantDoc || !lastSavedSnapshot || loadedTenantIdRef.current !== tenantDoc.id) return false;
    return JSON.stringify(tenantProfile) !== lastSavedSnapshot;
  }, [isLoggingOut, tenantDoc, lastSavedSnapshot, tenantProfile]);

  useUnsavedChangesWarning(
    hasUnsavedChanges && !isLoggingOut,
    pickLang(
      lang,
      'لديك تعديلات غير محفوظة. هل أنت متأكد من مغادرة الصفحة؟',
      'You have unsaved changes. Are you sure you want to leave this page?',
      'Kaydedilmemiş değişiklikleriniz var. Sayfadan çıkmak istediğinizden emin misiniz?'
    )
  );

  return (
    <div className="min-h-screen bg-[#FFF5F7] text-slate-900 flex flex-col justify-between selection:bg-pink-500/20 selection:text-pink-900">
      {/* Top Header */}
      <header className="sticky top-0 z-50 bg-white/95 border-b border-pink-100 backdrop-blur-xl px-4 sm:px-6 py-3 shadow-xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {platformSettings.brandLogoUrl || platformSettings.brandIconUrl ? (
              <img
                src={platformSettings.brandLogoUrl || platformSettings.brandIconUrl}
                alt={platformSettings.siteName || 'Alaa Reklam'}
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-9 w-auto max-w-[130px] object-contain rounded-xl"
              />
            ) : (
              <LinkoBrandMark className="w-9 h-9" />
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-sm sm:text-base text-slate-900">
                  {isAr ? 'لوحة العميل • علاء ريكلام' : 'Client Dashboard • Alaa Reklam'}
                </span>
                {isMasterManagingOther && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-xl bg-slate-900 text-white text-[10px] font-black shadow-xs whitespace-nowrap">
                    <ShieldCheck className="w-3 h-3 shrink-0 text-amber-400" />
                    <span>{isAr ? 'تحكم الماستر' : 'Master Control'}</span>
                  </span>
                )}
                {tenantDoc && (
                  <span className="text-[10px] bg-pink-50 text-pink-700 border border-pink-200 font-bold px-2 py-0.5 rounded-xl uppercase">
                    {tenantDoc.plan}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                {user?.email || (isAr ? 'إدارة صفحتك وروابطك بشكل مستقل ومعزول' : 'Isolated multi-tenant workspace')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {tenantDoc && (
              <a
                href={`/public-view/?slug=${encodeURIComponent(sanitizeSlug(tenantDoc.slug, ''))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-amber-500 hover:opacity-95 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? 'صفحتي العامة' : 'Public Bio'}</span>
              </a>
            )}

            {isMasterManagingOther && (
              <a
                href="/master-admin/"
                className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold transition flex items-center gap-1 border border-amber-200 whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="hidden sm:inline">{isAr ? 'العودة للوحة الماستر' : 'Back to Master'}</span>
              </a>
            )}

            <LangSwitcher lang={lang} setLang={setLang} />

            {user && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 text-xs font-bold transition cursor-pointer shrink-0"
                title={pickLang(lang, 'تسجيل الخروج', 'Sign Out', 'Çıkış Yap')}
                aria-label={pickLang(lang, 'تسجيل الخروج', 'Sign Out', 'Çıkış Yap')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Master Admin Active Control Strip */}
      {isMasterManagingOther && tenantDoc && (
        <div className="bg-slate-900 text-white px-4 sm:px-6 py-2.5 border-b border-slate-800 shadow-sm">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 font-bold">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-[11px] shrink-0">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? 'وضع تحكم الماستر مفعّل' : 'Master Admin Control Active'}</span>
              </span>
              <span>
                {isAr
                  ? `أنت تتحكم الآن في حساب «${tenantDoc.displayName}» (@${tenantDoc.slug}) بصلاحيات كاملة (${user?.email}).`
                  : `You are currently managing "${tenantDoc.displayName}" (@${tenantDoc.slug}) with full Master permissions (${user?.email}).`}
              </span>
            </div>
            <a
              href="/master-admin/"
              className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white font-extrabold text-[11px] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'لوحة الماستر الرئيسية' : 'Master Console'}</span>
            </a>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-grow">
        {!authReady || ssoState === 'verifying' || loadingWorkspace ? (
          <div className="flex items-center justify-center py-24 px-4">
            <div className="flex flex-col items-center gap-3 text-slate-500 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
              <span className="text-xs font-bold">
                {ssoState === 'verifying'
                  ? pickLang(
                      lang,
                      'جاري التحقق من دخولك الموحّد عبر علاء ريكلام...',
                      'Verifying your Alaa Reklam Single Sign-On...',
                      'Alaa Reklam Tek Oturum Açma doğrulanıyor...'
                    )
                  : pickLang(
                      lang,
                      'جاري تحميل مساحة عملك الآمنة...',
                      'Loading your isolated workspace...',
                      'Güvenli çalışma alanınız yükleniyor...'
                    )}
              </span>
              {authTimedOut && (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold transition cursor-pointer"
                  >
                    {pickLang(lang, 'إعادة المحاولة', 'Retry', 'Tekrar Dene')}
                  </button>
                  <a
                    href="/"
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold transition"
                  >
                    {pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}
                  </a>
                </div>
              )}
            </div>
          </div>
        ) : ssoState === 'error' ? (
          <div className="max-w-md mx-auto my-20 p-6 rounded-2xl bg-white border border-rose-200 shadow-sm text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              {ssoError ||
                pickLang(
                  lang,
                  'تعذّر إتمام تسجيل الدخول الموحّد. يمكنك تسجيل الدخول يدوياً الآن.',
                  'Single Sign-On could not be completed. Please sign in manually.',
                  'Tek Oturum Açma tamamlanamadı. Lütfen manuel giriş yapın.'
                )}
            </p>
            <button
              type="button"
              onClick={() => setSsoState('idle')}
              className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold transition cursor-pointer"
            >
              {pickLang(lang, 'تسجيل الدخول يدوياً', 'Sign In Manually', 'Manuel Giriş Yap')}
            </button>
          </div>
        ) : workspaceError ? (
          <div className="max-w-md mx-auto my-20 p-6 rounded-2xl bg-white border border-rose-200 shadow-sm text-center space-y-4">
            <p className="text-sm font-bold text-slate-800">{workspaceError}</p>
            <button
              type="button"
              onClick={() => void loadWorkspace()}
              className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold transition cursor-pointer"
            >
              {pickLang(lang, 'إعادة المحاولة', 'Retry', 'Tekrar Dene')}
            </button>
          </div>
        ) : !user || !isVerified ? (
          <LoginPortal
            lang={lang}
            initialMode="login"
          />
        ) : isMasterAdmin && !masterTargetTenantId ? (
          <div className="max-w-xl mx-auto my-16 p-8 rounded-2xl bg-white border border-slate-200 shadow-sm text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-black text-slate-900">
              {isAr ? 'أنت مسجّل بحساب الماستر (إدارة المنصة)' : 'Master Admin Session'}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isAr
                ? 'حساب الماستر مخصص للإدارة فقط وليس حساب عميل. افتح لوحة الماستر ثم اضغط «إدارة» بجانب أي عميل لتعديل صفحته.'
                : 'Your account is the Master Admin management account. Open the Master Admin panel and click Manage on any client account.'}
            </p>
            <a
              href="/master-admin/"
              className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-2 shadow-sm transition"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>{isAr ? 'الانتقال إلى لوحة الماستر' : 'Open Master Admin'}</span>
            </a>
          </div>
        ) : !tenantDoc ? (
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="flex items-center justify-center py-24">
                  <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
                </div>
              }
            >
              <TenantOnboarding
                user={user}
                lang={lang}
                initialSlug={initialRequestedSlug}
                initialTemplateId={initialRequestedTemplate}
                platformSettings={platformSettings}
                onCreated={(t, p) => {
                  try {
                    window.localStorage.removeItem('linkin_preselected_template');
                  } catch {
                    // ignore
                  }
                  void handleOnboardingCreated(t, p);
                }}
              />
            </Suspense>
          </ErrorBoundary>
        ) : (
          <div className="space-y-2">
            <SubscriptionBanner
              tenantDoc={tenantDoc}
              lang={lang}
              isMasterViewing={isMasterManagingOther}
              isSaving={isSaving}
              isRefreshingStatus={refreshingSubStatus}
              saveFeedback={saveFeedback}
              renewalRequests={renewalRequests}
              onSaveToCloud={() => void handleSaveToCloud()}
              onRefreshRequests={() => void refreshRequests()}
              onCheckSubscriptionStatus={() => void handleCheckSubscriptionStatus()}
            />

            <div className={!canEdit ? 'opacity-90' : ''}>
              <ErrorBoundary>
                <Suspense
                  fallback={
                    <div className="flex items-center justify-center py-24">
                      <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
                    </div>
                  }
                >
                  <Dashboard
                    tenant={tenantProfile}
                    setTenant={setTenantProfile}
                    lang={lang}
                    setLang={setLang}
                    userEmail={user.email || tenantDoc.ownerEmail}
                    tenantPlanRaw={tenantDoc.plan}
                    tenantId={tenantDoc.id}
                    tenantDoc={tenantDoc}
                    renewalRequests={renewalRequests}
                    onRefreshRequests={() => void refreshRequests()}
                    isRefreshingStatus={refreshingSubStatus}
                    onCheckSubscriptionStatus={() => void handleCheckSubscriptionStatus()}
                    platformSettings={platformSettings}
                    canEdit={canEdit}
                    isMasterManaging={isMasterManagingOther}
                    initialTab={initialTab}
                    onLogout={() => void handleLogout()}
                    onRefreshAnalytics={handleRefreshAnalytics}
                    hasUnsavedChanges={hasUnsavedChanges}
                  />
                </Suspense>
              </ErrorBoundary>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-slate-500 text-xs text-center">
        <div className="max-w-7xl mx-auto px-4">
          <p>© 2026 {formatBrandDisplayName(platformSettings.siteName)} — Alaa Reklam</p>
        </div>
      </footer>
    </div>
  );
}
