import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Download,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  Gift,
  Laptop,
  Nfc,
  Plus,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Trash2,
  UploadCloud,
  Wifi,
  X,
} from 'lucide-react';
import { BrandIcon } from './BrandIcons';
import {
  IndustryActivityTemplate,
  isTemplateFreeForPlan,
} from '../data/industryTemplates';
import { THEMES_LIST } from '../data/mockData';
import {
  DEFAULT_PLATFORM_SETTINGS,
  PlatformSettingsDoc,
} from '../firebase/saasService';
import {
  AppLang,
  formatAlaaPrice,
  pickLang,
  sanitizeTryRate,
} from '../utils/i18n';
import {
  buildTenantProfileFromTemplate,
  MAIN_SITE_SPECIALTIES,
  MainSiteSpecialtyKey,
  resolveTemplateSpecialty,
} from '../utils/templatePreview';
import { LayoutStyle } from '../types';
import { generateQrCodeDataUrl } from '../utils/mobileIntegrations';
import { PublicProfile } from './PublicProfile';

type PreviewDeviceMode = 'mobile' | 'tablet' | 'desktop' | 'nfc';

const LAYOUT_STYLE_LABELS: Record<LayoutStyle, { ar: string; en: string }> = {
  classic_list: { ar: 'قائمة كلاسيكية', en: 'Classic List' },
  bento_grid: { ar: 'شبكة بينتو', en: 'Bento Grid' },
  glass_cards: { ar: 'بطاقات زجاجية', en: 'Glass Cards' },
  arch_hero: { ar: 'قوس أنيق', en: 'Arch Hero' },
  masonry_gallery: { ar: 'معرض جريء', en: 'Masonry Gallery' },
  full_cover_hero: { ar: 'غلاف كامل', en: 'Full Cover' },
  serif_editorial: { ar: 'تحريري فاخر', en: 'Editorial Serif' },
  carousel_hero: { ar: 'واجهة عرض', en: 'Carousel Hero' },
  retro_neon: { ar: 'نيون عصري', en: 'Retro Neon' },
  neon_glow: { ar: 'توهج نيون', en: 'Neon Glow' },
  minimal_clean: { ar: 'بسيط ونقي', en: 'Minimal Clean' },
};

interface TemplateDetailsMeta {
  interactionLabel: string;
  suggestedPlanLabel: string;
  features: string[];
}

function resolveTemplateDetailsMeta(
  tpl: IndustryActivityTemplate,
  specialtyKey: MainSiteSpecialtyKey,
  settings: PlatformSettingsDoc,
  lang: AppLang,
  index: number
): TemplateDetailsMeta {
  const isFree = isTemplateFreeForPlan(tpl.id, index, tpl.isFree);
  const plans = settings.plans?.length ? settings.plans : DEFAULT_PLATFORM_SETTINGS.plans;
  const tryRate = sanitizeTryRate(settings.tryExchangeRate);

  const starterPlan = plans.find((p) => p.id === 'starter') || plans[0];
  const proPlan = plans.find((p) => p.id === 'pro') || plans[1] || plans[0];
  const targetPlan = isFree ? starterPlan : proPlan;

  const baseUsd = targetPlan?.priceMonthly ?? 0;
  const sourceIsUsd = (targetPlan?.currency || 'USD').toUpperCase() !== 'TRY';
  const priceUsd = formatAlaaPrice(baseUsd, 'USD', tryRate, sourceIsUsd);
  const priceTry = formatAlaaPrice(baseUsd, 'TRY', tryRate, sourceIsUsd);

  const planName =
    lang === 'ar'
      ? targetPlan?.nameAr || (isFree ? 'الباقة الأساسية' : 'باقة الأعمال')
      : targetPlan?.nameEn || (isFree ? 'Starter' : 'Pro Business');

  const suggestedPlanLabel =
    baseUsd > 0
      ? `${planName} (${priceTry} · ${priceUsd})`
      : pickLang(lang, `${planName} (مجانية للبدء)`, `${planName} (Free to Start)`, `${planName} (Ücretsiz Başlangıç)`);

  let interactionLabel = pickLang(
    lang,
    'كتالوج روابط وطلب واتساب',
    'Smart Links & WhatsApp Inquiry',
    'Akıllı Bağlantılar ve WhatsApp'
  );

  if (specialtyKey === 'medical' || specialtyKey === 'beauty' || specialtyKey === 'consulting') {
    interactionLabel = pickLang(
      lang,
      'حجز مواعيد ونموذج طلب مباشر',
      'Direct Booking & Inquiry Form',
      'Doğrudan Randevu ve Talep Formu'
    );
  } else if (specialtyKey === 'restaurants') {
    interactionLabel = pickLang(
      lang,
      'منيو تفاعلي وطلب سريع',
      'Interactive Menu & Quick Order',
      'İnteraktif Menü ve Hızlı Sipariş'
    );
  } else if (specialtyKey === 'real_estate') {
    interactionLabel = pickLang(
      lang,
      'عرض عقارات وطلب معاينة',
      'Property Showcase & Viewing Request',
      'İlan Vitrini ve Görüşme Talebi'
    );
  } else if (specialtyKey === 'education') {
    interactionLabel = pickLang(
      lang,
      'تعريف الدورات والتسجيل المباشر',
      'Courses Showcase & Enrollment',
      'Eğitim Vitrini ve Kayıt Formu'
    );
  }

  const features = [
    pickLang(
      lang,
      'روابط ذكية مرتبة مع تعرف تلقائي للمنصات',
      'Smart links with automatic platform styling',
      'Otomatik platform tanımalı akıllı bağlantılar'
    ),
    pickLang(
      lang,
      'حفظ جهة الاتصال (vCard) بلمسة واحدة + QR',
      '1-tap vCard contact save + printable QR',
      'Tek dokunuşla vCard kaydetme + QR kod'
    ),
    pickLang(
      lang,
      'تصميم متجاوب مخصص لهوية نشاطك وتخصيص الألوان',
      'Tailored layout & brand-matched color palette',
      'Sektöre özel düzen ve uyumlu renk paleti'
    ),
    pickLang(
      lang,
      'دعم 3 لغات (عربي · تركي · إنجليزي) وتوافق NFC',
      '3-language support (AR · TR · EN) & NFC ready',
      '3 dil desteği (AR · TR · EN) ve NFC uyumlu'
    ),
  ];

  return {
    interactionLabel,
    suggestedPlanLabel,
    features,
  };
}

