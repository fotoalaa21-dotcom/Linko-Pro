import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { LayoutStyle, TenantProfile } from '../types';
import { THEMES_LIST } from '../data/mockData';
import type { IndustryActivityTemplate } from '../data/industryTemplates';
import { fetchPublishedPlatformTemplates } from '../firebase/saasService';
import { BrandIcon } from './BrandIcons';
import {
  downloadVCard,
  generateQrCodeDataUrl,
  getPublicProfileUrl,
  resolveFontFamilyCss
} from '../utils/mobileIntegrations';
import { sanitizeHref, sanitizeMediaUrl } from '../utils/urlSecurity';
import { AppLang, pickLang } from '../utils/i18n';
import {
  submitPublicContentReport,
  submitPublicInquiry,
  InquiryType,
} from '../firebase/saasService';
import { ErrorBoundary } from './ErrorBoundary';
import {
  Phone,
  Share2,
  CheckCircle2,
  X,
  ArrowUpRight,
  ArrowLeft,
  Nfc,
  Sparkles,
  MessageSquarePlus,
  Star,
  Send,
  Search,
  Download,
  MoreVertical,
  Link2
} from 'lucide-react';
import { readPersistedPageSettings } from '../utils/pageSettingsStorage';

const NicheBlocks = lazy(() =>
  import('./NicheWidgets').then((m) => ({ default: m.NicheBlocks }))
);
const SmartShareSection = lazy(() =>
  import('./SmartShareSection').then((m) => ({ default: m.SmartShareSection }))
);

interface PublicProfileProps {
  tenant: TenantProfile;
  lang: AppLang;
  onBackToDashboard?: () => void;
  showBackButton?: boolean;
  onLinkClick?: (linkId: string) => void;
  enableServicesGlobal?: boolean;
  enableCustomerInquiry?: boolean;
  enableNicheWidgets?: boolean;
  platformTemplates?: IndustryActivityTemplate[];
  nfcSource?: boolean;
  nfcAction?: string;
  compactEmbed?: boolean;
  onVCardDownload?: () => void;
  onNfcTap?: () => void;
}

