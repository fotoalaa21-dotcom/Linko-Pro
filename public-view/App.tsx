import React, { useState, useEffect, Suspense, lazy } from 'react';
import { PublicProfile } from '../src/components/PublicProfile';
import {
  fetchNfcCardById,
  fetchPlatformSettings,
  fetchPublicProfileWithContent,
  mapFirestoreToTenantProfile,
  NfcCardDoc,
  readPreloadedPublicProfile,
  resolveSlugFromCustomDomain,
  sanitizeNfcCardId,
  trackPublicLinkClick,
  trackPublicNfcTap,
  trackPublicProfileView,
  trackPublicVCardDownload,
} from '../src/firebase/saasService';
import { TenantProfile } from '../src/types';
import { sanitizeSlug } from '../src/utils/urlSecurity';
import { AppLang, InterfaceLangCode, detectInitialLanguage, persistLanguage } from '../src/utils/i18n';
import { readPersistedPageSettings } from '../src/utils/pageSettingsStorage';
import { applyBrandFavicon } from '../src/utils/mainSiteSync';
import { useDocumentLanguageSync } from '../src/utils/useAppShell';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { LangSwitcher } from '../src/components/LangSwitcher';
import { PauseCircle, SearchX, ArrowRight, RefreshCw, WifiOff, Loader2 } from 'lucide-react';

const LazyCardActivationWithAuth = lazy(async () => {
  const [{ FirebaseAuthProvider }, { CardActivationPortal }] = await Promise.all([
    import('../src/firebase/authContext'),
    import('../src/components/CardActivationPortal'),
  ]);
  return {
    default: (props: React.ComponentProps<typeof CardActivationPortal>) => (
      <FirebaseAuthProvider>
        <CardActivationPortal {...props} />
      </FirebaseAuthProvider>
    ),
  };
});

type LoadState = 'loading' | 'ok' | 'paused' | 'not_found' | 'unactivated_card' | 'error';