interface LazyTemplateFrameProps {
  template: IndustryActivityTemplate;
  allTemplates: IndustryActivityTemplate[];
  lang: AppLang;
  onOpenPreview: () => void;
  onEdit?: () => void;
}

const LazyTemplateFrame: React.FC<LazyTemplateFrameProps> = ({
  template,
  allTemplates,
  lang,
  onOpenPreview,
  onEdit,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  const isPublished = template.isPublished !== false;
  const matchedTheme = THEMES_LIST.find((t) => t.id === template.themeId) || THEMES_LIST[0];
  const themeBackground = template.meta?.bgCustom || matchedTheme.background;

  const previewTenant = useMemo(() => {
    const built = buildTenantProfileFromTemplate(template);
    return {
      ...built,
      enableAnimations: false,
      enableWebShare: false,
    };
  }, [template]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '320px' }
    );
    io.observe(el);

    return () => {
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      style={{ background: themeBackground }}
      onClick={onOpenPreview}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenPreview();
        }
      }}
      aria-label={pickLang(
        lang,
        `معاينة قالب ${template.titleAr}`,
        `Preview ${template.titleEn}`,
        `${template.titleEn} önizle`
      )}
      className="group aspect-[9/15] w-full relative overflow-hidden border-b border-slate-200 dark:border-slate-800 select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
    >
      {inView ? (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          className="absolute inset-0 w-full h-full overflow-y-auto overflow-x-hidden pointer-events-none"
        >
          <PublicProfile
            tenant={previewTenant}
            lang={lang}
            showBackButton={false}
            enableCustomerInquiry={false}
            enableNicheWidgets={true}
            platformTemplates={allTemplates}
            compactEmbed={true}
          />
        </div>
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center p-4 text-center text-white text-xs font-black"
          style={{ background: themeBackground }}
        >
          {template.sampleName || template.titleAr}
        </div>
      )}

      {/* Hover Scrim & Preview CTA */}
      <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 flex items-center justify-center z-10 pointer-events-none">
        <span className="px-4 py-2 rounded-xl bg-white/95 text-slate-900 text-xs font-black shadow-lg flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-orange-500" />
          <span>{pickLang(lang, 'معاينة حية', 'Live Preview', 'Canlı Önizleme')}</span>
        </span>
      </div>

      {onEdit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          title={lang === 'ar' ? 'تعديل القالب' : 'Edit Template'}
          aria-label={lang === 'ar' ? 'تعديل القالب' : 'Edit Template'}
          className="absolute top-2.5 start-2.5 z-20 w-8 h-8 rounded-lg bg-white/95 dark:bg-slate-900/95 hover:bg-amber-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-amber-600 shadow-sm flex items-center justify-center cursor-pointer transition"
        >
          <Edit className="w-3.5 h-3.5" />
        </button>
      )}

      {!isPublished && (
        <div className="absolute top-2.5 end-2.5 z-20 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[10px] font-black backdrop-blur-xs">
          {lang === 'ar' ? 'مخفي عن العرض' : 'Hidden'}
        </div>
      )}
    </div>
  );
};

