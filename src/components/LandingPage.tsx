import React, { useState, Suspense, lazy } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  Eye,
  Phone,
  CheckCircle2,
  ExternalLink,
  Nfc,
  PlayCircle,
  MessageCircle,
} from 'lucide-react';
import { IndustryActivityTemplate } from '../data/industryTemplates';
import { HERO_SCREEN_PRESETS, ShowcaseScreenPreset } from '../data/templateShowcaseScreens';
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettingsDoc } from '../firebase/saasService';
import { TenantProfile } from '../types';
import {
  ClientWallMarqueeSection,
  CustomerJourneySection,
  InteractiveDemoTourSection,
  KeyFactsSection,
  OrbitLinksSection,
  SmartProductsSection,
} from './LandingMotionSections';

const TemplatePreviewModal = lazy(() =>
  import('./MasterTemplatesGallery').then((m) => ({ default: m.TemplatePreviewModal }))
);
import {
  AppLang,
  detectInitialCurrency,
  DisplayCurrency,
  formatAlaaPrice,
  persistCurrency,
  pickLang,
  sanitizeTryRate,
} from '../utils/i18n';

interface LandingPageProps {
  tenant: TenantProfile;
  lang: AppLang;
  platformSettings?: PlatformSettingsDoc;
  templates?: IndustryActivityTemplate[];
  onGetStarted: (initialSlug?: string) => void;
  onSelectTemplate?: (templateId: string) => void;
  onOpenPublicPreview: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  tenant: _tenant,
  lang,
  platformSettings = DEFAULT_PLATFORM_SETTINGS,
  templates = [],
  onGetStarted,
  onSelectTemplate,
  onOpenPublicPreview,
}) => {
  const isAr = lang === 'ar';
  const [claimSlug, setClaimSlug] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [displayCurrency, setDisplayCurrency] = useState<DisplayCurrency>(() => detectInitialCurrency());
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroPreviewTpl, setHeroPreviewTpl] = useState<IndustryActivityTemplate | null>(null);
  const activePlans = platformSettings.plans?.length ? platformSettings.plans : DEFAULT_PLATFORM_SETTINGS.plans;
  const trialDays = platformSettings.trialDays || 7;
  const tryRate = sanitizeTryRate(platformSettings.tryExchangeRate);

  const openPresetPreview = (preset: ShowcaseScreenPreset) => {
    const matched = templates.find((t) => t.id === preset.templateId) || templates[0] || null;
    if (matched) {
      setHeroPreviewTpl(matched);
    } else {
      onOpenPublicPreview();
    }
  };

  const handleCurrencyChange = (next: DisplayCurrency) => {
    setDisplayCurrency(next);
    persistCurrency(next);
  };

  const scrollToHowItWorks = () => {
    const el = document.getElementById('how-it-works');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const faqs = [
    {
      qAr: 'كيف تختلف منصتنا عن Linktree والبطاقات الورقية العادية؟',
      qEn: 'How does our platform differ from basic Linktree and paper cards?',
      qTr: 'Platformumuz klasik kartvizitler ve Linktree ile nasıl fark yaratır?',
      aAr: 'منصتنا توفر لك صفحة روابط ذكية سريعة وخفيفة جداً، مع التعرف التلقائي على الروابط وجلب الأيقونات والألوان فورياً، وحفظ جهة الاتصال بنقرة واحدة للهاتف (vCard)، ولوحة إحصائيات متقدمة لمتابعة النقرات والزوار بدقة مع دعم بطاقات NFC وQR.',
      aEn: 'Our platform delivers an ultra-fast mobile bio & business page with instant auto platform recognition, 1-click native vCard contact saving, NFC & dynamic QR pairing, and real-time click analytics.',
      aTr: 'Platformumuz; otomatik platform algılama, tek dokunuşla telefon rehberine vCard kaydetme, NFC/QR uyumu ve canlı tıklama analizleri sunan ultra hızlı akıllı biyografi sayfası sağlar.'
    },
    {
      qAr: 'هل يمكن حفظ رقم الهاتف وبيانات التواصل مباشرة في هاتف الزائر؟',
      qEn: 'Can visitors save contact information directly to their smartphone?',
      qTr: 'Ziyaretçiler telefon numaramı doğrudan rehberine kaydedebilir mi?',
      aAr: 'نعم! بمجرد الضغط على زر "حفظ جهة الاتصال"، يتم تحميل بطاقة vCard 3.0 الذكية ليفتح هاتف آيفون أو أندرويد شاشة إضافة جهة الاتصال مباشرة بالاسم الكامل، الصورة، رقم الهاتف، والبريد الإلكتروني دون الحاجة لكتابة رقم يدوي.',
      aEn: 'Yes! Tapping "Save Contact" downloads a vCard 3.0 file that opens the native phone contact screen on iOS and Android instantly.',
      aTr: 'Evet! "Kişiyi Kaydet" düğmesine basıldığında iOS ve Android cihazlarda vCard 3.0 kartı otomatik olarak açılır.'
    },
    {
      qAr: 'هل إذا طبعت كود QR أو طلبت بطاقة NFC أستطيع تغيير البيانات لاحقاً؟',
      qEn: 'If I print a QR code or order an NFC card, can I update my page later?',
      qTr: 'QR kod bastırdıktan veya NFC kart aldıktan sonra bilgilerimi güncelleyebilir miyim?',
      aAr: 'بالتأكيد! الكود المطبوع وبطاقة NFC مرتبطان برابط صفحتك الدائم، ويمكنك تعديل الأسعار أو المنيو أو الأرقام أو الروابط في أي لحظة من لوحة التحكم دون إعادة الطباعة.',
      aEn: 'Yes! Both your printed QR and NFC card stay linked to your dynamic page—update prices, menus, phone numbers, or links anytime from your dashboard.',
      aTr: 'Kesinlikle! Basılı QR kodunuz ve NFC kartınız sayfanıza bağlı kalır; menü, fiyat veya telefon numaralarını dilediğiniz an güncelleyebilirsiniz.'
    },
    {
      qAr: 'ما هي الإحصائيات التي أحصل عليها لروابطي؟',
      qEn: 'What analytics do I get for my links?',
      qTr: 'Bağlantılarım için hangi istatistikleri görebilirim?',
      aAr: 'تحصل على إحصائيات دقيقة وفورية: إجمالي الزيارات، عدد النقرات لكل رابط، لمسات NFC، نسبة التحويل (CTR)، أنواع الأجهزة (iPhone, Android, Desktop)، ومصادر الزيارات.',
      aEn: 'You get real-time metrics: total visits, clicks per link, NFC taps, CTR conversion rates, device breakdown, and traffic sources.',
      aTr: 'Toplam ziyaret, her bağlantı için ayrı tıklama sayısı, NFC dokunuşları, tıklama oranı (CTR) ve cihaz dağılımını anlık görebilirsiniz.'
    },
    {
      qAr: 'هل المنصة سريعة وتدعم الجوال بالكامل وتعمل كتطبيق PWA؟',
      qEn: 'Is the platform mobile-first and PWA supported?',
      qTr: 'Platform mobil cihazlarda hızlı mı?',
      aAr: 'نعم بالكامل! المنصة مبنية بأكواد خفيفة جداً وسريعة التحميل لتعمل بسلاسة على كافة الهواتف والشبكات الضعيفة، مع دعم التثبيت على شاشة الجوال كتطبيق ويب تقدمي (PWA).',
      aEn: 'Completely lightweight and mobile-first, loading in milliseconds across all devices and networks with PWA installability.',
      aTr: 'Tamamen mobil öncelikli ve hafif mimariyle geliştirilmiştir; tüm cihazlarda milisaniyeler içinde açılır.'
    }
  ];

  return (
    <div className="w-full space-y-20 sm:space-y-24 py-8 text-slate-900 dark:text-slate-100 bg-[#FFF5F7] dark:bg-slate-950 transition-colors duration-200">
      {platformSettings.announcement && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 -mb-14">
          <div className="rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-orange-500 text-white px-4 py-2.5 text-xs font-bold text-center shadow-sm">
            {platformSettings.announcement}
          </div>
        </div>
      )}

      {/* 1. DYNAMIC HERO SECTION (Linko Pro Palette + 3D Layered Phone Stage + Floating Cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 relative pt-2 sm:pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Start Text / Value Prop */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-start">
            <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
              {pickLang(
                lang,
                'منصة علاء ريكلام · صفحات ذكية وبطاقات NFC و QR',
                'Alaa Reklam · Smart Bio Pages, NFC & Dynamic QR',
                'Alaa Reklam · Akıllı Sayfalar, NFC ve Dinamik QR'
              )}
            </p>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-black text-slate-950 dark:text-white tracking-tight leading-[1.18] text-balance">
              {lang === 'ar' ? (
                <>
                  صفحة واحدة <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400">
                    فيها كل حاجة عن شغلك
                  </span>
                </>
              ) : lang === 'tr' ? (
                <>
                  İşinizle İlgili Her Şey <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400">
                    Tek Akıllı Sayfada
                  </span>
                </>
              ) : (
                <>
                  One Smart Page <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400">
                    For Everything You Do
                  </span>
                </>
              )}
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed font-medium">
              {pickLang(
                lang,
                'الروابط، المنيو، المنتجات، المواعيد، وحفظ رقمك — العميل يمسح الـ QR أو يلمس بطاقة NFC ويلاقي كل ده قدامه فوراً.',
                'Links, menu, products, bookings, and 1-tap vCard — customers scan your QR or tap your NFC card and reach everything instantly.',
                'Bağlantılar, menü, ürünler, randevular ve tek dokunuşla rehber kaydı — müşteriniz QR okutup her şeye anında ulaşsın.'
              )}
            </p>

            {/* Claim Username Bar + Secondary Action */}
            <div className="pt-1 max-w-xl mx-auto lg:mx-0 space-y-3">
              <div className="p-2 rounded-2xl bg-white dark:bg-slate-900 border-2 border-pink-100 dark:border-slate-700 shadow-lg shadow-pink-500/10 flex flex-col sm:flex-row items-center gap-2">
                <div className="flex items-center gap-1 px-3 py-2 text-slate-500 dark:text-slate-400 font-bold text-sm w-full sm:w-auto flex-1 min-w-0" dir="ltr">
                  <span className="shrink-0">linko.alaareklam.com/@</span>
                  <input
                    type="text"
                    value={claimSlug}
                    onChange={(e) => setClaimSlug(e.target.value)}
                    placeholder={pickLang(lang, 'اسمك_أو_علامتك', 'yourbrand', 'markaniz')}
                    aria-label={pickLang(lang, 'اختر اسم الرابط', 'Choose your link handle', 'Bağlantı adınızı seçin')}
                    className="w-full min-w-0 bg-transparent text-slate-900 dark:text-white font-bold focus:outline-none placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onGetStarted(claimSlug)}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-black text-xs text-white bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400 hover:opacity-95 shadow-lg shadow-pink-500/20 transition flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>{pickLang(lang, 'اعمل صفحتك مجاناً', 'Start Free Now', 'Ücretsiz Başla')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs font-bold">
                <button
                  type="button"
                  onClick={scrollToHowItWorks}
                  className="inline-flex items-center gap-1.5 text-pink-700 dark:text-pink-400 hover:text-pink-800 dark:hover:text-pink-300 transition cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>{pickLang(lang, 'شوف بيشتغل إزاي', 'See how it works', 'Nasıl çalışır?')}</span>
                </button>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenPublicPreview}
                  className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{pickLang(lang, 'معاينة صفحة حية', 'Open live demo', 'Canlı önizleme')}</span>
                </button>
              </div>
            </div>

            {/* Feature Highlights */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-pink-100 dark:border-slate-800 text-start">
              <div className="space-y-1">
                <span className="text-lg font-black text-slate-950 dark:text-white tabular-nums" dir="ltr">
                  <bdi dir="ltr">100%</bdi>
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  {pickLang(lang, 'خفيف وسريع للجوال', 'Mobile First', 'Mobil Öncelikli')}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-lg font-black text-pink-600 dark:text-pink-400" dir="ltr">vCard</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  {pickLang(lang, 'حفظ الأرقام فوري', '1-Tap Contacts', 'Tek Tıkla Rehber')}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-lg font-black text-orange-500 dark:text-orange-400" dir="ltr">NFC · QR</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  {pickLang(lang, 'ربط الكروت والستاندات', 'Smart Cards Ready', 'Akıllı Kart Uyumlu')}
                </p>
              </div>
            </div>
          </div>

          {/* End Side: 3D Layered Showcase Image Phones Stage + 4 Spring-Pop Floating Cards */}
          <div className="lg:col-span-6 relative flex items-center justify-center py-6 sm:py-10 linko-perspective">
            {/* Soft Drifting Aurora Rose-Orange Backdrop Glows */}
            <div
              className="pointer-events-none absolute -top-4 start-6 w-64 h-64 rounded-full bg-pink-400/20 blur-3xl animate-linko-drift"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute bottom-0 end-4 w-72 h-72 rounded-full bg-orange-300/20 blur-3xl animate-linko-drift"
              style={{ animationDelay: '-6s' }}
              aria-hidden="true"
            />

            {/* Flanking Angled Phone: Start Side (Clinic Showcase Image) */}
            <div
              className="group hidden sm:block absolute start-1 lg:start-2 top-12 w-[212px] rounded-[34px] bg-slate-950 p-2 shadow-[0_0_0_2px_rgba(244,114,182,0.35),0_28px_55px_-22px_rgba(15,23,42,0.45)] -rotate-6 hover:-translate-y-1.5 transition-transform duration-300 z-0 animate-linko-phone-rise"
              style={{ animationDelay: '150ms' }}
            >
              <div className="w-14 h-2.5 bg-slate-900 rounded-full mx-auto mb-1" />
              <div className="aspect-[9/16] rounded-[24px] overflow-hidden relative bg-white">
                <img
                  src={HERO_SCREEN_PRESETS.left.imageSrc}
                  alt={pickLang(lang, HERO_SCREEN_PRESETS.left.nameAr, HERO_SCREEN_PRESETS.left.nameEn, HERO_SCREEN_PRESETS.left.nameTr)}
                  decoding="async"
                  className={`w-full h-full ${HERO_SCREEN_PRESETS.left.cropClass || 'object-cover object-top'}`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <span className="px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 text-[11px] font-black shadow-md flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-pink-600" />
                    <span>{pickLang(lang, 'معاينة', 'Preview', 'Önizle')}</span>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openPresetPreview(HERO_SCREEN_PRESETS.left)}
                aria-label={pickLang(
                  lang,
                  `معاينة ${HERO_SCREEN_PRESETS.left.nameAr}`,
                  `Preview ${HERO_SCREEN_PRESETS.left.nameEn}`,
                  `${HERO_SCREEN_PRESETS.left.nameTr} önizle`
                )}
                className="absolute inset-0 z-10 rounded-[34px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
              />
            </div>

            {/* Flanking Angled Phone: End Side (Boutique E-Commerce Showcase Image) */}
            <div
              className="group hidden sm:block absolute end-1 lg:end-2 bottom-6 w-[212px] rounded-[34px] bg-slate-950 p-2 shadow-[0_0_0_2px_rgba(251,146,60,0.35),0_28px_55px_-22px_rgba(15,23,42,0.45)] rotate-6 hover:-translate-y-1.5 transition-transform duration-300 z-0 animate-linko-phone-rise"
              style={{ animationDelay: '260ms' }}
            >
              <div className="w-14 h-2.5 bg-slate-900 rounded-full mx-auto mb-1" />
              <div className="aspect-[9/16] rounded-[24px] overflow-hidden relative bg-white">
                <img
                  src={HERO_SCREEN_PRESETS.right.imageSrc}
                  alt={pickLang(lang, HERO_SCREEN_PRESETS.right.nameAr, HERO_SCREEN_PRESETS.right.nameEn, HERO_SCREEN_PRESETS.right.nameTr)}
                  decoding="async"
                  className={`w-full h-full ${HERO_SCREEN_PRESETS.right.cropClass || 'object-cover object-top'}`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <span className="px-3 py-1.5 rounded-xl bg-white/95 text-slate-900 text-[11px] font-black shadow-md flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-pink-600" />
                    <span>{pickLang(lang, 'معاينة', 'Preview', 'Önizle')}</span>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openPresetPreview(HERO_SCREEN_PRESETS.right)}
                aria-label={pickLang(
                  lang,
                  `معاينة ${HERO_SCREEN_PRESETS.right.nameAr}`,
                  `Preview ${HERO_SCREEN_PRESETS.right.nameEn}`,
                  `${HERO_SCREEN_PRESETS.right.nameTr} önizle`
                )}
                className="absolute inset-0 z-10 rounded-[34px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
              />
            </div>

            {/* Central Foreground Smartphone (Restaurant Showcase Image + Metallic Rim + Hardware Buttons) */}
            <div className="group w-[268px] sm:w-[288px] rounded-[42px] p-2.5 bg-slate-950 shadow-[0_0_0_2px_#e2e8f0,0_0_0_4px_rgba(219,39,119,0.22),0_40px_75px_-28px_rgba(219,39,119,0.35)] relative z-10 hover:-translate-y-1 transition-transform duration-300 animate-linko-phone-rise">
              {/* Side Hardware Buttons */}
              <span className="hidden sm:block absolute -end-[6px] top-[24%] w-1 h-12 rounded-full bg-slate-400/80" aria-hidden="true" />
              <span className="hidden sm:block absolute -start-[6px] top-[20%] w-1 h-8 rounded-full bg-slate-400/80" aria-hidden="true" />
              <span className="hidden sm:block absolute -start-[6px] top-[31%] w-1 h-8 rounded-full bg-slate-400/80" aria-hidden="true" />

              {/* Dynamic Island */}
              <div className="w-20 h-3.5 bg-slate-900 rounded-full mx-auto mb-1.5" />

              <div className="aspect-[9/16] rounded-[32px] overflow-hidden relative bg-slate-900 border border-slate-800/60">
                <img
                  src={HERO_SCREEN_PRESETS.center.imageSrc}
                  alt={pickLang(lang, HERO_SCREEN_PRESETS.center.nameAr, HERO_SCREEN_PRESETS.center.nameEn, HERO_SCREEN_PRESETS.center.nameTr)}
                  decoding="async"
                  className={`w-full h-full ${HERO_SCREEN_PRESETS.center.cropClass || 'object-cover object-top'}`}
                />
                {/* Screen Glare */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-white/5"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <span className="px-4 py-2 rounded-xl bg-white/95 text-slate-950 text-xs font-black shadow-lg flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-pink-600" />
                    <span>{pickLang(lang, 'فتح المعاينة التفاعلية', 'Open Interactive Preview', 'Canlı Önizlemeyi Aç')}</span>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openPresetPreview(HERO_SCREEN_PRESETS.center)}
                aria-label={pickLang(
                  lang,
                  `معاينة صفحة ${HERO_SCREEN_PRESETS.center.nameAr}`,
                  `Preview ${HERO_SCREEN_PRESETS.center.nameEn}`,
                  `${HERO_SCREEN_PRESETS.center.nameTr} önizle`
                )}
                className="absolute inset-0 z-10 rounded-[42px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
              />
            </div>

            {/* 4 Floating Action Cards (Linkoo Spring Pop + Staggered Bobbing Motion) */}
            <div className="pointer-events-none hidden md:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-pink-100 dark:border-slate-700 shadow-[0_18px_40px_-18px_rgba(219,39,119,0.28)] absolute top-6 start-0 lg:-start-2 z-20 animate-linko-bubble-a">
              <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <MessageCircle className="w-4 h-4" />
              </span>
              <div className="text-start">
                <div className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {pickLang(lang, 'طلب جديد على واتساب', 'New WhatsApp Order', 'Yeni WhatsApp Siparişi')}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {pickLang(lang, 'الآن', 'Just now', 'Az önce')}
                </div>
              </div>
            </div>

            <div className="pointer-events-none hidden md:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-pink-100 dark:border-slate-700 shadow-[0_18px_40px_-18px_rgba(219,39,119,0.28)] absolute top-20 end-0 lg:-end-2 z-20 animate-linko-bubble-b">
              <span className="w-9 h-9 rounded-xl bg-pink-50 dark:bg-pink-500/15 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0">
                <Nfc className="w-4 h-4" />
              </span>
              <div className="text-start">
                <div className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {pickLang(lang, 'لمسة بطاقة NFC', 'NFC Card Tapped', 'NFC Kart Okutuldu')}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {pickLang(lang, 'من البطاقة المعدنية', 'Metal Card', 'Metal Kart')}
                </div>
              </div>
            </div>

            <div className="pointer-events-none hidden md:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-pink-100 dark:border-slate-700 shadow-[0_18px_40px_-18px_rgba(219,39,119,0.28)] absolute bottom-24 start-0 lg:-start-2 z-20 animate-linko-bubble-c">
              <span className="w-9 h-9 rounded-xl bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </span>
              <div className="text-start">
                <div className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {pickLang(lang, 'تم حفظ جهة الاتصال', 'vCard Saved', 'Rehbere Kaydedildi')}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {pickLang(lang, 'iPhone · نقرة واحدة', 'iPhone · 1-Tap', 'iPhone · Tek Tık')}
                </div>
              </div>
            </div>

            <div className="pointer-events-none hidden md:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-pink-100 dark:border-slate-700 shadow-[0_18px_40px_-18px_rgba(219,39,119,0.28)] absolute bottom-10 end-0 lg:-end-2 z-20 animate-linko-bubble-d">
              <span className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <CalendarCheck className="w-4 h-4" />
              </span>
              <div className="text-start">
                <div className="text-xs font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {pickLang(lang, 'حجز جديد 7:00 مساءً', 'New Booking 7:00 PM', 'Yeni Randevu 19:00')}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {pickLang(lang, 'تأكيد تلقائي', 'Confirmed', 'Onaylandı')}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE 5-STEP CUSTOMER JOURNEY */}
      <CustomerJourneySection lang={lang} />

      {/* 3. INTERACTIVE DEMO SHOWCASE TOUR */}
      <InteractiveDemoTourSection
        lang={lang}
        templates={templates}
        onSelectTemplate={onSelectTemplate}
        onOpenPublicPreview={onOpenPublicPreview}
      />

      {/* 4. ORBIT HUB ("One Link Instead of Ten") */}
      <OrbitLinksSection lang={lang} onGetStarted={() => onGetStarted()} />

      {/* 5. SMART NFC & QR PRODUCTS STORE */}
      <SmartProductsSection
        lang={lang}
        displayCurrency={displayCurrency}
        tryRate={tryRate}
        onGetStarted={() => onGetStarted()}
      />

      {/* 6. CLIENT WALL MARQUEE ("Every Business Type, Styled to Match") */}
      <ClientWallMarqueeSection
        lang={lang}
        templates={templates}
        onSelectTemplate={onSelectTemplate}
        onOpenPublicPreview={onOpenPublicPreview}
      />

      {/* 7. THREE KEY FACTS */}
      <KeyFactsSection lang={lang} />

      {/* 9. PRICING SECTION (USD PRIMARY + AUTOMATIC TRY CONVERSION) */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-3 max-w-2xl mx-auto mb-12">
          <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
            {pickLang(lang, 'باقات مرنة تناسب طموحك', 'Affordable Plans', 'Esnek ve Şeffaf Paketler')}
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight">
            {pickLang(lang, 'ابدأ مجاناً، ورقِّ حسابك عندما تكبر', 'Start Free, Upgrade When You Grow', 'Ücretsiz Başla, İşini Büyüt')}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            {/* Billing Cycle Selector */}
            <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 text-xs font-bold shadow-xs">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly' ? 'bg-gradient-to-r from-pink-600 to-orange-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {pickLang(lang, 'دفع شهري', 'Monthly', 'Aylık')}
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  billingCycle === 'annual' ? 'bg-gradient-to-r from-pink-600 to-orange-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{pickLang(lang, 'دفع سنوي', 'Annual', 'Yıllık')}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-white text-[10px]">
                  {pickLang(lang, 'وفر شهرين مجاناً', 'Save 2 Months', '2 Ay Bedava')}
                </span>
              </button>
            </div>

            {/* Currency Auto-Conversion Switcher (USD Primary + TRY Support) */}
            <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 text-xs font-bold shadow-xs" dir="ltr">
              <button
                type="button"
                onClick={() => handleCurrencyChange('USD')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer font-mono tabular-nums ${
                  displayCurrency === 'USD' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                USD $
              </button>
              <button
                type="button"
                onClick={() => handleCurrencyChange('TRY')}
                className={`px-3 py-1.5 rounded-lg transition cursor-pointer font-mono tabular-nums ${
                  displayCurrency === 'TRY' ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                TRY ₺
              </button>
            </div>
          </div>
          {displayCurrency === 'TRY' && (
            <p className="text-[11px] font-mono tabular-nums font-bold text-slate-600 dark:text-slate-400" dir="ltr">
              {`1 $ = ${tryRate} ₺ (${pickLang(lang, 'تحويل تلقائي حسب سعر الصرف المعتمد', 'Auto-converted rate', 'Otomatik kur dönüşümü')})`}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {activePlans.map((plan) => {
            const isPopular = Boolean(plan.popular || plan.id === 'pro');
            const basePriceUsd = billingCycle === 'annual' ? plan.priceAnnual : plan.priceMonthly;
            const sourceIsUsd = (plan.currency || 'USD').toUpperCase() !== 'TRY';
            const formattedPrice = formatAlaaPrice(
              basePriceUsd,
              displayCurrency,
              tryRate,
              sourceIsUsd
            );

            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-7 flex flex-col justify-between transition-all ${
                  isPopular
                    ? 'bg-white dark:bg-slate-900 border-2 border-pink-500 shadow-lg relative'
                    : 'bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 shadow-sm'
                }`}
              >
                {(isPopular || plan.badgeAr) && (
                  <span
                    className={`absolute -top-3 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 px-3.5 py-1 rounded-full text-[10px] font-bold shadow-sm whitespace-nowrap ${
                      isPopular
                        ? 'bg-gradient-to-r from-pink-600 to-orange-500 text-white'
                        : 'bg-slate-900 dark:bg-slate-700 text-white'
                    }`}
                  >
                    {pickLang(
                      lang,
                      plan.badgeAr || 'الأكثر طلباً',
                      isPopular ? 'Most Popular' : `${trialDays}-Day Free Trial`,
                      isPopular ? 'En Popüler' : `${trialDays} Gün Ücretsiz`
                    )}
                  </span>
                )}

                <div className="space-y-6">
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                      {isAr ? plan.nameAr : plan.nameEn}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {isAr ? plan.descriptionAr : plan.descriptionEn}
                    </p>
                    <div className="flex items-baseline gap-1.5 pt-1">
                      <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums" dir="ltr">
                        <bdi dir="ltr">{formattedPrice}</bdi>
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-400">/ {pickLang(lang, 'شهرياً', 'month', 'aylık')}</span>
                    </div>
                    {displayCurrency === 'TRY' && sourceIsUsd && basePriceUsd > 0 && (
                      <p className="text-[11px] font-mono tabular-nums font-bold text-slate-600 dark:text-slate-400" dir="ltr">
                        ≈ {formatAlaaPrice(basePriceUsd, 'USD')}
                      </p>
                    )}
                    {billingCycle === 'annual' && basePriceUsd > 0 && (
                      <p className="text-[11px] text-pink-700 dark:text-pink-400 font-bold">
                        {pickLang(lang, '(توفير عند الاشتراك السنوي)', '(Billed annually — save 2 months)', '(Yıllık faturalandırmada 2 ay avantaj)')}
                      </p>
                    )}
                  </div>

                  <ul className="space-y-3 text-xs text-slate-700 dark:text-slate-300 border-t border-pink-100 dark:border-slate-800 pt-4">
                    {(isAr ? plan.featuresAr : plan.featuresEn).map((feature: string, i: number) => (
                      <li key={i} className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-8 space-y-2">
                  <button
                    type="button"
                    onClick={() => onGetStarted()}
                    className={`w-full py-3 rounded-xl font-bold text-xs transition cursor-pointer ${
                      isPopular
                        ? 'bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white shadow-md'
                        : 'bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white border border-transparent dark:border-slate-700'
                    }`}
                  >
                    {pickLang(
                      lang,
                      `ابدأ تجربتك المجانية (${trialDays} أيام)`,
                      `Start ${trialDays}-Day Free Trial`,
                      `${trialDays} Gün Ücretsiz Dene`
                    )}
                  </button>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 text-center">
                    {pickLang(
                      lang,
                      'التفعيل والترقية مباشرة عبر متجر علاء ريكلام وحساب الماستر',
                      'Activated directly via Alaa Reklam Store & Master Admin',
                      'Alaa Reklam Mağazası ve Master Yönetici üzerinden anında aktif'
                    )}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. FAQ ACCORDION */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-3 mb-10">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-950 dark:text-white tracking-tight">
            {pickLang(lang, 'الأسئلة الشائعة', 'Frequently Asked Questions', 'Sıkça Sorulan Sorular')}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {pickLang(lang, 'إجابات واضحة وسريعة عن كيفية عمل المنصة', 'Everything you need to know about the platform', 'Platform hakkında merak edilen her şey')}
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-pink-100 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition shadow-xs"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-pink-50/40 dark:hover:bg-slate-800/70 transition text-start"
              >
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {pickLang(lang, faq.qAr, faq.qEn, faq.qTr)}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-600 dark:text-slate-400 transition-transform shrink-0 ${openFaq === idx ? 'rotate-180 text-pink-600 dark:text-pink-400' : ''}`} />
              </button>

              {openFaq === idx && (
                <div className="p-4 sm:p-5 pt-0 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-pink-50 dark:border-slate-800 bg-pink-50/30 dark:bg-slate-900/60">
                  {pickLang(lang, faq.aAr, faq.aEn, faq.aTr)}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 11. BOTTOM CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl p-8 sm:p-12 bg-gradient-to-br from-slate-900 via-slate-950 to-pink-950 border border-pink-900/30 text-white text-center space-y-6 shadow-xl">
          <div className="max-w-2xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-balance">
              {pickLang(lang, 'صفحتك الجاية تبدأ من هنا — خلال دقيقة واحدة', 'Your Next Smart Page Starts Here in 1 Minute', 'Yeni Akıllı Sayfanız 1 Dakikada Burada Başlar')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              {pickLang(
                lang,
                'انضم إلى نخبة الشركات وصناع المحتوى وتخلص من بطاقات الأعمال الورقية للأبد.',
                'Join modern businesses and creators and replace paper business cards forever.',
                'Modern işletmelere katılın ve kağıt kartvizitlerden kalıcı olarak kurtulun.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onGetStarted()}
              className="px-8 py-3.5 rounded-xl font-black text-xs text-white bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400 hover:opacity-95 transition shadow-lg cursor-pointer"
            >
              {pickLang(lang, 'أنشئ صفحتك مجاناً الآن', 'Create Your Free Page Now', 'Hemen Ücretsiz Oluştur')}
            </button>
          </div>
        </div>
      </section>
      {/* HERO TEMPLATE FULL PREVIEW MODAL */}
      {heroPreviewTpl && (
        <Suspense fallback={null}>
          <TemplatePreviewModal
            template={heroPreviewTpl}
            allTemplates={templates}
            lang={lang}
            mode="public"
            onClose={() => setHeroPreviewTpl(null)}
            onPrimaryAction={(tpl) => {
              setHeroPreviewTpl(null);
              if (onSelectTemplate) {
                onSelectTemplate(tpl.id);
              } else {
                onGetStarted();
              }
            }}
          />
        </Suspense>
      )}
    </div>
  );
};