export default function PublicViewApp() {
  const [lang, setLangState] = useState<AppLang>(() => detectInitialLanguage());
  const [selectedVisitorCode, setSelectedVisitorCode] = useState<InterfaceLangCode>(lang);
  const setLang = (next: AppLang) => {
    setLangState(next);
    setSelectedVisitorCode(next);
    persistLanguage(next);
  };
  const isAr = lang === 'ar';

  const [slugParam, setSlugParam] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const fromQuery = sanitizeSlug(params.get('slug') || '', '');
    if (fromQuery) return fromQuery;
    const segments = (window.location.pathname || '/').split('/').filter(Boolean);
    if (segments.length === 1) {
      const seg = segments[0].trim();
      const lower = seg.toLowerCase();
      const bare = lower.startsWith('@') ? lower.slice(1) : lower;
      if (bare && !['dashboard', 'master-admin', 'public-view', 'site', 'assets', 'api', 'c'].includes(bare) && !bare.includes('.')) {
        return sanitizeSlug(bare, '');
      }
    }
    return '';
  });
  const [cardParam, setCardParam] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const fromQuery = sanitizeNfcCardId(params.get('card') || '');
    if (fromQuery) return fromQuery;
    const segments = (window.location.pathname || '/').split('/').filter(Boolean);
    if (segments.length === 2 && segments[0].toLowerCase() === 'c') {
      return sanitizeNfcCardId(segments[1]);
    }
    return '';
  });
  const [{ nfcSource, nfcAction }, setNfcContext] = useState<{ nfcSource: boolean; nfcAction: string }>(() => {
    if (typeof window === 'undefined') return { nfcSource: false, nfcAction: '' };
    const params = new URLSearchParams(window.location.search);
    return {
      nfcSource: params.get('src') === 'nfc' || Boolean(params.get('card')),
      nfcAction: (params.get('action') || '').trim().toLowerCase(),
    };
  });

  const [lookupInput, setLookupInput] = useState(slugParam);
  const [initialPreload] = useState(() => (slugParam ? readPreloadedPublicProfile(slugParam) : null));
  const [loadState, setLoadState] = useState<LoadState>(() => {
    if (initialPreload?.state === 'ok') return 'ok';
    if (initialPreload?.state === 'paused') return 'paused';
    if (initialPreload?.state === 'not_found') return 'not_found';
    return 'loading';
  });
  const [tenantProfile, setTenantProfile] = useState<TenantProfile | null>(() => {
    if (initialPreload?.state === 'ok') {
      try {
        return mapFirestoreToTenantProfile(
          initialPreload.profile,
          initialPreload.links,
          null,
          initialPreload.stats,
          initialPreload.services
        );
      } catch {
        return null;
      }
    }
    return null;
  });
  const [unactivatedCard, setUnactivatedCard] = useState<NfcCardDoc | null>(null);
  const [enableServicesGlobal, setEnableServicesGlobal] = useState<boolean>(true);
  const [slugError, setSlugError] = useState<string>('');
  const [errorCode, setErrorCode] = useState<string>('');
  const [retryKey, setRetryKey] = useState<number>(0);

  useDocumentLanguageSync(lang);

  useEffect(() => {
    if (loadState !== 'ok' || !tenantProfile) return;
    const displayName = (tenantProfile.displayName || tenantProfile.slug || 'Linko Pro').trim();
    const description = (tenantProfile.tagline || tenantProfile.bio || `${displayName} — Smart Bio & NFC Contact Card`).trim().slice(0, 220);
    document.title = `${displayName} | Linko Pro`;
    const metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', description);
  }, [loadState, tenantProfile]);

  useEffect(() => {
    let active = true;
    let settled = false;

    // Fast path: use server-preloaded inert JSON on first load (zero client fetch needed).
    if (retryKey === 0 && slugParam && initialPreload) {
      if (initialPreload.state === 'ok') {
        try {
          const mapped = mapFirestoreToTenantProfile(
            initialPreload.profile,
            initialPreload.links,
            null,
            initialPreload.stats,
            initialPreload.services
          );
          setTenantProfile(mapped);
          setLoadState('ok');
          setErrorCode('');
          void trackPublicProfileView(initialPreload.profile.slug);
          return () => {
            active = false;
          };
        } catch {
          // Fall through to live client loader if mapping threw
        }
      } else if (initialPreload.state === 'not_found' || initialPreload.state === 'paused') {
        setTenantProfile(null);
        setLoadState(initialPreload.state);
        return () => {
          active = false;
        };
      }
    }

    const failsafeTimer = setTimeout(() => {
      if (active && !settled) {
        setTenantProfile(null);
        setErrorCode('timeout_12s');
        setLoadState('error');
      }
    }, 12000);

    const load = async () => {
      let targetSlug = slugParam;

      if (!targetSlug && cardParam) {
        setLoadState('loading');
        const card = await fetchNfcCardById(cardParam);
        if (!active) return;
        if (!card) {
          settled = true;
          clearTimeout(failsafeTimer);
          setLoadState('not_found');
          setTenantProfile(null);
          return;
        }
        if (!card.isActivated || !card.linkedSlug) {
          settled = true;
          clearTimeout(failsafeTimer);
          setUnactivatedCard(card);
          setLoadState('unactivated_card');
          return;
        }
        targetSlug = card.linkedSlug;
        setSlugParam(card.linkedSlug);
        setLookupInput(card.linkedSlug);
        setNfcContext((prev) => ({ ...prev, nfcSource: true }));
      }

      if (!targetSlug && typeof window !== 'undefined') {
        const domainSlug = await resolveSlugFromCustomDomain(window.location.hostname);
        if (!active) return;
        if (domainSlug) {
          targetSlug = domainSlug;
          setSlugParam(domainSlug);
          setLookupInput(domainSlug);
        }
      }

      if (!targetSlug || targetSlug.length < 3) {
        settled = true;
        clearTimeout(failsafeTimer);
        setLoadState('not_found');
        setTenantProfile(null);
        return;
      }
      setLoadState('loading');
      setErrorCode('');
      try {
        const res = await fetchPublicProfileWithContent(targetSlug);
        if (!active) return;
        settled = true;
        clearTimeout(failsafeTimer);
        if (res.state === 'ok') {
          setTenantProfile(
            mapFirestoreToTenantProfile(res.profile, res.links, null, res.stats, res.services)
          );
          setLoadState('ok');
          void trackPublicProfileView(res.profile.slug);
          void fetchPlatformSettings()
            .then((settings) => {
              if (!active) return;
              setEnableServicesGlobal(settings.enableServicesGlobal !== false);
              applyBrandFavicon(settings.brandIconUrl || settings.brandLogoUrl);
            })
            .catch(() => {
              // Non-blocking settings load
            });
        } else {
          setTenantProfile(null);
          if (res.state === 'error' && res.debugCode) {
            setErrorCode(res.debugCode);
          }
          setLoadState(res.state);
        }
      } catch (err) {
        if (!active) return;
        settled = true;
        clearTimeout(failsafeTimer);
        setTenantProfile(null);
        setErrorCode(err instanceof Error ? 'map_err' : 'load_err');
        setLoadState('error');
      }
    };
    void load();
    return () => {
      active = false;
      clearTimeout(failsafeTimer);
    };
  }, [slugParam, cardParam, retryKey, initialPreload]);

  const handleSlugSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeSlug(lookupInput, '');
    if (clean.length < 3) {
      setSlugError(
        isAr
          ? 'يرجى إدخال معرّف صفحة صحيح مكوّن من 3 أحرف إنجليزية على الأقل.'
          : 'Please enter a valid slug of at least 3 English characters.'
      );
      return;
    }
    setSlugError('');
    const url = new URL(window.location.href);
    url.searchParams.delete('card');
    url.searchParams.set('slug', clean);
    window.history.replaceState({}, '', url.toString());
    setCardParam('');
    setSlugParam(clean);
  };

  const cachedPageSettings =
    loadState === 'ok' && tenantProfile
      ? readPersistedPageSettings(tenantProfile.slug)
      : {};
  const effectiveShowSwitcher =
    tenantProfile?.showPublicLangSwitcher ?? cachedPageSettings.showPublicLangSwitcher;
  const effectiveAdditionalLangs =
    tenantProfile?.publicAdditionalLangs ?? cachedPageSettings.publicAdditionalLangs;
  const effectiveDefaultLang =
    tenantProfile?.publicDefaultLang ?? cachedPageSettings.publicDefaultLang ?? 'ar';
  const publicAllowedLangs: InterfaceLangCode[] | undefined =
    loadState === 'ok' && tenantProfile
      ? effectiveShowSwitcher &&
        Array.isArray(effectiveAdditionalLangs) &&
        effectiveAdditionalLangs.length > 0
        ? Array.from(
            new Set<InterfaceLangCode>([
              effectiveDefaultLang,
              ...effectiveAdditionalLangs,
            ])
          )
        : []
      : undefined;
  const shouldShowLangSwitcher =
    loadState !== 'ok' || (publicAllowedLangs !== undefined && publicAllowedLangs.length > 1);

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-slate-950 text-white">
      {/* Clean Visitor-Only Language Toggle (Hidden on Single-Language Pages) */}
      {shouldShowLangSwitcher && (
        <div className="fixed top-3 end-3 z-50">
          <LangSwitcher
            lang={lang}
            setLang={setLang}
            variant="dark"
            allowedCodes={publicAllowedLangs && publicAllowedLangs.length > 1 ? publicAllowedLangs : undefined}
            selectedCode={selectedVisitorCode}
            onSelectCode={setSelectedVisitorCode}
          />
        </div>
      )}

      <main className="flex-grow flex flex-col">
        {loadState === 'loading' && (
          <div className="flex-grow flex items-center justify-center p-6">
            <div className="w-full max-w-sm bg-slate-900/90 border border-slate-800 rounded-2xl p-8 text-center space-y-4 animate-pulse">
              <div className="w-20 h-20 rounded-full bg-slate-800 mx-auto" />
              <div className="h-4 bg-slate-800 rounded-full w-2/3 mx-auto" />
              <div className="h-3 bg-slate-800 rounded-full w-1/2 mx-auto" />
              <div className="space-y-2 pt-4">
                <div className="h-12 bg-slate-800 rounded-xl" />
                <div className="h-12 bg-slate-800 rounded-xl" />
              </div>
            </div>
          </div>
        )}

        {loadState === 'unactivated_card' && unactivatedCard && (
          <Suspense
            fallback={
              <div className="flex-grow flex items-center justify-center p-6">
                <Loader2 className="w-8 h-8 animate-spin text-pink-500" />
              </div>
            }
          >
            <LazyCardActivationWithAuth
              card={unactivatedCard}
              lang={lang}
              onActivated={(linkedSlug) => {
                setUnactivatedCard(null);
                setCardParam('');
                setSlugParam(linkedSlug);
                setLookupInput(linkedSlug);
                setNfcContext((prev) => ({ ...prev, nfcSource: true }));
                window.history.replaceState({}, '', `/@${encodeURIComponent(linkedSlug)}`);
              }}
            />
          </Suspense>
        )}

        {loadState === 'ok' && tenantProfile && (
          <ErrorBoundary>
            <PublicProfile
              tenant={tenantProfile}
              lang={lang}
              showBackButton={false}
              enableServicesGlobal={enableServicesGlobal}
              enableCustomerInquiry={true}
              nfcSource={nfcSource}
              nfcAction={nfcAction}
              onLinkClick={(linkId) => void trackPublicLinkClick(tenantProfile.slug, linkId)}
              onVCardDownload={() => void trackPublicVCardDownload(tenantProfile.slug)}
              onNfcTap={() => void trackPublicNfcTap(tenantProfile.slug)}
            />
          </ErrorBoundary>
        )}

        {loadState === 'paused' && (
          <div className="flex-grow flex items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
            <div className="max-w-md w-full bg-white text-slate-900 rounded-2xl p-8 shadow-2xl border border-amber-200 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <PauseCircle className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <span className="inline-block px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-extrabold">
                  @{slugParam}
                </span>
                <h1 className="text-xl font-black text-slate-900">
                  {isAr ? 'هذه الصفحة غير متاحة حالياً' : 'This Page Is Currently Unavailable'}
                </h1>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {isAr
                    ? 'تم إيقاف هذه الصفحة مؤقتاً لحين تجديد اشتراك صاحب الحساب.'
                    : 'This page is temporarily paused pending account renewal by its owner.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {loadState === 'error' && (
          <div className="flex-grow flex items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
            <div className="max-w-md w-full bg-white text-slate-900 rounded-2xl p-8 shadow-2xl border border-slate-200 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center mx-auto">
                <WifiOff className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h1 className="text-xl font-black text-slate-900">
                  {isAr ? 'تعذّر تحميل الصفحة مؤقتاً' : 'Unable to Load Page Right Now'}
                </h1>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {isAr
                    ? 'حدث خلل مؤقت في الاتصال. اضغط إعادة المحاولة لفتح الصفحة.'
                    : 'A temporary connection issue occurred. Please tap retry to load the page.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRetryKey((prev) => prev + 1)}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
              </button>
              {errorCode && (
                <p className="text-[10px] font-mono text-slate-400 select-all" dir="ltr">
                  {errorCode}
                </p>
              )}
            </div>
          </div>
        )}

        {loadState === 'not_found' && (
          <div className="flex-grow flex items-center justify-center p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
            <div className="max-w-md w-full bg-white text-slate-900 rounded-2xl p-8 shadow-2xl border border-slate-200 text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center mx-auto">
                <SearchX className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h1 className="text-xl font-black text-slate-900">
                  {slugParam
                    ? isAr
                      ? `لم يتم العثور على الصفحة @${slugParam}`
                      : `Page @${slugParam} Not Found`
                    : isAr
                      ? 'ابحث عن صفحة عامة عبر المعرّف'
                      : 'Open a Public Bio Page'}
                </h1>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {isAr
                    ? 'يرجى التأكد من صحة الرابط أو إدخال معرّف الصفحة المطلوبة أدناه.'
                    : 'Please verify the link or enter the public page identifier below.'}
                </p>
              </div>

              <form onSubmit={handleSlugSearch} className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={lookupInput}
                    onChange={(e) => {
                      setLookupInput(sanitizeSlug(e.target.value, ''));
                      if (slugError) setSlugError('');
                    }}
                    placeholder={isAr ? 'مثال: yourbrand' : 'e.g. yourbrand'}
                    className="flex-1 py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-bold focus:outline-none focus:border-pink-500"
                  />
                  <button
                    type="submit"
                    className="py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition cursor-pointer flex items-center gap-1"
                  >
                    <span>{isAr ? 'عرض' : 'Open'}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </button>
                </div>
                {slugError && (
                  <p className="text-[11px] font-bold text-rose-600">{slugError}</p>
                )}
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
