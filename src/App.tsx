import { useState, useEffect, useCallback, useRef, Suspense, lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { Navbar, PublicRootView } from './components/Navbar';
import { useFirebaseAuth } from './firebase/authContext';

function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstError) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      try {
        return await factory();
      } catch {
        throw firstError;
      }
    }
  });
}

const LandingPage = lazyWithRetry(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const PublicProfile = lazyWithRetry(() =>
  import('./components/PublicProfile').then((m) => ({ default: m.PublicProfile }))
);
const LoginPortal = lazyWithRetry(() =>
  import('./components/LoginPortal').then((m) => ({ default: m.LoginPortal }))
);
const CardActivationPortal = lazyWithRetry(() =>
  import('./components/CardActivationPortal').then((m) => ({ default: m.CardActivationPortal }))
);
import {
  DEFAULT_PLATFORM_SETTINGS,
  fetchNfcCardById,
  fetchPlatformSettings,
  fetchPublicProfileWithContent,
  fetchPublishedPlatformTemplates,
  mapFirestoreToTenantProfile,
  NfcCardDoc,
  PlatformSettingsDoc,
  readPreloadedPublicProfile,
  resolveSlugFromCustomDomain,
  sanitizeNfcCardId,
  trackPublicLinkClick,
  trackPublicNfcTap,
  trackPublicProfileView,
  trackPublicVCardDownload,
} from './firebase/saasService';
import { INDUSTRY_ACTIVITY_TEMPLATES, IndustryActivityTemplate } from './data/industryTemplates';
import { INITIAL_TENANT_PROFILE } from './data/mockData';
import { TenantProfile } from './types';
import { sanitizeSlug } from './utils/urlSecurity';
import { formatBrandDisplayName } from './utils/brandName';
import { buildTenantProfileFromTemplate, sanitizeTemplateSlug } from './utils/templatePreview';
import { AppLang, InterfaceLangCode, detectInitialLanguage, persistLanguage, pickLang } from './utils/i18n';
import { readPersistedPageSettings } from './utils/pageSettingsStorage';
import { applyBrandFavicon, performSsoCodeSignIn } from './utils/mainSiteSync';
import { LangSwitcher } from './components/LangSwitcher';
import { AlertCircle, ArrowRight, Loader2, Nfc, PauseCircle, RefreshCw, SearchX, WifiOff } from 'lucide-react';

const RESERVED_ROOT_SEGMENTS = new Set([
  'dashboard',
  'master-admin',
  'public-view',
  'site',
  'assets',
  'api',
  'favicon.ico',
  'manifest.json',
  'robots.txt',
  'sitemap.xml',
]);

interface ParsedPublicRoute {
  siteSlug: string;
  directSlug: string;
  cardId: string;
  nfcSource: boolean;
  nfcAction: string;
  templateParam: string;
  actionParam: string;
  embedMode: boolean;
  langParam: AppLang | null;
}

function parsePublicRouteFromUrl(): ParsedPublicRoute {
  const empty: ParsedPublicRoute = {
    siteSlug: '',
    directSlug: '',
    cardId: '',
    nfcSource: false,
    nfcAction: '',
    templateParam: '',
    actionParam: '',
    embedMode: false,
    langParam: null,
  };
  if (typeof window === 'undefined') {
    return empty;
  }
  const params = new URLSearchParams(window.location.search);
  const queryCard = sanitizeNfcCardId(params.get('card') || '');
  const nfcSource = params.get('src') === 'nfc';
  const nfcAction = (params.get('action') || '').trim().toLowerCase();
  const templateParam = sanitizeTemplateSlug(params.get('template') || '');
  const actionParam = (params.get('action') || '').trim().toLowerCase();
  const embedMode = params.get('embed') === '1' || params.get('mode') === 'embed';
  const rawLang = (params.get('lang') || '').trim().toLowerCase();
  const langParam: AppLang | null = rawLang === 'ar' || rawLang === 'en' || rawLang === 'tr' ? rawLang : null;

  if (queryCard) {
    return { ...empty, cardId: queryCard, nfcSource: true, nfcAction, templateParam, actionParam, embedMode, langParam };
  }

  const path = window.location.pathname || '/';
  const segments = path.split('/').filter(Boolean);

  if (segments.length === 2 && segments[0].toLowerCase() === 'site') {
    const cleanSiteSlug = sanitizeTemplateSlug(segments[1]);
    if (cleanSiteSlug) {
      return { ...empty, siteSlug: cleanSiteSlug, nfcSource, nfcAction, templateParam, actionParam, embedMode, langParam };
    }
  }

  if (segments.length === 2 && segments[0].toLowerCase() === 'c') {
    const cleanCard = sanitizeNfcCardId(segments[1]);
    if (cleanCard) {
      return { ...empty, cardId: cleanCard, nfcSource: true, nfcAction, templateParam, actionParam, embedMode, langParam };
    }
  }

  if (segments.length === 1) {
    const rawSegment = segments[0].trim();
    if (
      rawSegment.startsWith('@vite') ||
      rawSegment.startsWith('@fs') ||
      rawSegment.startsWith('@id') ||
      rawSegment.startsWith('@react-refresh')
    ) {
      return { ...empty, nfcSource, nfcAction, templateParam, actionParam, embedMode, langParam };
    }
    const stripped = (rawSegment.startsWith('@') ? rawSegment.slice(1) : rawSegment).toLowerCase();
    if (!stripped || stripped.includes('.') || RESERVED_ROOT_SEGMENTS.has(stripped)) {
      return { ...empty, nfcSource, nfcAction, templateParam, actionParam, embedMode, langParam };
    }
    const clean = sanitizeSlug(stripped, '');
    if (clean && clean === stripped && clean.length >= 3) {
      return { ...empty, directSlug: clean, nfcSource, nfcAction, templateParam, actionParam, embedMode, langParam };
    }
  }

  return { ...empty, nfcSource, nfcAction, templateParam, actionParam, embedMode, langParam };
}

export default function App() {
  const { user, authReady, isMasterAdmin, isVerified } = useFirebaseAuth();

  const initialRoute = parsePublicRouteFromUrl();
  const [currentView, setCurrentView] = useState<PublicRootView>(() =>
    !initialRoute.siteSlug &&
    !initialRoute.directSlug &&
    !initialRoute.cardId &&
    initialRoute.actionParam === 'register'
      ? 'login'
      : 'landing'
  );
  const [lang, setLangState] = useState<AppLang>(() => initialRoute.langParam || detectInitialLanguage());
  const setLang = useCallback((next: AppLang) => {
    setLangState(next);
    persistLanguage(next);
  }, []);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsDoc>(DEFAULT_PLATFORM_SETTINGS);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>(() =>
    initialRoute.actionParam === 'register' ? 'register' : 'login'
  );
  const [claimedSlug, setClaimedSlug] = useState<string>('');

  // Custom domain, /site/:slug, /@slug, /slug, OR /c/:cardId resolution
  const [directSlug, setDirectSlug] = useState<string>(initialRoute.siteSlug || initialRoute.directSlug);
  const [cardId, setCardId] = useState<string>(initialRoute.cardId);
  const [nfcCardDoc, setNfcCardDoc] = useState<NfcCardDoc | null>(null);
  const [cardState, setCardState] = useState<'idle' | 'loading' | 'unactivated' | 'not_found'>('idle');
  const [nfcSource, setNfcSource] = useState<boolean>(initialRoute.nfcSource);
  const [nfcAction] = useState<string>(initialRoute.nfcAction);

  const [resolvingRoute, setResolvingRoute] = useState<boolean>(true);
  const [loadingTimedOut, setLoadingTimedOut] = useState<boolean>(false);
  const [directBioState, setDirectBioState] = useState<'idle' | 'loading' | 'ok' | 'paused' | 'not_found' | 'error'>('idle');
  const [directBioErrorCode, setDirectBioErrorCode] = useState<string>('');
  const [directBioProfile, setDirectBioProfile] = useState<TenantProfile | null>(null);
  const [isTemplatePreview, setIsTemplatePreview] = useState<boolean>(false);
  const [platformTemplatesList, setPlatformTemplatesList] = useState<IndustryActivityTemplate[] | undefined>(undefined);

  const [initialSsoPayload] = useState<{ code: string; slug?: string } | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const code = (params.get('sso_code') || '').trim();
    if (!code) return null;
    const slug = sanitizeSlug(params.get('slug') || '', '');
    return { code, ...(slug ? { slug } : {}) };
  });
  const [ssoState, setSsoState] = useState<'idle' | 'verifying' | 'error'>(() =>
    initialSsoPayload ? 'verifying' : 'idle'
  );
  const [ssoError, setSsoError] = useState<string>('');
  const ssoExchangeStartedRef = useRef<boolean>(false);

  useEffect(() => {
    if (initialRoute.templateParam) {
      try {
        window.localStorage.setItem('linkin_preselected_template', initialRoute.templateParam);
      } catch {
        // ignore storage failures
      }
    }
  }, [initialRoute.templateParam]);

  const isAr = lang === 'ar';

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  const [publicTheme, setPublicTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      return window.localStorage.getItem('linkinpro_public_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const handleTogglePublicTheme = useCallback(() => {
    setPublicTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem('linkinpro_public_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const isDark = publicTheme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    document.body.className = isDark
      ? 'bg-slate-950 text-slate-100 antialiased selection:bg-pink-500/30 selection:text-pink-100 min-h-screen flex flex-col justify-between transition-colors duration-200'
      : 'bg-[#FFF5F7] text-slate-900 antialiased selection:bg-pink-500/20 selection:text-pink-900 min-h-screen flex flex-col justify-between transition-colors duration-200';
  }, [publicTheme]);

  const [landingTemplates, setLandingTemplates] = useState<IndustryActivityTemplate[]>(() =>
    INDUSTRY_ACTIVITY_TEMPLATES.filter((t) => t.isPublished !== false)
  );

  useEffect(() => {
    if (initialRoute.directSlug || initialRoute.cardId) return;
    void fetchPlatformSettings().then((settings) => {
      setPlatformSettings(settings);
      applyBrandFavicon(settings.brandIconUrl || settings.brandLogoUrl);
    });
    void fetchPublishedPlatformTemplates().then((templates) => {
      if (templates.length > 0) {
        setLandingTemplates(templates);
      }
    });
  }, [initialRoute.directSlug, initialRoute.cardId]);

  const loadProfileBySlug = useCallback(async (targetSlug: string, allowPreload = false) => {
    setDirectSlug(targetSlug);
    setDirectBioErrorCode('');
    if (allowPreload) {
      const preloaded = readPreloadedPublicProfile(targetSlug);
      if (preloaded?.state === 'ok') {
        try {
          setDirectBioProfile(
            mapFirestoreToTenantProfile(
              preloaded.profile,
              preloaded.links,
              null,
              preloaded.stats,
              preloaded.services
            )
          );
          setDirectBioState('ok');
          void trackPublicProfileView(preloaded.profile.slug);
          return;
        } catch {
          // Fall through to live client loader
        }
      } else if (preloaded?.state === 'not_found' || preloaded?.state === 'paused') {
        setDirectBioProfile(null);
        setDirectBioState(preloaded.state);
        return;
      }
    }
    setDirectBioState('loading');
    try {
      const res = await fetchPublicProfileWithContent(targetSlug);
      if (res.state === 'ok') {
        setDirectBioProfile(
          mapFirestoreToTenantProfile(res.profile, res.links, null, res.stats, res.services)
        );
        setDirectBioState('ok');
        void trackPublicProfileView(res.profile.slug);
      } else {
        setDirectBioProfile(null);
        if (res.state === 'error' && res.debugCode) {
          setDirectBioErrorCode(res.debugCode);
        }
        setDirectBioState(res.state);
      }
    } catch {
      setDirectBioProfile(null);
      setDirectBioErrorCode('map_err');
      setDirectBioState('error');
    }
  }, []);

  // Resolve /site/:slug, /c/:cardId, /@slug, /<slug>, or custom domain hostname cleanly
  useEffect(() => {
    let active = true;
    const resolveRoute = async () => {
      const parsed = parsePublicRouteFromUrl();

      if (parsed.siteSlug) {
        setDirectSlug(parsed.siteSlug);
        setResolvingRoute(false);

        const builtinMatch = INDUSTRY_ACTIVITY_TEMPLATES.find(
          (tpl) => sanitizeTemplateSlug(tpl.id) === parsed.siteSlug
        );
        if (builtinMatch) {
          setPlatformTemplatesList(INDUSTRY_ACTIVITY_TEMPLATES);
          setIsTemplatePreview(true);
          setDirectBioProfile(buildTenantProfileFromTemplate(builtinMatch));
          setDirectBioState('ok');
        } else {
          setDirectBioState('loading');
        }

        const templates = await fetchPublishedPlatformTemplates();
        if (!active) return;
        const matched = templates.find((tpl) => sanitizeTemplateSlug(tpl.id) === parsed.siteSlug);
        if (matched) {
          setPlatformTemplatesList(templates);
          setIsTemplatePreview(true);
          setDirectBioProfile(buildTenantProfileFromTemplate(matched));
          setDirectBioState('ok');
          return;
        }
        if (!builtinMatch) {
          setIsTemplatePreview(false);
          await loadProfileBySlug(parsed.siteSlug);
        }
        return;
      }

      if (parsed.cardId) {
        setCardId(parsed.cardId);
        setCardState('loading');
        setResolvingRoute(false);
        const card = await fetchNfcCardById(parsed.cardId);
        if (!active) return;
        if (!card) {
          setNfcCardDoc(null);
          setCardState('not_found');
          return;
        }
        setNfcCardDoc(card);
        if (!card.isActivated || !card.linkedSlug) {
          setCardState('unactivated');
          return;
        }
        setCardState('idle');
        setNfcSource(true);
        await loadProfileBySlug(card.linkedSlug);
        return;
      }

      let targetSlug = parsed.directSlug;
      if (!targetSlug && typeof window !== 'undefined') {
        const domainSlug = await resolveSlugFromCustomDomain(window.location.hostname);
        if (!active) return;
        if (domainSlug) {
          targetSlug = domainSlug;
        }
      }

      if (!targetSlug) {
        setDirectSlug('');
        setDirectBioState('idle');
        setResolvingRoute(false);
        return;
      }

      setIsTemplatePreview(false);
      setResolvingRoute(false);
      await loadProfileBySlug(targetSlug, true);
    };

    void resolveRoute();
    return () => {
      active = false;
    };
  }, [loadProfileBySlug]);

  // Exchange incoming ?sso_code= from Alaa Reklam Main Site cleanly without flashing LoginPortal
  useEffect(() => {
    if (!initialSsoPayload) return;
    try {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.has('sso_code')) {
        currentUrl.searchParams.delete('sso_code');
        const nextSearch = currentUrl.searchParams.toString();
        window.history.replaceState(
          null,
          '',
          `${currentUrl.pathname}${nextSearch ? `?${nextSearch}` : ''}${currentUrl.hash}`
        );
      }
    } catch {
      // ignore history errors
    }
    if (ssoExchangeStartedRef.current) return;
    ssoExchangeStartedRef.current = true;

    void (async () => {
      try {
        const res = await performSsoCodeSignIn(initialSsoPayload.code, initialSsoPayload.slug);
        if (!res.ok) {
          setSsoError(res.error || '');
          setSsoState('error');
          return;
        }
        setSsoState('idle');
      } catch {
        setSsoError('');
        setSsoState('error');
      }
    })();
  }, [initialSsoPayload]);

  // Strict Role-Based Auto-Redirect on "/" (only when not serving a public custom-domain, /@slug, or /c/:cardId page)
  useEffect(() => {
    if (ssoState !== 'idle') return;
    if (resolvingRoute || directSlug || cardId) return;
    if (!authReady || !user || !isVerified) return;

    if (isMasterAdmin) {
      window.location.replace('/master-admin/');
      return;
    }

    const nextUrl = claimedSlug
      ? `/dashboard/?slug=${encodeURIComponent(claimedSlug)}`
      : '/dashboard/';
    window.location.replace(nextUrl);
  }, [ssoState, resolvingRoute, directSlug, cardId, authReady, user, isVerified, isMasterAdmin, claimedSlug]);

  // Safety fallback timeout so users are never stuck on an infinite loading screen
  const isWaitingForEntry = ssoState === 'verifying' || resolvingRoute || !authReady || Boolean(user && isVerified);
  useEffect(() => {
    if (!isWaitingForEntry || (cardId && cardState !== 'idle') || (directSlug && directBioState !== 'idle')) {
      setLoadingTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setLoadingTimedOut(true);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [isWaitingForEntry, cardId, cardState, directSlug, directBioState]);

  // -1) Dedicated SSO verification / error screen (prevents flashing login page)
  if (ssoState === 'verifying') {
    return (
      <div className="min-h-screen bg-[#FFF5F7] dark:bg-slate-950 flex flex-col items-center justify-center gap-4 px-6 text-center text-slate-700 dark:text-slate-200">
        <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
        <div className="space-y-1">
          <p className="text-sm font-extrabold">
            {pickLang(
              lang,
              'جاري التحقق من دخولك الموحّد عبر علاء ريكلام...',
              'Verifying your Alaa Reklam Single Sign-On...',
              'Alaa Reklam Tek Oturum Açma doğrulanıyor...'
            )}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {pickLang(
              lang,
              'سيتم نقلك إلى لوحة التحكم تلقائياً خلال لحظات.',
              'You will be redirected to your workspace momentarily.',
              'Birazdan kontrol paneline yönlendirileceksiniz.'
            )}
          </p>
        </div>
      </div>
    );
  }

  if (ssoState === 'error') {
    return (
      <div className="min-h-screen bg-[#FFF5F7] dark:bg-slate-950 flex items-center justify-center px-6 text-slate-900 dark:text-slate-100">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 border border-rose-200 dark:border-rose-900/50 shadow-xl text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-black">
              {pickLang(
                lang,
                'تعذّر إتمام تسجيل الدخول الموحّد',
                'Single Sign-On Could Not Be Completed',
                'Tek Oturum Açma Tamamlanamadı'
              )}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {ssoError ||
                pickLang(
                  lang,
                  'قد يكون رابط الدخول منتهي الصلاحية أو استُخدم مسبقاً. يمكنك تسجيل الدخول يدوياً أو العودة لمتجر علاء ريكلام.',
                  'This sign-in link may have expired or already been used. You can sign in manually.',
                  'Bu giriş bağlantısının süresi dolmuş veya daha önce kullanılmış olabilir.'
                )}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setSsoState('idle');
                setAuthInitialMode('login');
                setCurrentView('login');
              }}
              className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold transition cursor-pointer"
            >
              {pickLang(lang, 'تسجيل الدخول يدوياً', 'Sign In Manually', 'Manuel Giriş Yap')}
            </button>
            <button
              type="button"
              onClick={() => {
                setSsoState('idle');
                setCurrentView('landing');
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold transition cursor-pointer"
            >
              {pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 0) Tap-to-Activate / Card Not Found flow for /c/:cardId
  if (cardId && cardState !== 'idle') {
    return (
      <div className="min-h-screen relative flex flex-col justify-between bg-[#FFF5F7] text-slate-900">
        <div className="fixed top-3 start-3 z-50">
          <LangSwitcher lang={lang} setLang={setLang} variant="dark" />
        </div>

        {cardState === 'loading' && (
          <div className="flex-grow flex items-center justify-center p-6">
            <div className="text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-pink-600 mx-auto" />
              <p className="text-xs font-bold text-slate-600">
                {isAr ? 'جاري فحص بطاقة NFC...' : 'Checking NFC card...'}
              </p>
            </div>
          </div>
        )}

        {cardState === 'unactivated' && nfcCardDoc && (
          <Suspense fallback={<div className="flex-grow flex items-center justify-center p-6"><Loader2 className="w-8 h-8 animate-spin text-pink-600" /></div>}>
            <CardActivationPortal
              card={nfcCardDoc}
              lang={lang}
              onActivated={(linkedSlug) => {
                setCardState('idle');
                setCardId('');
                setNfcSource(true);
                window.history.replaceState({}, '', `/@${encodeURIComponent(linkedSlug)}`);
                void loadProfileBySlug(linkedSlug);
              }}
            />
          </Suspense>
        )}

        {cardState === 'not_found' && (
          <div className="flex-grow flex items-center justify-center p-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
            <div className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-8 shadow-2xl border border-slate-200 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <Nfc className="w-8 h-8" />
              </div>
              <h1 className="text-xl font-black text-slate-900">
                {isAr ? `البطاقة (${cardId}) غير مسجلة` : `NFC Card (${cardId}) Not Registered`}
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isAr
                  ? 'لم يتم العثور على هذا الكرت في سجل البطاقات المعتمدة. يرجى التأكد من الرابط أو مراجعة مزود البطاقة.'
                  : 'This NFC card identifier was not found in our registry. Please check the link or contact the card issuer.'}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 1) If accessed via /site/:slug, Custom Domain, "/@slug", "/<slug>", or activated "/c/:cardId" -> clean customer-only Bio / Template Page
  if (directSlug) {
    const pageLangSettings =
      !isTemplatePreview && directBioState === 'ok' && directBioProfile
        ? readPersistedPageSettings(directBioProfile.slug)
        : {};
    const directAllowedLangs: InterfaceLangCode[] | undefined =
      !isTemplatePreview && directBioState === 'ok' && directBioProfile
        ? pageLangSettings.showPublicLangSwitcher &&
          Array.isArray(pageLangSettings.publicAdditionalLangs) &&
          pageLangSettings.publicAdditionalLangs.length > 0
          ? Array.from(
              new Set<InterfaceLangCode>([
                pageLangSettings.publicDefaultLang || 'ar',
                ...pageLangSettings.publicAdditionalLangs,
              ])
            )
          : []
        : undefined;
    const showDirectLangSwitcher =
      !initialRoute.embedMode &&
      (directAllowedLangs === undefined || directAllowedLangs.length > 1);

    return (
      <div className="min-h-screen relative flex flex-col justify-between bg-slate-950 text-white">
        {showDirectLangSwitcher && (
          <div className="fixed top-3 end-3 z-50">
            <LangSwitcher
              lang={lang}
              setLang={setLang}
              variant="dark"
              allowedCodes={directAllowedLangs && directAllowedLangs.length > 1 ? directAllowedLangs : undefined}
            />
          </div>
        )}

        <main className="flex-grow flex flex-col">
          {directBioState === 'loading' && (
            <div className="flex-grow flex items-center justify-center p-6">
              <div className="w-full max-w-sm bg-slate-900/90 border border-slate-800 rounded-3xl p-8 text-center space-y-4 animate-pulse">
                <div className="w-20 h-20 rounded-full bg-slate-800 mx-auto" />
                <div className="h-4 bg-slate-800 rounded-full w-2/3 mx-auto" />
                <div className="h-3 bg-slate-800 rounded-full w-1/2 mx-auto" />
              </div>
            </div>
          )}

          {directBioState === 'ok' && directBioProfile && (
            <Suspense fallback={<div className="flex-grow flex items-center justify-center p-6"><Loader2 className="w-8 h-8 animate-spin text-pink-500" /></div>}>
              <PublicProfile
                tenant={directBioProfile}
                lang={lang}
                showBackButton={false}
                enableCustomerInquiry={!isTemplatePreview}
                platformTemplates={platformTemplatesList}
                nfcSource={nfcSource}
                nfcAction={nfcAction}
                compactEmbed={initialRoute.embedMode}
                onLinkClick={
                  isTemplatePreview
                    ? undefined
                    : (linkId) => void trackPublicLinkClick(directBioProfile.slug, linkId)
                }
                onVCardDownload={
                  isTemplatePreview
                    ? undefined
                    : () => void trackPublicVCardDownload(directBioProfile.slug)
                }
                onNfcTap={
                  isTemplatePreview
                    ? undefined
                    : () => void trackPublicNfcTap(directBioProfile.slug)
                }
              />
            </Suspense>
          )}

          {directBioState === 'paused' && (
            <div className="flex-grow flex items-center justify-center p-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
              <div className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-8 shadow-2xl border border-amber-200 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                  <PauseCircle className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">
                    @{directSlug}
                  </span>
                  <h1 className="text-xl font-black text-slate-900">
                    {isAr ? 'هذه الصفحة غير متاحة حالياً' : 'This Page Is Currently Unavailable'}
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isAr
                      ? 'تم إيقاف هذه الصفحة مؤقتاً لحين تجديد اشتراك صاحب الحساب.'
                      : 'This page is temporarily paused pending account renewal by its owner.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {directBioState === 'error' && (
            <div className="flex-grow flex items-center justify-center p-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
              <div className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-8 shadow-2xl border border-slate-200 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center mx-auto">
                  <WifiOff className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h1 className="text-xl font-black text-slate-900">
                    {isAr ? 'تعذّر تحميل الصفحة مؤقتاً' : 'Unable to Load Page Right Now'}
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isAr
                      ? 'حدث خلل مؤقت في الاتصال. اضغط إعادة المحاولة لفتح الصفحة.'
                      : 'A temporary connection issue occurred. Please tap retry to load the page.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadProfileBySlug(directSlug)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
                </button>
                {directBioErrorCode && (
                  <p className="text-[10px] font-mono text-slate-400 select-all" dir="ltr">
                    {directBioErrorCode}
                  </p>
                )}
              </div>
            </div>
          )}

          {directBioState === 'not_found' && (
            <div className="flex-grow flex items-center justify-center p-6 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
              <div className="max-w-md w-full bg-white text-slate-900 rounded-3xl p-8 shadow-2xl border border-slate-200 text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center mx-auto">
                  <SearchX className="w-8 h-8" />
                </div>
                <h1 className="text-xl font-black text-slate-900">
                  {isAr ? `لم يتم العثور على الصفحة @${directSlug}` : `Page @${directSlug} Not Found`}
                </h1>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isAr
                    ? 'يرجى التحقق من صحة الرابط المطلوب.'
                    : 'Please verify the requested page address.'}
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  // 2) Wait cleanly during initial auth/domain check or active role redirect (with 6s fallback timeout)
  if (resolvingRoute || !authReady || (user && isVerified)) {
    const fallbackHref = isMasterAdmin
      ? '/master-admin/'
      : claimedSlug
        ? `/dashboard/?slug=${encodeURIComponent(claimedSlug)}`
        : '/dashboard/';
    return (
      <div className="min-h-screen bg-[#FFF5F7] dark:bg-slate-950 flex flex-col items-center justify-center gap-4 px-6 text-center text-slate-600 dark:text-slate-300">
        <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
        <p className="text-xs font-bold">
          {user && isVerified
            ? isAr
              ? 'جاري توجيهك إلى لوحة التحكم الخاصة بك...'
              : 'Redirecting to your workspace...'
            : isAr
              ? 'جاري التحميل...'
              : 'Loading...'}
        </p>
        {loadingTimedOut && (
          <div className="max-w-sm rounded-2xl border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {isAr
                ? 'استغرق التحميل وقتاً أطول من المعتاد. يمكنك إعادة المحاولة الآن.'
                : 'Loading is taking longer than expected. You can retry now.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-extrabold transition cursor-pointer"
              >
                {isAr ? 'إعادة المحاولة' : 'Retry'}
              </button>
              {user && isVerified && (
                <a
                  href={fallbackHref}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-800 dark:text-slate-100 text-xs font-bold transition"
                >
                  {isAr ? 'الانتقال المباشر' : 'Continue'}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3) Interactive Sample Preview mode (clean visitor preview only, no dashboard)
  if (currentView === 'preview') {
    return (
      <div className="min-h-screen relative bg-slate-950 text-white">
        <div className="fixed top-3 start-3 z-50 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCurrentView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="bg-black/75 hover:bg-black/90 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl backdrop-blur-md shadow-lg border border-white/15 transition flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>{isAr ? 'العودة للمنصة' : 'Back to Platform'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthInitialMode('register');
              setCurrentView('login');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="bg-gradient-to-r from-pink-600 to-amber-500 text-white text-xs font-extrabold px-3.5 py-2 rounded-xl shadow-lg cursor-pointer transition"
          >
            {isAr ? 'أنشئ مثلها مجاناً' : 'Create Yours Free'}
          </button>
        </div>

        <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-pink-500" /></div>}>
          <PublicProfile
            tenant={INITIAL_TENANT_PROFILE}
            lang={lang}
            showBackButton={false}
            enableCustomerInquiry={false}
          />
        </Suspense>
      </div>
    );
  }

  // 4) Strict Public Root "/" — Marketing Landing Page + Sign In / Trial Registration ONLY
  return (
    <div className="min-h-screen flex flex-col justify-between relative bg-[#FFF5F7] dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        lang={lang}
        setLang={setLang}
        siteName={platformSettings.siteName}
        brandLogoUrl={platformSettings.brandLogoUrl}
        brandIconUrl={platformSettings.brandIconUrl}
        theme={publicTheme}
        onToggleTheme={handleTogglePublicTheme}
        onOpenLogin={() => {
          setAuthInitialMode('login');
          setCurrentView('login');
        }}
        onOpenRegister={() => {
          setAuthInitialMode('register');
          setCurrentView('login');
        }}
      />

      <main className="flex-grow">
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center py-28">
              <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
            </div>
          }
        >
          {(currentView === 'landing' || currentView === 'login') && (
            <LandingPage
              tenant={INITIAL_TENANT_PROFILE}
              lang={lang}
              platformSettings={platformSettings}
              templates={landingTemplates}
              onGetStarted={(initialSlug) => {
                if (initialSlug) {
                  setClaimedSlug(sanitizeSlug(initialSlug, ''));
                }
                setAuthInitialMode('register');
                setCurrentView('login');
              }}
              onSelectTemplate={(templateId) => {
                try {
                  window.localStorage.setItem('linkin_preselected_template', templateId);
                } catch {
                  // ignore storage failures
                }
                setAuthInitialMode('register');
                setCurrentView('login');
              }}
              onOpenPublicPreview={() => {
                setCurrentView('preview');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {currentView === 'login' && (
            <LoginPortal
              lang={lang}
              onChangeLang={setLang}
              initialMode={authInitialMode}
              isModal
              onClose={() => setCurrentView('landing')}
              siteName={platformSettings.siteName}
              brandLogoUrl={platformSettings.brandLogoUrl}
              brandIconUrl={platformSettings.brandIconUrl}
              onAuthenticated={() => {
                // Redirect handled deterministically by auth role effect above
              }}
            />
          )}
        </Suspense>
      </main>

      <footer className="border-t border-pink-100 dark:border-slate-800 bg-white dark:bg-slate-950 py-10 text-slate-600 dark:text-slate-400 text-xs transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {platformSettings.brandLogoUrl || platformSettings.brandIconUrl ? (
                <img
                  src={platformSettings.brandLogoUrl || platformSettings.brandIconUrl}
                  alt={formatBrandDisplayName(platformSettings.siteName)}
                  width={120}
                  height={36}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-9 w-auto max-w-[120px] object-contain rounded-xl"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-600 to-orange-500 flex items-center justify-center font-black text-white text-sm shadow-sm">
                  L1
                </div>
              )}
              <div>
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  {formatBrandDisplayName(platformSettings.siteName)}
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {pickLang(
                    lang,
                    'منصة الروابط الذكية وبطاقات الأعمال — علاء ريكلام',
                    'Smart Bio & Digital Cards Platform — Alaa Reklam',
                    'Akıllı Biyografi ve Dijital Kart Platformu — Alaa Reklam'
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setCurrentView('landing');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-pink-700 dark:hover:text-pink-400 transition cursor-pointer"
              >
                {pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}
              </button>
              <a
                href="#pricing"
                onClick={() => setCurrentView('landing')}
                className="hover:text-pink-700 dark:hover:text-pink-400 transition"
              >
                {pickLang(lang, 'الباقات والأسعار', 'Pricing', 'Paketler')}
              </a>
              <button
                type="button"
                onClick={() => {
                  setAuthInitialMode('login');
                  setCurrentView('login');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-pink-700 dark:hover:text-pink-400 transition cursor-pointer"
              >
                {pickLang(lang, 'تسجيل الدخول', 'Sign In', 'Giriş Yap')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthInitialMode('register');
                  setCurrentView('login');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="text-pink-700 dark:text-pink-400 hover:text-pink-800 font-bold hover:underline cursor-pointer"
              >
                {pickLang(lang, 'إنشاء حساب / تجربة', 'Create Account', 'Hesap Oluştur')}
              </button>
            </div>
          </div>

          <div className="pt-6 border-t border-pink-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-600 dark:text-slate-400">
            <div>
              © 2026 {formatBrandDisplayName(platformSettings.siteName)}.{' '}
              {pickLang(lang, 'جميع الحقوق محفوظة', 'All rights reserved.', 'Tüm hakları saklıdır.')}
            </div>
            <div>
              {pickLang(lang, 'علاء ريكلام — Alaa Reklam', 'Alaa Reklam — Smart Digital Platform', 'Alaa Reklam — Akıllı Dijital Platform')}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