export const PublicProfile: React.FC<PublicProfileProps> = ({
  tenant,
  lang,
  onBackToDashboard,
  showBackButton = false,
  onLinkClick,
  enableCustomerInquiry = true,
  enableNicheWidgets = true,
  platformTemplates,
  nfcSource = false,
  nfcAction = '',
  compactEmbed = false,
  onVCardDownload,
  onNfcTap
}) => {
  const isAr = lang === 'ar';
  const [showShareModal, setShowShareModal] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [dynamicTemplates, setDynamicTemplates] = useState<IndustryActivityTemplate[] | undefined>(platformTemplates);
  const [nfcNoticeDismissed, setNfcNoticeDismissed] = useState(false);
  const [vcardDownloadedNotice, setVcardDownloadedNotice] = useState(false);
  const [linkSearchQuery, setLinkSearchQuery] = useState('');
  const [desktopQrUrl, setDesktopQrUrl] = useState('');
  const [showPwaGuide, setShowPwaGuide] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportSent, setReportSent] = useState(false);

  // Customer Interactive Inquiry / Order / Review state
  const [showInquiryForm, setShowInquiryForm] = useState(false);
  const [inquiryType, setInquiryType] = useState<InquiryType>('message');
  const [senderName, setSenderName] = useState('');
  const [senderContact, setSenderContact] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquiryRating, setInquiryRating] = useState(5);
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryError, setInquiryError] = useState('');

  const [builtinTemplates, setBuiltinTemplates] = useState<IndustryActivityTemplate[]>([]);

  useEffect(() => {
    let active = true;
    const key = tenant.templateId || tenant.businessActivity;
    if (platformTemplates && platformTemplates.length > 0) {
      setDynamicTemplates(platformTemplates);
      return () => {
        active = false;
      };
    }
    if (!key) return () => { active = false; };
    void import('../data/industryTemplates')
      .then((mod) => {
        if (!active) return;
        setBuiltinTemplates(mod.INDUSTRY_ACTIVITY_TEMPLATES);
        if (!mod.INDUSTRY_ACTIVITY_TEMPLATES.some((t) => t.id === key)) {
          return fetchPublishedPlatformTemplates().then((tpls) => {
            if (active) setDynamicTemplates(tpls);
          });
        }
      })
      .catch(() => {
        // Non-blocking template enrichment
      });
    return () => {
      active = false;
    };
  }, [platformTemplates, tenant.templateId, tenant.businessActivity]);

  const templateKey = tenant.templateId || tenant.businessActivity;
  const matchedTemplate = templateKey
    ? (dynamicTemplates && dynamicTemplates.length > 0
        ? dynamicTemplates.find((t) => t.id === templateKey)
        : undefined) || builtinTemplates.find((t) => t.id === templateKey)
    : undefined;
  const currentTheme = THEMES_LIST.find(t => t.id === tenant.themeId) || THEMES_LIST[0];
  const customTheme = tenant.customTheme || {};
  const layout: LayoutStyle = tenant.layoutStyle || 'classic_list';

  const activeBg =
    customTheme.background ||
    (matchedTemplate?.meta?.bgCustom && tenant.templateId === matchedTemplate.id ? matchedTemplate.meta.bgCustom : '') ||
    currentTheme.background;
  const activeTextColor =
    customTheme.textColor ||
    (matchedTemplate?.meta?.textCustom && tenant.templateId === matchedTemplate.id ? matchedTemplate.meta.textCustom : '') ||
    currentTheme.textColor;
  const activeCardBg =
    customTheme.cardBg ||
    (matchedTemplate?.meta?.cardCustom && tenant.templateId === matchedTemplate.id ? matchedTemplate.meta.cardCustom : '') ||
    currentTheme.cardBg;
  const activeCardBorder = customTheme.cardBorder || currentTheme.cardBorder;
  const activeAccentColor = customTheme.accentColor || matchedTemplate?.accentColor || currentTheme.accentColor || '#e1306c';
  const activeRadius = customTheme.buttonRadius || currentTheme.buttonRadius || 'rounded-2xl';

  const useSerifFont =
    layout === 'serif_editorial' ||
    layout === 'arch_hero' ||
    currentTheme.fontFamily === 'serif' ||
    matchedTemplate?.meta?.fontVariant === 'serif';
  const resolvedFontFamily = tenant.fontFamily
    ? resolveFontFamilyCss(tenant.fontFamily)
    : currentTheme.fontFamily === 'mono' || matchedTemplate?.meta?.fontVariant === 'mono'
      ? resolveFontFamilyCss('mono')
      : useSerifFont
        ? resolveFontFamilyCss('amiri')
        : resolveFontFamilyCss('cairo');

  const safeCoverUrl = sanitizeMediaUrl(tenant.coverUrl, 'image');
  const safeAvatarUrl = sanitizeMediaUrl(tenant.avatarUrl, 'image');
  const [coverFailed, setCoverFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setCoverFailed(false);
  }, [safeCoverUrl]);

  useEffect(() => {
    setAvatarFailed(false);
  }, [safeAvatarUrl]);

  const cleanWhatsappDigits = (tenant.contactInfo.whatsapp || '').replace(/[^0-9]/g, '');
  const showCompanyBranding = tenant.plan === 'free' || !tenant.hideBranding;

  const nfcTrackedRef = useRef(false);
  useEffect(() => {
    if (!nfcSource) return;
    if (!nfcTrackedRef.current) {
      nfcTrackedRef.current = true;
      onNfcTap?.();
    }
    if (nfcAction === 'vcard' && tenant.enableVCard !== false) {
      downloadVCard(tenant, { preferServer: !compactEmbed });
      onVCardDownload?.();
      setVcardDownloadedNotice(true);
    }
  }, [nfcSource, nfcAction, tenant.slug]);
  const persistedPage = compactEmbed ? {} : readPersistedPageSettings(tenant.slug);
  const enablePageSearch = Boolean(tenant.enablePageSearch ?? persistedPage.enablePageSearch);
  const showDesktopQr = !compactEmbed && Boolean(tenant.showDesktopQr ?? persistedPage.showDesktopQr);
  const customFaviconUrl = tenant.faviconUrl || persistedPage.faviconUrl || '';
  const enablePwaInstall = !compactEmbed && Boolean(tenant.enablePwaInstall ?? persistedPage.enablePwaInstall);

  useEffect(() => {
    if (compactEmbed || !customFaviconUrl || typeof document === 'undefined') return;
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = customFaviconUrl;
  }, [compactEmbed, customFaviconUrl]);

  useEffect(() => {
    if (!showDesktopQr) {
      setDesktopQrUrl('');
      return;
    }
    let active = true;
    void generateQrCodeDataUrl(getPublicProfileUrl(tenant.slug), '#0F172A', '#FFFFFF').then((qr) => {
      if (active) setDesktopQrUrl(qr);
    });
    return () => {
      active = false;
    };
  }, [showDesktopQr, tenant.slug]);

  const activeLinks = tenant.links.filter(l => l.isActive);
  const filteredLinks = linkSearchQuery.trim()
    ? activeLinks.filter((l) => {
        const q = linkSearchQuery.trim().toLowerCase();
        return (
          l.title.toLowerCase().includes(q) ||
          l.platformKey.toLowerCase().includes(q) ||
          (l.badge || '').toLowerCase().includes(q)
        );
      })
    : activeLinks;

  // Derive social quick icons from real active links instead of hardcoded generic domains
  const quickSocialLinks = activeLinks
    .filter(l => ['whatsapp', 'instagram', 'tiktok', 'youtube', 'snapchat', 'telegram', 'x', 'linkedin'].includes(l.platformKey))
    .slice(0, 4);

  const handleOpenShareSheet = async () => {
    const fullUrl = getPublicProfileUrl(tenant.slug);
    const qr = await generateQrCodeDataUrl(fullUrl, '#0F172A', '#FFFFFF');
    setQrUrl(qr);
    setShowShareModal(true);
  };

  const handleShareClick = async () => {
    await handleOpenShareSheet();
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryError('');
    if (!senderName.trim() || !inquiryMessage.trim()) {
      setInquiryError(isAr ? 'يرجى كتابة الاسم ونص الرسالة أو الطلب.' : 'Please enter your name and message.');
      return;
    }
    setInquirySubmitting(true);
    try {
      await submitPublicInquiry(tenant.slug, {
        inquiryType,
        senderName: senderName.trim(),
        senderContact: senderContact.trim(),
        message: inquiryMessage.trim(),
        rating: inquiryType === 'review' ? inquiryRating : 0,
      });
      setInquirySent(true);
      setSenderName('');
      setSenderContact('');
      setInquiryMessage('');
      setTimeout(() => {
        setInquirySent(false);
        setShowInquiryForm(false);
      }, 2400);
    } catch {
      setInquiryError(
        isAr
          ? 'تعذر إرسال الرسالة حالياً. يرجى المحاولة مجدداً أو التواصل عبر الروابط أعلاه.'
          : 'Unable to send right now. Please try again or use a direct link above.'
      );
    } finally {
      setInquirySubmitting(false);
    }
  };

  const fullPageSurfaceClass =
    layout === 'glass_cards' ? 'bg-white' :
    layout === 'neon_glow' ? 'bg-slate-950' :
    layout === 'retro_neon' ? 'bg-[#0c071b]' :
    layout === 'minimal_clean' ? 'bg-white' :
    layout === 'serif_editorial' ? 'bg-stone-50' :
    layout === 'arch_hero' ? '' :
    layout === 'full_cover_hero' ? 'bg-slate-950' :
    layout === 'masonry_gallery' ? 'bg-white' :
    layout === 'carousel_hero' ? '' :
    'bg-white';

  const containerSurfaceClass =
    layout === 'glass_cards' ? 'bg-white/80 backdrop-blur-2xl border border-white/50 shadow-pink-500/10' :
    layout === 'neon_glow' ? 'bg-slate-950/90 border border-pink-500/40 shadow-pink-500/20' :
    layout === 'retro_neon' ? 'bg-[#0c071b]/95 border-2 border-purple-500/60 shadow-[0_0_35px_rgba(168,85,247,0.3)]' :
    layout === 'minimal_clean' ? 'bg-white border-2 border-slate-900 shadow-none' :
    layout === 'serif_editorial' ? 'bg-stone-50/95 border border-stone-200 shadow-xl' :
    layout === 'arch_hero' ? 'border border-black/10 shadow-xl' :
    layout === 'full_cover_hero' ? 'bg-slate-950/95 border border-white/15 shadow-2xl' :
    layout === 'masonry_gallery' ? 'bg-white border border-zinc-200 shadow-lg' :
    layout === 'carousel_hero' ? 'backdrop-blur-xl border border-white/20 shadow-2xl' :
    'bg-white border border-pink-100';

  const cardBackgroundFallback =
    layout === 'retro_neon' || layout === 'full_cover_hero' || layout === 'carousel_hero' || layout === 'arch_hero'
      ? activeBg
      : undefined;

  return (
    <div
      className={`${
        compactEmbed
          ? 'min-h-full py-2.5 px-2.5 justify-start'
          : `min-h-screen w-full justify-start ${fullPageSurfaceClass}`
      } w-full flex flex-col relative selection:bg-pink-500/20 overflow-x-clip`}
      style={{
        ...(compactEmbed || cardBackgroundFallback ? { background: compactEmbed ? activeBg : cardBackgroundFallback } : {}),
        color: compactEmbed ? undefined : activeTextColor,
        fontFamily: resolvedFontFamily
      }}
    >

      {/* Floating Animated Ambient Glows (Only inside compact mockup previews) */}
      {compactEmbed && tenant.enableAnimations !== false && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute top-1/4 -end-20 w-72 h-72 rounded-full bg-pink-500/15 blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 -start-20 w-72 h-72 rounded-full bg-amber-500/15 blur-3xl animate-pulse delay-1000" />
        </div>
      )}

      {/* Floating Return to Dashboard Control (Optional — positioned end-4 so it never overlaps PWA Install) */}
      {showBackButton && onBackToDashboard && (
        <div className={`fixed bottom-4 z-50 ${enablePwaInstall ? 'end-4' : 'start-4'}`}>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="bg-slate-900/80 hover:bg-slate-950 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1.5 rounded-full shadow-lg border border-white/20 flex items-center gap-1.5 transition cursor-pointer active:scale-95"
            title={pickLang(lang, 'العودة إلى لوحة التحكم', 'Return to Dashboard', 'Panele Dön')}
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>{pickLang(lang, 'لوحة التحكم', 'Dashboard', 'Panel')}</span>
          </button>
        </div>
      )}

      {/* Main Visitor Surface (Edge-to-Edge Full-Screen on public pages; framed card inside dashboard mockup) */}
      <div
        className={
          compactEmbed
            ? `w-full max-w-md mx-auto rounded-3xl overflow-hidden shadow-2xl relative z-10 transition-all duration-300 ${containerSurfaceClass}`
            : 'w-full min-h-screen relative z-10 flex flex-col transition-all duration-300'
        }
        style={
          compactEmbed
            ? {
                color: activeTextColor,
                ...(cardBackgroundFallback ? { background: cardBackgroundFallback } : {})
              }
            : { color: activeTextColor }
        }
      >
        {/* Smart NFC Arrival Toast Banner */}
        {nfcSource && !nfcNoticeDismissed && (
          <div className="px-4 py-2.5 bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-indigo-500/20 border-b border-current/10 flex items-center justify-between gap-2 text-[11px] font-bold">
            <div className="flex items-center gap-2 min-w-0">
              <Nfc className="w-4 h-4 shrink-0 text-amber-500" />
              <span className="truncate">
                {vcardDownloadedNotice
                  ? pickLang(
                      lang,
                      'تم حفظ بطاقة الاتصال تلقائياً عبر لمسة NFC',
                      'Contact card downloaded via Smart NFC tap',
                      'NFC dokunuşuyla iletişim kartı otomatik indirildi'
                    )
                  : pickLang(
                      lang,
                      'تم الاتصال بنجاح عبر بطاقة NFC الذكية',
                      'Connected seamlessly via Smart NFC Tap',
                      'Akıllı NFC kartı ile başarıyla bağlanıldı'
                    )}
              </span>
            </div>
            {nfcAction === 'whatsapp' && cleanWhatsappDigits && (
              <a
                href={`https://wa.me/${cleanWhatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-full bg-[#25D366] text-white text-[10px] font-black shrink-0"
              >
                {isAr ? 'فتح واتساب' : 'Open Chat'}
              </a>
            )}
            <button
              type="button"
              onClick={() => setNfcNoticeDismissed(true)}
              className="opacity-60 hover:opacity-100 p-1 cursor-pointer shrink-0"
              aria-label={isAr ? 'إخفاء' : 'Dismiss'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ================= UNIFIED 2-PHOTO HERO (Full-Width Cover + Circular Avatar) ================= */}
        <div
          className={`${
            compactEmbed
              ? layout === 'retro_neon' ? 'h-48' : 'h-36 sm:h-44'
              : layout === 'retro_neon' ? 'h-48 sm:h-60 lg:h-64' : 'h-40 sm:h-52 lg:h-60'
          } w-full relative overflow-hidden bg-slate-900`}
          style={!safeCoverUrl || coverFailed ? { background: activeBg } : undefined}
        >
          {safeCoverUrl && !coverFailed && (
            <img
              src={safeCoverUrl}
              alt=""
              width={1200}
              height={320}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className={`w-full h-full object-cover ${layout === 'masonry_gallery' ? 'grayscale contrast-125' : ''}`}
            />
          )}
          <div
            className={`absolute inset-0 ${
              layout === 'retro_neon'
                ? 'bg-gradient-to-b from-purple-900/20 via-purple-950/40 to-[#0c071b]'
                : 'bg-gradient-to-b from-black/10 via-black/20 to-black/60'
            }`}
          />

          {tenant.enableWebShare !== false && (
            <button
              type="button"
              onClick={() => void handleOpenShareSheet()}
              aria-label={isAr ? 'مشاركة الصفحة' : 'Share page'}
              title={isAr ? 'مشاركة الصفحة' : 'Share page'}
              className="absolute top-4 end-4 z-30 w-9 h-9 rounded-full bg-white/90 hover:bg-white backdrop-blur-md text-slate-800 border border-white/40 transition shadow-md flex items-center justify-center cursor-pointer active:scale-95"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Profile Avatar & Titles Section (Wider centered column on public view; edge-to-edge on mobile) */}
        <div className={`${compactEmbed ? 'px-5' : 'w-full max-w-xl mx-auto px-4 sm:px-6'} relative -mt-14 text-center flex-1`}>
          <div className="relative inline-block group">
            {safeAvatarUrl && !avatarFailed ? (
              <img
                src={safeAvatarUrl}
                alt={tenant.displayName}
                width={112}
                height={112}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover mx-auto group-hover:scale-105 transition-transform duration-300 bg-slate-100 ${
                  layout === 'retro_neon'
                    ? 'border-4 border-fuchsia-400 shadow-[0_0_20px_rgba(232,121,249,0.5)]'
                    : layout === 'masonry_gallery'
                      ? 'border-4 border-white grayscale shadow-xl'
                      : 'border-4 border-white shadow-xl'
                }`}
              />
            ) : (
              <div
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full mx-auto flex items-center justify-center text-white text-2xl font-black border-4 border-white shadow-xl"
                style={{ backgroundColor: activeAccentColor }}
              >
                {(tenant.displayName || 'L').trim().charAt(0).toUpperCase()}
              </div>
            )}
            {tenant.isVerified && (
              <span className="absolute bottom-1 end-1 w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-xs shadow-md border-2 border-white">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            )}
          </div>

          {/* Titles & Bio */}
          <div className="mt-3 mb-4 space-y-1.5">
            <h1
              className={`${
                layout === 'masonry_gallery'
                  ? 'text-2xl sm:text-3xl font-black tracking-tight'
                  : layout === 'retro_neon'
                    ? 'text-2xl font-black tracking-wide'
                    : 'text-xl sm:text-2xl font-black tracking-tight leading-tight'
              }`}
            >
              {tenant.displayName}
            </h1>
            {tenant.tagline && (
              <p className="text-xs font-bold" style={{ color: layout === 'masonry_gallery' ? activeTextColor : activeAccentColor }}>
                {tenant.tagline}
              </p>
            )}
            {tenant.bio && (
              <p className="text-xs opacity-75 max-w-sm mx-auto leading-relaxed pt-1">
                {tenant.bio}
              </p>
            )}
          </div>

          {/* Niche-Specific Visual Blocks (Lazy-loaded so core bio paints instantly) */}
          {enableNicheWidgets !== false && matchedTemplate && (
            <ErrorBoundary>
              <Suspense fallback={null}>
                <NicheBlocks
                  tenant={tenant}
                  template={matchedTemplate}
                  lang={lang}
                  cardBg={activeCardBg}
                  cardBorder={activeCardBorder}
                  textColor={activeTextColor}
                  accentColor={activeAccentColor}
                />
              </Suspense>
            </ErrorBoundary>
          )}

          {/* Quick Contact & Action Buttons Matrix */}
          {(cleanWhatsappDigits || tenant.enableVCard !== false) && (
            <div className={`grid ${cleanWhatsappDigits && tenant.enableVCard !== false ? 'grid-cols-2' : 'grid-cols-1'} gap-3 mb-6`}>
              {cleanWhatsappDigits && (
                <a
                  href={sanitizeHref(`https://wa.me/${cleanWhatsappDigits}?text=${encodeURIComponent('مرحباً بكم، تواصلت معكم من خلال صفحة الروابط الذكية')}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 rounded-2xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 flex items-center justify-center gap-2 text-xs font-bold transition shadow-sm hover:scale-[1.02] active:scale-95"
                >
                  <div className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <BrandIcon platform="whatsapp" className="w-4 h-4" />
                  </div>
                  <span className="font-extrabold text-[#128C7E]">{isAr ? 'محادثة واتساب' : 'WhatsApp'}</span>
                </a>
              )}

              {tenant.enableVCard !== false && (
                <button
                  onClick={() => {
                    downloadVCard(tenant, { preferServer: !compactEmbed });
                    onVCardDownload?.();
                  }}
                  className="p-3 rounded-2xl text-white flex items-center justify-center gap-2 text-xs font-bold transition shadow-md hover:opacity-95 hover:scale-[1.02] active:scale-95 cursor-pointer"
                  style={{
                    background:
                      layout === 'retro_neon'
                        ? 'linear-gradient(90deg, #9333ea, #ec4899)'
                        : layout === 'masonry_gallery'
                          ? '#18181b'
                          : activeAccentColor
                  }}
                >
                  <div className="w-7 h-7 rounded-full bg-white/25 text-white flex items-center justify-center shrink-0">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <span>{isAr ? 'حفظ جهة الاتصال' : 'Save Contact'}</span>
                </button>
              )}
            </div>
          )}

          {/* Optional Live Search Bar inside Public Page */}
          {enablePageSearch && activeLinks.length > 0 && (
            <div className="mb-4 relative">
              <Search className="w-4 h-4 opacity-50 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="search"
                value={linkSearchQuery}
                onChange={(e) => setLinkSearchQuery(e.target.value)}
                placeholder={isAr ? 'ابحث في الروابط...' : 'Search links...'}
                className={`w-full py-2.5 ps-10 pe-3 text-start ${activeRadius} text-xs font-bold focus:outline-none`}
                style={{
                  backgroundColor: activeCardBg,
                  border: activeCardBorder,
                  color: activeTextColor,
                }}
              />
            </div>
          )}

          {/* Smart Links Section (Supports all 11 layoutStyle modes) */}
          <div className={`mb-8 text-start ${layout === 'bento_grid' ? 'grid grid-cols-2 gap-2.5' : layout === 'serif_editorial' ? 'divide-y divide-current/15 border-y border-current/15' : 'space-y-3'}`}>
            {activeLinks.length === 0 && !linkSearchQuery.trim() && (
              <div
                className="col-span-2 py-10 px-6 rounded-3xl flex flex-col items-center justify-center text-center gap-3 shadow-xs"
                style={{
                  backgroundColor: activeCardBg,
                  border: activeCardBorder,
                  color: activeTextColor,
                }}
              >
                <div className="w-14 h-14 rounded-full bg-black/5 border border-current/10 flex items-center justify-center opacity-75">
                  <Link2 className="w-6 h-6" />
                </div>
                <p className="text-sm font-extrabold opacity-85">
                  {isAr ? 'لم تتم إضافة أي محتوى بعد' : 'No content added yet'}
                </p>
              </div>
            )}
            {filteredLinks.length === 0 && linkSearchQuery.trim() && (
              <div className="col-span-2 py-6 text-center text-xs font-bold opacity-70">
                {isAr ? 'لا توجد روابط مطابقة للبحث' : 'No links match your search'}
              </div>
            )}
            {filteredLinks.map(link => {
              const isBento = layout === 'bento_grid';
              const isEditorial = layout === 'serif_editorial';
              const isRetroNeon = layout === 'retro_neon';
              const isMasonry = layout === 'masonry_gallery';
              const safeUrl = sanitizeHref(link.deepLink || link.url, true);

              return (
                <a
                  key={link.id}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onLinkClick?.(link.id)}
                  className={`w-full transition flex ${
                    isBento
                      ? `${activeRadius} flex-col items-start justify-between p-3 min-h-[95px] shadow-sm hover:scale-[1.02]`
                      : isEditorial
                        ? 'items-center justify-between py-3.5 px-1 hover:opacity-80'
                        : isMasonry
                          ? 'rounded-none border-2 border-zinc-900 items-center justify-between p-3.5 hover:bg-zinc-900 hover:text-white'
                          : `${activeRadius} items-center justify-between p-3.5 shadow-sm hover:scale-[1.02]`
                  } text-xs font-bold group active:scale-95`}
                  style={
                    isEditorial
                      ? { color: activeTextColor }
                      : {
                          backgroundColor: isMasonry ? '#ffffff' : activeCardBg,
                          border: isMasonry ? undefined : isRetroNeon ? `1px solid ${link.color || activeAccentColor}` : activeCardBorder,
                          color: isMasonry ? '#09090b' : activeTextColor,
                          boxShadow:
                            layout === 'neon_glow'
                              ? `0 0 15px ${link.color}40`
                              : isRetroNeon
                                ? `0 0 18px ${link.color || activeAccentColor}55`
                                : undefined
                        }
                  }
                >
                  <div className={`flex items-center gap-2.5 ${isBento ? 'w-full justify-between' : ''}`}>
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm group-hover:scale-110 transition-transform"
                      style={{ backgroundColor: link.color }}
                    >
                      <BrandIcon platform={link.platformKey} className="w-4 h-4 text-white" />
                    </div>
                    {isBento && (
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition" />
                    )}
                    {!isBento && (
                      <span className="text-start group-hover:opacity-85 transition leading-tight line-clamp-2">
                        {link.title}
                      </span>
                    )}
                  </div>

                  {isBento && (
                    <span className="text-start text-[11px] font-bold line-clamp-2 mt-1.5">
                      {link.title}
                    </span>
                  )}

                  {!isBento && (
                    <div className="flex items-center gap-2">
                      {link.isPinned && (
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full text-white font-black shadow-xs flex items-center gap-1 shrink-0"
                          style={{ backgroundColor: activeAccentColor }}
                        >
                          <span>{isAr ? 'مميز' : 'Top'}</span>
                        </span>
                      )}
                      {link.badge && !link.isPinned && (
                        <span
                          className="text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 border"
                          style={{
                            color: activeAccentColor,
                            backgroundColor: `${activeAccentColor}18`,
                            borderColor: `${activeAccentColor}35`,
                          }}
                        >
                          {link.badge}
                        </span>
                      )}
                      <ArrowUpRight className="w-4 h-4 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                  )}
                </a>
              );
            })}
          </div>

          {/* Customer Direct Interaction Card (Direct Message / Review) */}
          {enableCustomerInquiry && (
            <div className="mb-6 text-start">
              {!showInquiryForm ? (
                <button
                  type="button"
                  onClick={() => setShowInquiryForm(true)}
                  className={`w-full ${activeRadius} p-3.5 shadow-sm transition hover:scale-[1.01] flex items-center justify-between gap-3 cursor-pointer`}
                  style={{
                    backgroundColor: activeCardBg,
                    border: activeCardBorder,
                    color: activeTextColor,
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                      style={{ backgroundColor: activeAccentColor }}
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="text-xs font-black block truncate">
                        {pickLang(lang, 'أرسل طلب أو رسالة أو تقييم', 'Send a Request, Message, or Review', 'Talep, Mesaj veya Yorum Gönder')}
                      </span>
                      <span className="text-[10px] opacity-70 block truncate">
                        {pickLang(lang, 'تصل رسالتك مباشرة لصاحب الحساب', 'Delivered directly to the page owner inbox', 'Doğrudan hesap sahibinin gelen kutusuna ulaşır')}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 opacity-70 shrink-0" />
                </button>
              ) : (
                <form
                  onSubmit={handleInquirySubmit}
                  className={`w-full ${activeRadius} p-4 shadow-md space-y-3`}
                  style={{
                    backgroundColor: activeCardBg,
                    border: activeCardBorder,
                    color: activeTextColor,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black flex items-center gap-1.5">
                      <MessageSquarePlus className="w-4 h-4" style={{ color: activeAccentColor }} />
                      <span>{pickLang(lang, 'تواصل مباشر مع صاحب الصفحة', 'Direct Message & Request', 'Doğrudan Mesaj & Talep')}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowInquiryForm(false);
                        setInquiryError('');
                      }}
                      className="p-1 rounded-full hover:bg-black/10 transition cursor-pointer"
                      aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {inquirySent ? (
                    <div className="py-5 text-center space-y-1.5">
                      <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                      <p className="text-xs font-black">
                        {pickLang(lang, 'تم استلام رسالتك بنجاح!', 'Your message has been sent!', 'Mesajınız başarıyla iletildi!')}
                      </p>
                      <p className="text-[11px] opacity-70">
                        {pickLang(lang, 'شكراً لتواصلك، سيتابع صاحب الحساب طلبك قريباً.', 'Thank you. The page owner will review it shortly.', 'Teşekkürler, sayfa sahibi en kısa sürede dönüş yapacaktır.')}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/5">
                        {([
                          { id: 'message', ar: 'رسالة', en: 'Message', tr: 'Mesaj' },
                          { id: 'order', ar: 'طلب خدمة', en: 'Order', tr: 'Sipariş' },
                          { id: 'review', ar: 'تقييم', en: 'Review', tr: 'Yorum' },
                        ] as const).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setInquiryType(tab.id)}
                            className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                              inquiryType === tab.id ? 'text-white shadow-sm' : 'opacity-70 hover:opacity-100'
                            }`}
                            style={inquiryType === tab.id ? { backgroundColor: activeAccentColor } : undefined}
                          >
                            {pickLang(lang, tab.ar, tab.en, tab.tr)}
                          </button>
                        ))}
                      </div>

                      {inquiryType === 'review' && (
                        <div className="flex items-center justify-between px-1">
                          <span className="text-[11px] font-bold opacity-80">
                            {isAr ? 'التقييم بالنجوم' : 'Star Rating'}
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setInquiryRating(star)}
                                className="p-0.5 cursor-pointer"
                                aria-label={`${star} stars`}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    star <= inquiryRating ? 'fill-amber-400 text-amber-400' : 'opacity-30'
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder={isAr ? 'اسمك الكريم *' : 'Your name *'}
                          className="w-full py-2 px-3 rounded-xl bg-black/5 border border-current/15 text-xs font-bold focus:outline-none"
                        />
                        <input
                          type="text"
                          maxLength={120}
                          value={senderContact}
                          onChange={(e) => setSenderContact(e.target.value)}
                          placeholder={isAr ? 'رقم الجوال أو البريد (اختياري)' : 'Phone or email (optional)'}
                          className="w-full py-2 px-3 rounded-xl bg-black/5 border border-current/15 text-xs font-bold focus:outline-none"
                        />
                      </div>

                      <textarea
                        rows={3}
                        required
                        maxLength={800}
                        value={inquiryMessage}
                        onChange={(e) => setInquiryMessage(e.target.value)}
                        placeholder={
                          inquiryType === 'order'
                            ? isAr
                              ? 'اكتب تفاصيل الطلب أو الاستفسار...'
                              : 'Describe the service or order you need...'
                            : inquiryType === 'review'
                              ? isAr
                                ? 'شاركنا رأيك وتجربتك...'
                                : 'Share your feedback...'
                              : isAr
                                ? 'اكتب رسالتك هنا...'
                                : 'Write your message here...'
                        }
                        className="w-full py-2 px-3 rounded-xl bg-black/5 border border-current/15 text-xs font-bold focus:outline-none resize-none"
                      />

                      {inquiryError && (
                        <p className="text-[11px] font-bold text-rose-500">{inquiryError}</p>
                      )}

                      <button
                        type="submit"
                        disabled={inquirySubmitting}
                        className="w-full py-2.5 px-4 rounded-xl text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
                        style={{ backgroundColor: activeAccentColor }}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {inquirySubmitting
                            ? isAr
                              ? 'جارٍ الإرسال...'
                              : 'Sending...'
                            : isAr
                              ? 'إرسال الآن'
                              : 'Send Now'}
                        </span>
                      </button>
                    </>
                  )}
                </form>
              )}
            </div>
          )}

          {/* Social Icons Quick Row - Dynamically populated from Tenant's own active links */}
          <div className="pt-4 border-t border-slate-100/60 mb-6 flex items-center justify-center gap-3 flex-wrap">
            {quickSocialLinks.map(social => (
              <a
                key={`quick-${social.id}`}
                href={sanitizeHref(social.url, true)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onLinkClick?.(social.id)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white hover:scale-110 transition shadow-sm active:scale-90"
                style={{ backgroundColor: social.color }}
                title={social.title}
              >
                <BrandIcon platform={social.platformKey} className="w-5 h-5" />
              </a>
            ))}

            {tenant.enableWebShare !== false && (
              <button
                onClick={handleShareClick}
                className="w-10 h-10 rounded-full bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center hover:scale-110 hover:bg-purple-600 hover:text-white transition shadow-sm cursor-pointer active:scale-90"
                title={isAr ? 'مشاركة الصفحة' : 'Share Page'}
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Company Branding Footer Card (Shown on free/trial or unless hidden on Pro) */}
          {showCompanyBranding && !compactEmbed && (
            <div className="pt-2 pb-6">
              <a
                href="/"
                className="w-full rounded-2xl p-3 border border-current/15 bg-black/5 hover:bg-black/10 transition flex items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                    style={{ backgroundColor: activeAccentColor }}
                  >
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 text-start">
                    <span className="text-xs font-black block truncate">Alaa Reklam · Linko Pro</span>
                    <span className="text-[10px] opacity-70 block truncate">
                      {pickLang(lang, 'أنشئ صفحتك الذكية أو اطلب بطاقة NFC', 'Create your Smart Bio & NFC Card', 'Akıllı Biyografi ve NFC Kartını Oluştur')}
                    </span>
                  </div>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-[10px] font-black shrink-0 flex items-center gap-1 group-hover:scale-105 transition">
                  <Nfc className="w-3 h-3 text-amber-300" />
                  <span>{pickLang(lang, 'ابدأ مجاناً', 'Free', 'Ücretsiz')}</span>
                </span>
              </a>
            </div>
          )}

          {/* Quiet Report & Privacy Policy Footer Links */}
          {!compactEmbed && (
            <div className="pt-2 pb-4 flex items-center justify-center gap-2 text-[11px] font-bold opacity-60">
              <button
                type="button"
                onClick={() => {
                  setReportSent(false);
                  setReportReason('');
                  setShowReportModal(true);
                }}
                className="hover:opacity-100 underline-offset-4 hover:underline cursor-pointer"
              >
                {isAr ? 'الإبلاغ عن الصفحة' : 'Report Page'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setShowPrivacyModal(true)}
                className="hover:opacity-100 underline-offset-4 hover:underline cursor-pointer"
              >
                {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
              </button>
            </div>
          )}

        </div>

      </div>

      {/* Upgraded Smart Share Bottom-Sheet Modal ("المشاركة الذكية") */}
      {showShareModal && (() => {
        const shareUrl = getPublicProfileUrl(tenant.slug);

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setShowShareModal(false)}
          >
            <div
              className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 pt-4 space-y-4 border border-slate-200 shadow-2xl relative text-center text-slate-900"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto sm:hidden" />

              <button
                type="button"
                onClick={() => setShowShareModal(false)}
                className="absolute top-4 end-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition cursor-pointer"
                aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
              >
                <X className="w-4 h-4" />
              </button>

              {/* Circular Avatar + Title */}
              <div className="space-y-2 pt-1">
                {safeAvatarUrl && !avatarFailed ? (
                  <img
                    src={safeAvatarUrl}
                    alt={tenant.displayName}
                    width={64}
                    height={64}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 rounded-full object-cover mx-auto border-4 border-white shadow-lg"
                  />
                ) : (
                  <div
                    className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-white text-xl font-black shadow-lg"
                    style={{ backgroundColor: activeAccentColor }}
                  >
                    {(tenant.displayName || 'L').slice(0, 1)}
                  </div>
                )}
                <h3 className="font-black text-base text-slate-900">
                  {pickLang(
                    lang,
                    `شارك صفحة ${tenant.displayName}`,
                    `Share ${tenant.displayName}`,
                    `${tenant.displayName} Sayfasını Paylaş`
                  )}
                </h3>
              </div>

              <ErrorBoundary>
                <Suspense fallback={<div className="py-8 text-center text-xs font-bold text-slate-400">{isAr ? 'جارٍ التحميل...' : 'Loading...'}</div>}>
                  <SmartShareSection
                    shareUrl={shareUrl}
                    displayName={tenant.displayName}
                    description={tenant.tagline || tenant.bio}
                    qrUrl={qrUrl}
                    lang={lang}
                  />
                </Suspense>
              </ErrorBoundary>

              {/* Viral Growth Signup CTA Footer */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-extrabold text-slate-700">
                  {isAr
                    ? 'انضم مجاناً وأنشئ صفحتك الخاصة معنا بسهولة'
                    : 'Join free & create your own smart bio page'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="/dashboard/"
                    className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition"
                  >
                    {isAr ? 'سجل معنا الآن' : 'Sign Up Free'}
                  </a>
                  <a
                    href="/"
                    className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold transition"
                  >
                    {isAr ? 'اعرف المزيد' : 'Learn More'}
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Report Page Modal */}
      {showReportModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowReportModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 border border-slate-200 shadow-2xl relative text-slate-900 text-start"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="absolute top-4 end-4 p-1.5 rounded-full bg-slate-100 text-slate-500 cursor-pointer"
              aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-black text-base">
              {pickLang(lang, 'الإبلاغ عن هذه الصفحة', 'Report This Page', 'Bu Sayfayı Bildir')}
            </h3>
            {reportSent ? (
              <div className="py-4 text-center space-y-2 text-emerald-700 font-bold text-xs">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500" />
                <p>
                  {pickLang(
                    lang,
                    'تم استلام البلاغ وحفظه للمراجعة من فريق الإشراف.',
                    'Report received and saved for our moderation team.',
                    'Bildirim alındı ve inceleme ekibimize kaydedildi.'
                  )}
                </p>
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!reportReason || reportSubmitting) return;
                  setReportError('');
                  setReportSubmitting(true);
                  try {
                    const safeReason =
                      reportReason === 'impersonation' || reportReason === 'inappropriate'
                        ? reportReason
                        : 'spam';
                    await submitPublicContentReport({
                      slug: tenant.slug,
                      reason: safeReason,
                      details: `Reported via public bio page (@${tenant.slug})`,
                    });
                    setReportSent(true);
                  } catch {
                    setReportError(
                      pickLang(
                        lang,
                        'تعذّر إرسال البلاغ حالياً. يرجى المحاولة لاحقاً.',
                        'Unable to submit report right now. Please try again later.',
                        'Bildirim şu anda gönderilemedi. Lütfen daha sonra tekrar deneyin.'
                      )
                    );
                  } finally {
                    setReportSubmitting(false);
                  }
                }}
                className="space-y-3"
              >
                <p className="text-xs text-slate-600">
                  {pickLang(
                    lang,
                    'إذا لاحظت محتوى مخالفاً أو احتيالياً في هذه الصفحة، يرجى إخبارنا بالسبب:',
                    'Let us know why this page violates platform guidelines:',
                    'Bu sayfanın neden kurallara aykırı olduğunu belirtin:'
                  )}
                </p>
                <select
                  required
                  value={reportReason}
                  onChange={(e) => {
                    setReportReason(e.target.value);
                    setReportError('');
                  }}
                  className="w-full py-2.5 px-3 pe-8 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold"
                >
                  <option value="">{pickLang(lang, '-- اختر السبب --', '-- Select reason --', '-- Sebep seçin --')}</option>
                  <option value="spam">{pickLang(lang, 'محتوى مزعج أو احتيالي', 'Spam or scam', 'Spam veya dolandırıcılık')}</option>
                  <option value="impersonation">{pickLang(lang, 'انتحال شخصية أو علامة تجارية', 'Impersonation', 'Kimliğe bürünme')}</option>
                  <option value="inappropriate">{pickLang(lang, 'محتوى غير لائق', 'Inappropriate content', 'Uygunsuz içerik')}</option>
                </select>
                {reportError && (
                  <p className="text-[11px] font-bold text-rose-600">{reportError}</p>
                )}
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer transition"
                >
                  {reportSubmitting
                    ? pickLang(lang, 'جاري الإرسال...', 'Sending...', 'Gönderiliyor...')
                    : pickLang(lang, 'إرسال البلاغ', 'Submit Report', 'Bildirimi Gönder')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPrivacyModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-3 border border-slate-200 shadow-2xl relative text-slate-900 text-start"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowPrivacyModal(false)}
              className="absolute top-4 end-4 p-1.5 rounded-full bg-slate-100 text-slate-500 cursor-pointer"
              aria-label={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
            <h3 className="font-black text-base">
              {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isAr
                ? 'تُستخدم بيانات الزيارات والنقرات المجمّعة فقط لتحسين تجربة الصفحة وعرض إحصائيات عامة لصاحبها (مثل عدد الزيارات ومصدر الدخول والدولة بشكل عام) بدون تخزين عنوان IP أو بيانات شخصية للزائر.'
                : 'Aggregated view and click statistics are used solely to provide anonymous analytics to the page owner without storing visitor IP addresses or personal identities.'}
            </p>
            <button
              type="button"
              onClick={() => setShowPrivacyModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
            >
              {isAr ? 'حسناً' : 'Got it'}
            </button>
          </div>
        </div>
      )}

      {/* Optional Install Page as App (PWA) Floating Hint */}
      {enablePwaInstall && (
        <div className="fixed bottom-4 start-4 z-40">
          <button
            type="button"
            onClick={() => setShowPwaGuide((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-slate-900/95 hover:bg-slate-800 text-white text-[11px] font-extrabold shadow-xl border border-white/15 flex items-center gap-1.5 cursor-pointer transition"
          >
            <Download className="w-3.5 h-3.5 text-amber-300" />
            <span>{isAr ? 'تثبيت كتطبيق' : 'Install App'}</span>
          </button>
          {showPwaGuide && (
            <div className="mt-2 p-3 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl max-w-[230px] text-[11px] leading-relaxed text-start">
              <div className="font-black mb-1">{isAr ? 'أضف الصفحة للشاشة الرئيسية' : 'Add to Home Screen'}</div>
              <p className="text-slate-600">
                {isAr
                  ? 'افتح قائمة المشاركة في المتصفح ثم اختر «إضافة إلى الشاشة الرئيسية» لتعمل الصفحة كتطبيق مستقل.'
                  : 'Open your browser menu and tap "Add to Home Screen" to launch this page like an app.'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Optional Desktop QR Code Card (lg+ only) */}
      {showDesktopQr && desktopQrUrl && (
        <div className="hidden lg:flex fixed bottom-5 end-5 z-40 flex-col items-center gap-2 p-3 rounded-2xl bg-white text-slate-900 border border-slate-200 shadow-2xl">
          <img
            src={desktopQrUrl}
            alt="Page QR Code"
            width={96}
            height={96}
            loading="lazy"
            decoding="async"
            className="w-24 h-24 rounded-lg"
          />
          <span className="text-[10px] font-extrabold text-slate-600 text-center">
            {isAr ? 'امسح للفتح على الجوال' : 'Scan to open on mobile'}
          </span>
        </div>
      )}

    </div>
  );
};