interface TemplatePreviewModalProps {
  template: IndustryActivityTemplate;
  allTemplates: IndustryActivityTemplate[];
  lang: AppLang;
  mode: 'admin' | 'public';
  onClose: () => void;
  onPrimaryAction: (tpl: IndustryActivityTemplate) => void;
}

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  template,
  allTemplates,
  lang,
  mode,
  onClose,
  onPrimaryAction,
}) => {
  const isAr = lang === 'ar';
  const [device, setDevice] = useState<PreviewDeviceMode>('mobile');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const spec = resolveTemplateSpecialty(template);
  const directUrl = `/site/${encodeURIComponent(template.id)}`;
  const absolutePreviewUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${directUrl}` : `https://linko.alaareklam.com${directUrl}`;
  const matchedTheme = THEMES_LIST.find((t) => t.id === template.themeId) || THEMES_LIST[0];
  const cardBg = template.meta?.bgCustom || matchedTheme.background;
  const cardAccent = template.accentColor || matchedTheme.accentColor || '#f59e0b';
  const cardText = template.meta?.textCustom || matchedTheme.textColor || '#ffffff';

  const previewTenant = useMemo(() => {
    const built = buildTenantProfileFromTemplate(template);
    return {
      ...built,
      enableAnimations: false,
      enableWebShare: false,
    };
  }, [template]);

  useEffect(() => {
    let active = true;
    if (device !== 'nfc') return;
    void generateQrCodeDataUrl(absolutePreviewUrl, '#0f172a', '#ffffff', 320).then((dataUrl) => {
      if (active) setQrDataUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [device, absolutePreviewUrl]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const primaryLabel =
    mode === 'admin'
      ? pickLang(lang, 'استخدام لزبون', 'Use for Client', 'Müşteri İçin Kullan')
      : pickLang(lang, 'اطلب هذه الصفحة', 'Start With This Page', 'Bu Sayfayla Başla');

  const frameClass =
    device === 'mobile'
      ? 'w-full max-w-[395px] rounded-[34px] border-[6px] border-slate-800 shadow-2xl overflow-hidden'
      : device === 'tablet'
        ? 'w-full max-w-[720px] rounded-2xl border-2 border-slate-700 shadow-2xl overflow-hidden'
        : 'w-full max-w-5xl rounded-2xl border border-slate-700 shadow-2xl overflow-hidden';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? template.titleAr : template.titleEn}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Controls */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
              {isAr ? spec.labelAr : spec.labelEn}
            </div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
              {isAr ? template.titleAr : template.titleEn}
            </h3>
          </div>

          {/* Device Viewport Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setDevice('mobile')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                device === 'mobile'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{pickLang(lang, 'جوال', 'Mobile', 'Mobil')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('tablet')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                device === 'tablet'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span>{pickLang(lang, 'تابلت', 'Tablet', 'Tablet')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('desktop')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                device === 'desktop'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Laptop className="w-3.5 h-3.5" />
              <span>{pickLang(lang, 'كمبيوتر', 'Desktop', 'Masaüstü')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDevice('nfc')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                device === 'nfc'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Nfc className="w-3.5 h-3.5" />
              <span>{pickLang(lang, 'NFC & QR', 'NFC & QR', 'NFC & QR')}</span>
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={directUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {pickLang(lang, 'فتح الرابط الكامل', 'Open Full Page', 'Yeni Sekmede Aç')}
              </span>
            </a>

            <button
              type="button"
              onClick={() => {
                onClose();
                onPrimaryAction(template);
              }}
              className="h-9 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{primaryLabel}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? 'إغلاق' : 'Close'}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Live Viewport Container */}
        <div className="flex-1 overflow-y-auto bg-slate-100 dark:bg-slate-950 p-4 sm:p-6 flex justify-center items-start">
          {device === 'nfc' ? (
            <div className="w-full max-w-3xl py-4 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Styled NFC Card Mockup */}
              <div className="md:col-span-7 space-y-3">
                <div
                  className="aspect-[1.68/1] w-full rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden shadow-2xl border"
                  style={{
                    background: cardBg,
                    color: cardText,
                    borderColor: `${cardAccent}55`,
                  }}
                >
                  <div
                    className="pointer-events-none absolute -top-14 -end-14 w-44 h-44 rounded-full blur-2xl opacity-25"
                    style={{ backgroundColor: cardAccent }}
                  />
                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center border bg-black/10 backdrop-blur-xs"
                        style={{ borderColor: `${cardAccent}66`, color: cardAccent }}
                      >
                        <Nfc className="w-4 h-4" />
                      </span>
                      <span
                        className="text-[10px] font-black tracking-widest uppercase"
                        style={{ color: cardAccent }}
                      >
                        NFC SMART CARD
                      </span>
                    </div>
                    <Wifi className="w-5 h-5 rotate-90" style={{ color: cardAccent }} />
                  </div>

                  <div className="relative z-10 space-y-1 text-start">
                    <h4 className="text-xl font-black truncate">
                      {template.sampleName || (isAr ? template.titleAr : template.titleEn)}
                    </h4>
                    <p className="text-xs opacity-80 truncate">
                      {template.sampleTagline || (isAr ? spec.labelAr : spec.labelEn)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between relative z-10 pt-2 border-t border-current/20">
                    <span className="text-[11px] font-mono font-bold opacity-85" dir="ltr">
                      /site/{template.id}
                    </span>
                    <span
                      className="text-[10px] font-black uppercase tracking-wider"
                      style={{ color: cardAccent }}
                    >
                      ALAA REKLAM · LINKIN PRO
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                  {pickLang(
                    lang,
                    'معاينة بطاقة NFC بنفس ألوان وهوية هذا القالب',
                    'NFC card preview matched to this template palette',
                    'Bu şablonun renkleriyle uyumlu NFC kart önizlemesi'
                  )}
                </p>
              </div>

              {/* Scannable QR Code Panel */}
              <div className="md:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col items-center gap-3 shadow-sm text-center">
                <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR ${template.id}`}
                      width={160}
                      height={160}
                      loading="lazy"
                      decoding="async"
                      className="w-40 h-40 object-contain"
                    />
                  ) : (
                    <div className="w-40 h-40 rounded-xl bg-slate-100 animate-pulse" />
                  )}
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-black text-slate-900 dark:text-white">
                    {pickLang(lang, 'امسح الكود لتجربة القالب على هاتفك', 'Scan to Preview on Mobile', 'Mobilde Önizlemek İçin Tara')}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all" dir="ltr">
                    {directUrl}
                  </p>
                </div>
                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`qr_${template.id}.png`}
                    className="w-full h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-black flex items-center justify-center gap-1.5 hover:opacity-90 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{pickLang(lang, 'تحميل رمز QR', 'Download QR Code', 'QR Kodu İndir')}</span>
                  </a>
                )}
              </div>
            </div>
          ) : (
            <div className={`${frameClass} transition-all duration-200 bg-slate-950`}>
              <PublicProfile
                tenant={previewTenant}
                lang={lang}
                showBackButton={false}
                enableCustomerInquiry={false}
                enableNicheWidgets={true}
                platformTemplates={allTemplates}
                compactEmbed={false}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface MasterTemplatesGalleryProps {
  mode?: 'admin' | 'public';
  templates: IndustryActivityTemplate[];
  persistedTemplateIds?: Set<string>;
  platformSettings?: PlatformSettingsDoc;
  lang: AppLang;
  isMutating?: boolean;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onSyncDefaults?: () => void;
  onAddTemplate?: () => void;
  onEditTemplate?: (tpl: IndustryActivityTemplate) => void;
  onUseForClient: (tpl: IndustryActivityTemplate) => void;
  onTogglePublish?: (tpl: IndustryActivityTemplate) => void;
  onDeleteTemplate?: (tpl: IndustryActivityTemplate) => void;
  onMoveTemplate?: (realIdx: number, delta: -1 | 1) => void;
}

export const MasterTemplatesGallery: React.FC<MasterTemplatesGalleryProps> = ({
  mode = 'admin',
  templates,
  persistedTemplateIds = new Set<string>(),
  platformSettings = DEFAULT_PLATFORM_SETTINGS,
  lang,
  isMutating = false,
  searchQuery: controlledSearch,
  onSearchQueryChange,
  onSyncDefaults,
  onAddTemplate,
  onEditTemplate,
  onUseForClient,
  onTogglePublish,
  onDeleteTemplate,
  onMoveTemplate,
}) => {
  const isAr = lang === 'ar';
  const isAdmin = mode === 'admin';

  const [specialtyFilter, setSpecialtyFilter] = useState<'all' | MainSiteSpecialtyKey>('all');
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'pro'>('all');
  const [layoutFilter, setLayoutFilter] = useState<'all' | LayoutStyle>('all');
  const [showHiddenOnly, setShowHiddenOnly] = useState(false);
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalTemplate, setModalTemplate] = useState<IndustryActivityTemplate | null>(null);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const searchQuery = controlledSearch !== undefined ? controlledSearch : internalSearchQuery;
  const setSearchQuery = onSearchQueryChange ?? setInternalSearchQuery;

  const siteBrandName = platformSettings.siteName || 'Linko Pro';
  const customDesignWhatsAppUrl = useMemo(() => {
    const msg = isAr
      ? `مرحباً فريق ${siteBrandName}، أرغب بطلب تصميم صفحة روابط مخصصة لنشاطي التجاري.`
      : `Hello ${siteBrandName} team, I would like to request a custom bio-link page design for my business.`;
    return `https://wa.me/905551112233?text=${encodeURIComponent(msg)}`;
  }, [isAr, siteBrandName]);

  const designReviews = useMemo(
    () => [
      {
        id: 'rev-1',
        authorAr: 'ورشة الإتقان للألمنيوم والديكور',
        authorEn: 'Al-Itqan Aluminum & Decor',
        handle: '@itqan_decor',
        date: '2026-12-18',
        initials: 'إت',
        accent: '#0f766e',
        textAr:
          'أشكر فريق التصميم على حسن التعامل والتعاون السريع، الصفحة طلعت بنفس ألوان وهوية الورشة وأصبحت بطاقتنا الرسمية أمام الزبائن.',
        textEn:
          'Thank you to the design team for the smooth collaboration. The page matched our exact brand colors and became our official digital card.',
      },
      {
        id: 'rev-2',
        authorAr: 'بتلات للزهور والهدايا الفاخرة',
        authorEn: 'Petals Flowers & Gifts',
        handle: '@petals_gifts',
        date: '2026-12-12',
        initials: 'بت',
        accent: '#be185d',
        textAr:
          'يعطيهم ألف عافية على الشغل المرتب وسرعة التجاوب، استلمنا الصفحة جاهزة للنشر مع رمز QR وروابط الواتساب والإنستغرام بنفس اليوم.',
        textEn:
          'Super clean work and fast turnaround! We received our ready-to-publish page with QR code and WhatsApp links the very same day.',
        replyAr: 'سعدنا بخدمتكم ونتمنى لكم كل التوفيق في مبيعاتكم.',
        replyEn: 'Happy to serve you — wishing your boutique continued success!',
      },
      {
        id: 'rev-3',
        authorAr: 'عيادة سمايل لاين لطب الأسنان',
        authorEn: 'SmileLine Dental Studio',
        handle: '@smileline_clinic',
        date: '2026-11-29',
        initials: 'سم',
        accent: '#0284c7',
        textAr:
          'ربطنا الصفحة مباشرة مع بطاقات NFC في الاستقبال، والمرضى يحفظون رقم العيادة والموقع على خرائط Google بلمسة واحدة.',
        textEn:
          'We connected the page directly to our reception NFC cards. Patients now save our clinic contact and Maps location in one tap.',
        replyAr: 'شكراً لثقتكم بنا، دائماً في خدمتكم.',
        replyEn: 'Thank you for trusting our team!',
      },
      {
        id: 'rev-4',
        authorAr: 'مكتب الميزان للاستشارات القانونية',
        authorEn: 'Al-Mizan Legal Counsel',
        handle: '@almizan_law',
        date: '2026-11-15',
        initials: 'مز',
        accent: '#b45309',
        textAr:
          'التصميم الرسمي والخطوط العربية الراقية أعطت المكتب حضوراً احترافياً جداً على الجوال، مع بطاقة ساعات الدوام الواضحة للمراجعين.',
        textEn:
          'The executive editorial styling gave our law firm a polished mobile presence, with clear live office hours for every client.',
      },
    ],
    []
  );

  const publishedTemplates = useMemo(
    () => templates.filter((t) => t.isPublished !== false),
    [templates]
  );
  const hiddenTemplates = useMemo(
    () => templates.filter((t) => t.isPublished === false),
    [templates]
  );

  const baseList = isAdmin && showHiddenOnly ? hiddenTemplates : publishedTemplates;

  const specialtyCounts = useMemo(() => {
    const counts = new Map<MainSiteSpecialtyKey, number>();
    for (const tpl of baseList) {
      const spec = resolveTemplateSpecialty(tpl);
      counts.set(spec.key, (counts.get(spec.key) || 0) + 1);
    }
    return counts;
  }, [baseList]);

  const availableLayouts = useMemo(() => {
    const set = new Set<LayoutStyle>();
    for (const tpl of baseList) {
      if (tpl.layoutStyle) set.add(tpl.layoutStyle);
    }
    return Array.from(set);
  }, [baseList]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return baseList.filter((tpl, idx) => {
      const realIdx = templates.findIndex((x) => x.id === tpl.id);
      const isFree = isTemplateFreeForPlan(tpl.id, realIdx >= 0 ? realIdx : idx, tpl.isFree);
      if (tierFilter === 'free' && !isFree) return false;
      if (tierFilter === 'pro' && isFree) return false;
      if (layoutFilter !== 'all' && tpl.layoutStyle !== layoutFilter) return false;
      const spec = resolveTemplateSpecialty(tpl);
      const matchesCategory = specialtyFilter === 'all' || spec.key === specialtyFilter;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        tpl.id.toLowerCase().includes(q) ||
        tpl.titleAr.toLowerCase().includes(q) ||
        tpl.titleEn.toLowerCase().includes(q) ||
        (tpl.sampleName || '').toLowerCase().includes(q) ||
        spec.labelAr.toLowerCase().includes(q) ||
        spec.labelEn.toLowerCase().includes(q)
      );
    });
  }, [baseList, templates, specialtyFilter, tierFilter, layoutFilter, searchQuery]);

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100">
      {/* Top Control Header, Search & Specialty Filter Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-600 dark:text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {pickLang(
                  lang,
                  'صفحات جاهزة حسب التخصص',
                  'Ready Pages by Specialty',
                  'Sektöre Göre Hazır Sayfalar'
                )}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">
              {isAdmin
                ? pickLang(
                    lang,
                    'اختر أي صفحة جاهزة وابدأ بها موقع زبونك مباشرة',
                    'Pick Any Ready Page & Launch a Client Site Directly',
                    'Bir Hazır Sayfa Seçin ve Müşteri Sitesini Hemen Başlatın'
                  )
                : pickLang(
                    lang,
                    'صفحات جاهزة بتصاميم احترافية — اختر نشاطك وابدأ فوراً',
                    'Ready Pages Built to Convert — Pick Your Niche & Launch',
                    'Profesyonel Hazır Sayfalar — Sektörünüzü Seçip Hemen Başlayın'
                  )}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300 tabular-nums px-1">
              {publishedTemplates.length}{' '}
              {pickLang(lang, 'صفحة جاهزة', 'Ready Pages', 'Hazır Sayfa')}
            </span>

            {isAdmin && onAddTemplate && (
              <button
                type="button"
                onClick={onAddTemplate}
                disabled={isMutating}
                className="h-9 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 whitespace-nowrap transition"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {pickLang(lang, 'إضافة قالب / موقع جديد', 'Add New Template', 'Yeni Şablon Ekle')}
                </span>
              </button>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowHiddenOnly((v) => !v)}
                className={`h-9 px-3.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                  showHiddenOnly
                    ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs'
                    : 'bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 border-amber-300 dark:border-amber-500/30 text-amber-800 dark:text-amber-300'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {pickLang(
                    lang,
                    `المخفية (${hiddenTemplates.length})`,
                    `Hidden (${hiddenTemplates.length})`,
                    `Gizlenenler (${hiddenTemplates.length})`
                  )}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Specialty Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSpecialtyFilter('all')}
            className={`h-9 px-4 rounded-xl text-xs font-extrabold transition cursor-pointer whitespace-nowrap ${
              specialtyFilter === 'all'
                ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {pickLang(
              lang,
              `الكل (${baseList.length})`,
              `All (${baseList.length})`,
              `Tümü (${baseList.length})`
            )}
          </button>

          {MAIN_SITE_SPECIALTIES.map((spec) => {
            const count = specialtyCounts.get(spec.key) || 0;
            const active = specialtyFilter === spec.key;
            return (
              <button
                key={spec.key}
                type="button"
                onClick={() => setSpecialtyFilter(spec.key)}
                className={`h-9 px-3.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span>{isAr ? spec.labelAr : spec.labelEn}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] tabular-nums ${
                      active ? 'text-white/90' : 'text-slate-400'
                    }`}
                  >
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search, Tier & Layout Filters & Admin Sync Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={pickLang(
                  lang,
                  'ابحث باسم الصفحة الجاهزة أو التخصص...',
                  'Search ready page or specialty...',
                  'Hazır sayfa veya sektör ara...'
                )}
                className="w-full h-9 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl ps-9 pe-3 text-xs font-bold focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Free / PRO Segmented Filter */}
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-extrabold">
              {(
                [
                  { id: 'all', ar: 'الكل', en: 'All', tr: 'Tümü' },
                  { id: 'free', ar: 'مجاني', en: 'Free', tr: 'Ücretsiz' },
                  { id: 'pro', ar: 'PRO', en: 'PRO', tr: 'PRO' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTierFilter(opt.id)}
                  className={`h-8 px-3 rounded-lg transition cursor-pointer whitespace-nowrap ${
                    tierFilter === opt.id
                      ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {pickLang(lang, opt.ar, opt.en, opt.tr)}
                </button>
              ))}
            </div>

            {/* Layout Style Selector */}
            {availableLayouts.length > 0 && (
              <select
                value={layoutFilter}
                onChange={(e) => setLayoutFilter(e.target.value as 'all' | LayoutStyle)}
                aria-label={pickLang(lang, 'نمط التصميم', 'Layout Style', 'Tasarım Düzeni')}
                className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="all">{pickLang(lang, 'كل الأنماط', 'All Layouts', 'Tüm Düzenler')}</option>
                {availableLayouts.map((ls) => (
                  <option key={ls} value={ls}>
                    {isAr ? LAYOUT_STYLE_LABELS[ls]?.ar || ls : LAYOUT_STYLE_LABELS[ls]?.en || ls}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              {filteredTemplates.length} {pickLang(lang, 'معروض', 'shown', 'gösteriliyor')}
              {isAdmin && (
                <>
                  {' '}
                  ·{' '}
                  <span className="text-amber-700 dark:text-amber-400">
                    {persistedTemplateIds.size}/{templates.length}{' '}
                    {isAr ? 'محفوظ في Firestore' : 'synced'}
                  </span>
                </>
              )}
            </span>

            {isAdmin && onSyncDefaults && (
              <button
                type="button"
                onClick={onSyncDefaults}
                disabled={isMutating}
                className="h-8 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[11px] font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <UploadCloud className="w-3.5 h-3.5 text-amber-600" />
                <span>{isAr ? 'مزامنة الافتراضي لـ Firestore' : 'Sync Defaults'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4-Column Desktop Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <p className="text-sm font-black text-slate-700 dark:text-slate-200">
            {isAdmin && showHiddenOnly
              ? pickLang(lang, 'لا توجد قوالب مخفية حالياً.', 'No hidden templates.', 'Gizli şablon yok.')
              : pickLang(
                  lang,
                  'لا توجد قوالب مطابقة لهذا التخصص أو البحث.',
                  'No matching templates found.',
                  'Eşleşen şablon bulunamadı.'
                )}
          </p>
          {isAdmin && showHiddenOnly && (
            <button
              type="button"
              onClick={() => setShowHiddenOnly(false)}
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"
            >
              {isAr ? 'العودة للقوالب النشطة' : 'Back to Active Templates'}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 items-start">
          {filteredTemplates.map((tpl, visibleIdx) => {
            const realIdx = templates.findIndex((x) => x.id === tpl.id);
            const inCloud = persistedTemplateIds.has(tpl.id);
            const isPublished = tpl.isPublished !== false;
            const spec = resolveTemplateSpecialty(tpl);
            const isExpanded = expandedId === tpl.id;
            const detailsMeta = resolveTemplateDetailsMeta(
              tpl,
              spec.key,
              platformSettings,
              lang,
              realIdx >= 0 ? realIdx : visibleIdx
            );
            const isFreePlan = isTemplateFreeForPlan(
              tpl.id,
              realIdx >= 0 ? realIdx : visibleIdx,
              tpl.isFree
            );

            return (
              <div
                key={tpl.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col"
              >
                {/* Live Instant Scaled Preview with Hover Trigger */}
                <LazyTemplateFrame
                  template={tpl}
                  allTemplates={templates}
                  lang={lang}
                  onOpenPreview={() => setModalTemplate(tpl)}
                  onEdit={isAdmin && onEditTemplate ? () => onEditTemplate(tpl) : undefined}
                />

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    {/* Top Meta Row: Specialty + Details Toggle */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 truncate min-w-0">
                        {isAr ? spec.labelAr : spec.labelEn}{' '}
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>{' '}
                        <span className="text-slate-500 dark:text-slate-400">
                          {isFreePlan ? pickLang(lang, 'مجاني', 'Free', 'Ücretsiz') : 'PRO'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : tpl.id)}
                        aria-expanded={isExpanded}
                        className="text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-0.5 cursor-pointer py-0.5 px-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition"
                      >
                        <span>
                          {isExpanded
                            ? pickLang(lang, 'إخفاء', 'Hide', 'Gizle')
                            : pickLang(lang, 'التفاصيل', 'Details', 'Detaylar')}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {/* Full-Width Clear Title */}
                    <h4 className="text-[15px] font-black text-slate-900 dark:text-white leading-snug line-clamp-2 min-h-[2.6rem]">
                      {isAr ? tpl.titleAr : tpl.titleEn}
                    </h4>

                    {/* Sample Brand & Supported Languages */}
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                      <span className="truncate min-w-0">
                        {tpl.sampleName || (isAr ? tpl.titleAr : tpl.titleEn)}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-500 shrink-0" dir="ltr">
                        AR · TR · EN
                      </span>
                    </div>

                    {/* Structured Collapsible Details Section (Clean Whitespace + Hairline Divider) */}
                    {isExpanded && (
                      <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs">
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px]">
                          {isAr ? tpl.descriptionAr : tpl.descriptionEn}
                        </p>

                        {/* Real Template & Live Platform Plan Specs */}
                        <div className="space-y-1.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">
                              {pickLang(lang, 'القالب:', 'Template:', 'Şablon:')}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                              {isAr ? tpl.titleAr : tpl.titleEn}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">
                              {pickLang(lang, 'نظام التواصل:', 'Interaction:', 'Etkileşim:')}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                              {detailsMeta.interactionLabel}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-500 dark:text-slate-400">
                              {pickLang(lang, 'الباقة المقترحة:', 'Suggested Plan:', 'Önerilen Paket:')}
                            </span>
                            <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums truncate">
                              {detailsMeta.suggestedPlanLabel}
                            </span>
                          </div>
                        </div>

                        {/* 4 Features With Green Checkmarks */}
                        <ul className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                          {detailsMeta.features.map((feat, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2 text-[11px] text-slate-700 dark:text-slate-200 leading-snug"
                            >
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>

                        {/* Admin Controls Inside Expanded Drawer */}
                        {isAdmin && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-1">
                              {onMoveTemplate && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onMoveTemplate(realIdx, -1)}
                                    disabled={isMutating || realIdx <= 0}
                                    className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                                    title={isAr ? 'تحريك لأعلى' : 'Move Up'}
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onMoveTemplate(realIdx, 1)}
                                    disabled={isMutating || realIdx >= templates.length - 1}
                                    className="p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 disabled:opacity-30 cursor-pointer"
                                    title={isAr ? 'تحريك لأسفل' : 'Move Down'}
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                              {onTogglePublish && (
                                <button
                                  type="button"
                                  onClick={() => onTogglePublish(tpl)}
                                  disabled={isMutating}
                                  className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  {isPublished ? (
                                    <>
                                      <EyeOff className="w-3 h-3 text-amber-600" />
                                      <span>{isAr ? 'إخفاء' : 'Hide'}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3 h-3 text-emerald-600" />
                                      <span>{isAr ? 'نشر' : 'Publish'}</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>

                            {onEditTemplate && (
                              <button
                                type="button"
                                onClick={() => onEditTemplate(tpl)}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 text-[11px] font-black cursor-pointer"
                              >
                                {isAr ? 'تعديل التصميم' : 'Edit Design'}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Card Action Footer — Zero Horizontal Clipping */}
                  <div className="flex items-center gap-1.5 pt-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onUseForClient(tpl)}
                      disabled={isMutating}
                      className="flex-1 min-w-0 h-9 px-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-[11px] font-black flex items-center justify-center gap-1 shadow-sm cursor-pointer disabled:opacity-50 transition"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {isAdmin
                          ? pickLang(lang, 'استخدام لزبون', 'Use for Client', 'Müşteri İçin')
                          : pickLang(lang, 'اطلب هذه الصفحة', 'Use This Page', 'Bu Sayfayı Seç')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalTemplate(tpl)}
                      className="h-9 px-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      <span>{pickLang(lang, 'معاينة', 'Preview', 'Önizle')}</span>
                    </button>

                    {isAdmin && (
                      <>
                        {showHiddenOnly && onTogglePublish ? (
                          <button
                            type="button"
                            onClick={() => onTogglePublish(tpl)}
                            disabled={isMutating}
                            className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-center cursor-pointer transition shrink-0"
                            title={isAr ? 'إعادة نشر القالب' : 'Restore Template'}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        ) : inCloud && onDeleteTemplate ? (
                          <button
                            type="button"
                            onClick={() => onDeleteTemplate(tpl)}
                            disabled={isMutating}
                            className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer transition shrink-0"
                            title={isAr ? 'حذف القالب من Firestore' : 'Delete from Firestore'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : onTogglePublish ? (
                          <button
                            type="button"
                            onClick={() => onTogglePublish(tpl)}
                            disabled={isMutating}
                            className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center cursor-pointer transition shrink-0"
                            title={isAr ? 'إخفاء القالب' : 'Hide Template'}
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Public Custom Page Design Banner + Client Reviews Section */}
      {!isAdmin && (
        <div className="space-y-12 pt-4">
          {/* 1. Custom Page Design CTA Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-[#14171d] dark:bg-slate-900 border border-slate-800 shadow-xl">
            {/* Subtle Ambient Depth */}
            <div className="pointer-events-none absolute -top-24 -end-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -start-20 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center p-6 sm:p-10 lg:p-12">
              {/* Right/Start Column: Copy + Perks + Actions */}
              <div className="lg:col-span-7 space-y-5 text-start">
                <h3 className="text-2xl sm:text-3xl lg:text-[34px] font-black text-white leading-tight tracking-tight">
                  {pickLang(
                    lang,
                    'لم تجد ما يناسبك؟ دعنا نصمم صفحتك خصيصاً لك',
                    "Didn't find your match? Let us design your page for you",
                    'Size uygun olanı bulamadınız mı? Sayfanızı özel tasarlayalım'
                  )}
                </h3>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  {pickLang(
                    lang,
                    `فريق ${siteBrandName} يبني لك صفحة مطابقة لهوية نشاطك: الألوان والخطوط والروابط، ونسلّمها لك جاهزة للنشر.`,
                    `The ${siteBrandName} team builds a custom bio page matched to your brand colors, typography, and links — delivered ready to publish.`,
                    `${siteBrandName} ekibi markanızın renkleri, yazı tipleri ve bağlantılarıyla uyumlu sayfanızı yayına hazır şekilde teslim eder.`
                  )}
                </p>

                {/* Two Clean Checkmarks */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-sm font-bold text-slate-200">
                  <span className="inline-flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{pickLang(lang, 'تصميم مطابق لهويتك', 'Matched to your brand identity', 'Markanıza özel tasarım')}</span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{pickLang(lang, 'صفحة جاهزة للنشر على حسابك', 'Delivered ready to publish', 'Hesabınızda yayına hazır')}</span>
                  </span>
                </div>

                {/* Primary WhatsApp CTA + Starting Price */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <a
                    href={customDesignWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-12 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-black inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/25 transition active:scale-[0.98]"
                  >
                    <BrandIcon platform="whatsapp" className="w-4 h-4 text-white" />
                    <span>{pickLang(lang, 'تواصل معنا عبر واتساب', 'Contact Us on WhatsApp', 'WhatsApp ile İletişime Geç')}</span>
                  </a>

                  <span className="text-xs sm:text-sm font-bold text-slate-300 tabular-nums">
                    {pickLang(lang, 'تبدأ الأسعار من $29', 'Starting from $29', '$29’dan başlayan fiyatlarla')}
                  </span>
                </div>

                {/* Secondary Annual PRO Gift Offer */}
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('pricing');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2.5 cursor-pointer transition"
                  >
                    <Gift className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      {pickLang(
                        lang,
                        'أو احصل عليه مجاناً مع اشتراك PRO لمدة سنة',
                        'Or get it FREE with an annual PRO plan',
                        'Veya yıllık PRO paketiyle ÜCRETSİZ alın'
                      )}
                    </span>
                    {isAr ? (
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    ) : (
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              {/* Left/End Column: Dual Angled Phone Mockups */}
              <div className="lg:col-span-5 flex items-center justify-center pt-4 lg:pt-0">
                <div className="relative w-full max-w-[340px] h-[270px] sm:h-[295px] flex items-center justify-center">
                  {/* Back Phone Card (Coffee / Lifestyle Light Page) */}
                  <div
                    className="absolute start-2 sm:start-4 top-6 w-[162px] sm:w-[178px] rounded-[26px] bg-white text-slate-900 border-[4px] border-slate-700/90 shadow-2xl overflow-hidden rotate-[7deg] transition-transform duration-300 hover:rotate-[4deg]"
                  >
                    <div className="h-14 w-full relative overflow-hidden bg-amber-900">
                      <img
                        src="/assets/templates/specialty-coffee.webp"
                        alt=""
                        width={356}
                        height={112}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover opacity-90"
                      />
                    </div>
                    <div className="px-3 pb-3.5 -mt-6 relative z-10 text-center space-y-2">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-900 text-white border-2 border-white shadow-md flex items-center justify-center text-xs font-black">
                        سُمرة
                      </div>
                      <div>
                        <div className="text-[11px] font-black text-slate-900 truncate">
                          {isAr ? 'محمصة سُمرة المختصة' : 'Sumra Coffee Bar'}
                        </div>
                        <div className="text-[9px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                          {isAr
                            ? 'قهوة مختصة محمّصة يومياً • منيو رقمي وتوصيل سريع'
                            : 'Freshly roasted specialty coffee & quick QR menu'}
                        </div>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        <div className="h-6 rounded-lg bg-amber-900/10 text-amber-900 text-[9px] font-extrabold flex items-center justify-center">
                          {isAr ? 'المنيو الرقمي' : 'Digital Menu'}
                        </div>
                        <div className="h-6 rounded-lg bg-emerald-600/15 text-emerald-700 text-[9px] font-extrabold flex items-center justify-center">
                          {isAr ? 'اطلب عبر واتساب' : 'WhatsApp Order'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Front Phone Card (Law / Executive Dark-Blue Emblem Page) */}
                  <div
                    className="absolute end-2 sm:end-4 top-1 w-[172px] sm:w-[190px] rounded-[28px] bg-[#f8fafc] text-slate-900 border-[4px] border-slate-800 shadow-2xl overflow-hidden -rotate-[6deg] z-10 transition-transform duration-300 hover:-rotate-[3deg]"
                  >
                    <div className="h-16 w-full relative overflow-hidden bg-slate-900">
                      <img
                        src="/assets/templates/law-office.webp"
                        alt=""
                        width={380}
                        height={128}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover opacity-85"
                      />
                    </div>
                    <div className="px-3.5 pb-4 -mt-7 relative z-10 text-center space-y-2">
                      <div className="w-13 h-13 mx-auto rounded-2xl bg-slate-900 text-amber-400 border-2 border-white shadow-lg flex items-center justify-center text-sm font-black">
                        M
                      </div>
                      <div>
                        <div className="text-xs font-black text-slate-900 truncate">
                          {isAr ? 'الميزان وشركاه' : 'Al-Mizan & Partners'}
                        </div>
                        <div className="text-[9px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">
                          {isAr
                            ? 'محامون ومستشارون قانونيون للشركات والعقود التجارية'
                            : 'Corporate legal counsel & commercial contracts'}
                        </div>
                      </div>
                      <div className="space-y-1.5 pt-1">
                        <div className="h-6 rounded-lg bg-slate-900 text-white text-[9px] font-extrabold flex items-center justify-center">
                          {isAr ? 'احجز استشارة الآن' : 'Book Consultation'}
                        </div>
                        <div className="flex items-center justify-center gap-1.5 pt-1">
                          <span className="w-6 h-6 rounded-lg bg-slate-200/80 flex items-center justify-center text-slate-700">
                            <BrandIcon platform="whatsapp" className="w-3 h-3" />
                          </span>
                          <span className="w-6 h-6 rounded-lg bg-slate-200/80 flex items-center justify-center text-slate-700">
                            <BrandIcon platform="instagram" className="w-3 h-3" />
                          </span>
                          <span className="w-6 h-6 rounded-lg bg-slate-200/80 flex items-center justify-center text-slate-700">
                            <BrandIcon platform="linkedin" className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. What Design Clients Say (Reviews Section) */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5 text-start">
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {pickLang(
                    lang,
                    'ماذا يقول عملاء التصميم',
                    'What Custom Design Clients Say',
                    'Özel Tasarım Müşterilerimiz Ne Diyor?'
                  )}
                </h3>
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-0.5 text-amber-400" aria-label="5 out of 5 stars">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="font-black text-slate-900 dark:text-white tabular-nums">5.0</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {designReviews.length}{' '}
                    {pickLang(lang, 'تقييمات', 'reviews', 'değerlendirme')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAllReviews((prev) => !prev)}
                className="h-10 px-5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-extrabold shadow-xs cursor-pointer transition"
              >
                {showAllReviews
                  ? pickLang(lang, 'عرض أقل', 'Show Less', 'Daha Az Göster')
                  : pickLang(lang, 'كل التقييمات', 'All Reviews', 'Tüm Yorumlar')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(showAllReviews ? designReviews : designReviews.slice(0, 2)).map((rev) => (
                <div
                  key={rev.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between gap-5 shadow-xs"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-medium text-start">
                      {isAr ? rev.textAr : rev.textEn}
                    </p>

                    {rev.replyAr && (
                      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5 border-s-2 border-slate-900 dark:border-amber-400 text-start space-y-1">
                        <div className="text-xs font-black text-slate-900 dark:text-white">
                          {pickLang(
                            lang,
                            `رد فريق ${siteBrandName}`,
                            `${siteBrandName} Team Reply`,
                            `${siteBrandName} Ekip Yanıtı`
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {isAr ? rev.replyAr : rev.replyEn}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-full text-white text-xs font-black flex items-center justify-center shrink-0 shadow-xs"
                      style={{ backgroundColor: rev.accent }}
                    >
                      {rev.initials}
                    </div>
                    <div className="min-w-0 text-start">
                      <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {isAr ? rev.authorAr : rev.authorEn}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums truncate" dir="ltr">
                        {rev.handle} · {rev.date}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Responsive Preview Modal (Mobile / Tablet / Desktop / NFC) */}
      {modalTemplate && (
        <TemplatePreviewModal
          template={modalTemplate}
          allTemplates={templates}
          lang={lang}
          mode={mode}
          onClose={() => setModalTemplate(null)}
          onPrimaryAction={onUseForClient}
        />
      )}
    </div>
  );
};
