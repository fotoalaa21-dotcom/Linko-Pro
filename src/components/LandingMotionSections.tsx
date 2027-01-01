import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Layers,
  MapPin,
  MessageCircle,
  Nfc,
  Phone,
  QrCode,
  ShoppingBag,
  Star,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { IndustryActivityTemplate } from '../data/industryTemplates';
import {
  SMART_PRODUCT_CATEGORIES,
  SMART_PRODUCTS_CATALOG,
  SmartProductCategory,
  SmartProductItem,
} from '../data/smartProducts';
import { SHOWCASE_SCREEN_PRESETS, ShowcaseScreenPreset } from '../data/templateShowcaseScreens';
import {
  AppLang,
  DisplayCurrency,
  formatAlaaPrice,
  pickLang,
} from '../utils/i18n';
import { BrandIcon } from './BrandIcons';

const TemplatePreviewModal = lazy(() =>
  import('./MasterTemplatesGallery').then((m) => ({ default: m.TemplatePreviewModal }))
);

function useScrollReveal() {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return { ref, visible };
}

/* ============================================================================
 * 1. CUSTOMER JOURNEY (5 Interactive Stations)
 * ============================================================================ */

interface JourneySectionProps {
  lang: AppLang;
}

export const CustomerJourneySection: React.FC<JourneySectionProps> = ({ lang }) => {
  const [activeStep, setActiveStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const steps = useMemo(
    () => [
      {
        num: '01',
        title: pickLang(lang, 'يمسح الـ QR أو يلمس NFC', 'Scans QR or Taps NFC', 'QR Okutur veya NFC Dokunur'),
        desc: pickLang(
          lang,
          'من الطاولة، بطاقة العمل المعدنية، أو رابط البايو على إنستغرام وتيك توك.',
          'From a table stand, metal NFC card, or your social bio link.',
          'Masa standından, metal NFC karttan veya sosyal medya biyografinizden.'
        ),
        previewTitle: pickLang(lang, 'جاهز بلمسة واحدة', 'Ready in One Tap', 'Tek Dokunuşla Hazır'),
        previewSub: pickLang(lang, 'iPhone و Android بدون أي تطبيق', 'iPhone & Android · No App Needed', 'iPhone ve Android · Uygulamasız'),
        icon: QrCode,
      },
      {
        num: '02',
        title: pickLang(lang, 'صفحتك تفتح فوراً', 'Your Page Opens Instantly', 'Sayfanız Anında Açılır'),
        desc: pickLang(
          lang,
          'تصميم خفيف وسريع يظهر هويتك وشعارك وأزرار التواصل خلال أقل من ثانية.',
          'Lightweight mobile-first layout displaying your brand and contact actions in under a second.',
          'Markanızı ve iletişim düğmelerinizi bir saniyeden kısa sürede açar.'
        ),
        previewTitle: pickLang(lang, 'تحميل فائق السرعة', 'Instant Page Load', 'Anında Yükleme'),
        previewSub: pickLang(lang, 'متجاوب بالكامل بـ 3 لغات', 'Responsive in AR · EN · TR', 'AR · EN · TR Tam Uyumlu'),
        icon: Zap,
      },
      {
        num: '03',
        title: pickLang(lang, 'يتصفح الروابط والمنتجات', 'Browses Links & Catalog', 'Bağlantıları ve Ürünleri İnceler'),
        desc: pickLang(
          lang,
          'يشاهد القائمة، المنتجات بالأسعار والصور، الفروع، أو مواعيد الحجز المتاحة.',
          'Explores your menu, priced products, store branches, or open booking slots.',
          'Menünüzü, fiyatlı ürünlerinizi, şubelerinizi veya randevu saatlerini görür.'
        ),
        previewTitle: pickLang(lang, 'كتالوج وروابط مرتبة', 'Organized Catalog & Links', 'Düzenli Katalog ve Bağlantılar'),
        previewSub: pickLang(lang, 'عرض واضح للأسعار والعروض', 'Clear Pricing & Highlights', 'Net Fiyatlar ve Fırsatlar'),
        icon: ShoppingBag,
      },
      {
        num: '04',
        title: pickLang(lang, 'يطلب أو يحفظ رقمك', 'Orders or Saves Contact', 'Sipariş Verir veya Rehbere Ekler'),
        desc: pickLang(
          lang,
          'يرسل طلبه مباشرة على واتساب برسالة مرتبة أو يحفظ رقمك (vCard) بضغطة واحدة.',
          'Sends an organized WhatsApp order or saves your vCard directly to phone contacts.',
          'Düzenli WhatsApp siparişi gönderir veya vCard ile rehbere kaydeder.'
        ),
        previewTitle: pickLang(lang, 'حفظ vCard + طلب واتساب', '1-Tap vCard + WhatsApp', 'Tek Tık vCard + WhatsApp'),
        previewSub: pickLang(lang, 'بدون كتابة يدوية أو تكرار الأسئلة', 'Zero Manual Typing', 'Manuel Yazma Yok'),
        icon: MessageCircle,
      },
      {
        num: '05',
        title: pickLang(lang, 'يتابعك ويقيّم تجربته', 'Follows & Leaves Review', 'Takip Eder ve Puan Verir'),
        desc: pickLang(
          lang,
          'يتابع حساباتك ويضيف تقييمه على خرائط جوجل وتُحسب كل زيارة ونقرة في لوحتك.',
          'Follows your socials, rates on Google Maps, and every click is tracked in your analytics.',
          'Sosyal medya hesaplarınızı takip eder, Google’da puan verir; her tıklama kaydedilir.'
        ),
        previewTitle: pickLang(lang, 'إحصائيات وتقييمات حية', 'Live Analytics & Reviews', 'Canlı İstatistik ve Yorumlar'),
        previewSub: pickLang(lang, 'تحويل أعلى لزوار صفحتك', 'Higher Visitor Conversion', 'Daha Yüksek Dönüşüm'),
        icon: BarChart3,
      },
    ],
    [lang]
  );

  useEffect(() => {
    if (isPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [isPaused, steps.length]);

  const current = steps[activeStep];
  const CurrentIcon = current.icon;

  return (
    <section
      id="how-it-works"
      className="max-w-7xl mx-auto px-4 sm:px-6"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 p-6 sm:p-10 shadow-sm space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
              {pickLang(lang, 'رحلة العميل الذكية', 'The Smart Customer Journey', 'Akıllı Müşteri Yolculuğu')}
            </p>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight text-balance">
              {pickLang(
                lang,
                'من مسح الكود لحد الطلب، في أقل من دقيقة',
                'From First Scan to Completed Order in Under a Minute',
                'Kod Taratmadan Siparişe, Bir Dakikadan Kısa Sürede'
              )}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {pickLang(
                lang,
                'هذه هي الخطوات السلسة التي يمر بها عميلك عند فتح صفحتك على Linko Pro.',
                'Follow the frictionless path your customer takes every time they open your Linko Pro page.',
                'Müşterinizin Linko Pro sayfanızı açtığında izlediği akıcı adımlar.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0 tabular-nums" dir="ltr">
            <span className="text-pink-600 dark:text-pink-400 font-black">{current.num}</span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span>05</span>
          </div>
        </div>

        {/* Interactive 5-Station Progress Track */}
        <div className="relative">
          <div className="hidden lg:block absolute top-6 inset-x-10 h-0.5 bg-pink-100 dark:bg-slate-800 overflow-hidden rounded-full">
            <div
              className="h-full bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400 transition-transform duration-300 origin-start"
              style={{
                transform: `scaleX(${(activeStep + 1) / steps.length})`,
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 relative z-10">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx === activeStep;
              const isDone = idx < activeStep;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => {
                    setActiveStep(idx);
                    setIsPaused(true);
                  }}
                  className={`text-start rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                    isActive
                      ? 'bg-gradient-to-br from-pink-50/90 to-orange-50/70 dark:from-pink-950/40 dark:to-orange-950/20 border-pink-400 dark:border-pink-500/60 shadow-md'
                      : isDone
                        ? 'bg-white dark:bg-slate-900 border-pink-200 dark:border-slate-700 hover:border-pink-300'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200/80 dark:border-slate-800 hover:border-pink-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
                        isActive
                          ? 'bg-gradient-to-tr from-pink-600 to-orange-500 text-white shadow-sm'
                          : isDone
                            ? 'bg-pink-100 dark:bg-pink-500/20 text-pink-700 dark:text-pink-300'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span
                      className={`text-xs font-black tabular-nums ${
                        isActive ? 'text-pink-600 dark:text-pink-400' : 'text-slate-400 dark:text-slate-500'
                      }`}
                      dir="ltr"
                    >
                      {step.num}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white leading-snug">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Step Highlight Strip */}
        <div
          key={current.num}
          className="animate-linko-step rounded-2xl bg-[#FFF5F7] dark:bg-slate-950 border border-pink-100 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-purple-700 via-rose-500 to-orange-400 text-white flex items-center justify-center shrink-0 shadow-sm">
              <CurrentIcon className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-pink-700 dark:text-pink-400">
                {current.previewTitle}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                {current.previewSub}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-center">
            {steps.map((s, idx) => (
              <button
                key={s.num}
                type="button"
                aria-label={`${pickLang(lang, 'الخطوة', 'Step', 'Adım')} ${s.num}`}
                onClick={() => {
                  setActiveStep(idx);
                  setIsPaused(true);
                }}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeStep
                    ? 'w-7 bg-gradient-to-r from-pink-600 to-orange-500'
                    : 'w-2 bg-pink-200 dark:bg-slate-700 hover:bg-pink-300'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
 * 2. INTERACTIVE DEMO TOUR SECTION (Synced with Real Templates!)
 * ============================================================================ */

interface TourHighlightSpec {
  topPercent: number;
  heightPercent: number;
  titleAr: string;
  titleEn: string;
  titleTr: string;
  bodyAr: string;
  bodyEn: string;
  bodyTr: string;
}

interface InteractiveDemoTourSectionProps {
  lang: AppLang;
  templates: IndustryActivityTemplate[];
  onSelectTemplate?: (templateId: string) => void;
  onOpenPublicPreview: () => void;
}

export const InteractiveDemoTourSection: React.FC<InteractiveDemoTourSectionProps> = ({
  lang,
  templates,
  onSelectTemplate,
  onOpenPublicPreview,
}) => {
  const { ref: sectionRef, visible: isVisible } = useScrollReveal();
  const [selectedDemoIdx, setSelectedDemoIdx] = useState(0);
  const [selectedSpotIdx, setSelectedSpotIdx] = useState(0);
  const [tourPaused, setTourPaused] = useState(false);
  const [previewModalTpl, setPreviewModalTpl] = useState<IndustryActivityTemplate | null>(null);

  const tourPresets = useMemo(() => SHOWCASE_SCREEN_PRESETS.slice(0, 5), []);

  const spotGuides: TourHighlightSpec[] = useMemo(
    () => [
      {
        topPercent: 3,
        heightPercent: 25,
        titleAr: 'هوية النشاط والغلاف',
        titleEn: 'Brand Cover & Identity',
        titleTr: 'Marka Kapak ve Kimliği',
        bodyAr: 'صورة الغلاف، الشعار الدائري، وشارة التوثيق — يعرفك الزائر من أول ثانية وتحتها أزرار التواصل السريع.',
        bodyEn: 'Cover header, verified circular avatar, and instant quick-action buttons from the very first second.',
        bodyTr: 'Kapak görseli, onaylı profil fotoğrafı ve ilk saniyeden itibaren hızlı iletişim düğmeleri.',
      },
      {
        topPercent: 28,
        heightPercent: 14,
        titleAr: 'حفظ الرقم والمشاركة الفورية',
        titleEn: '1-Tap vCard & Smart Share',
        titleTr: 'Tek Tık vCard ve Paylaşım',
        bodyAr: 'يحفظ الزائر رقمك وبياناتك في جهات اتصاله مباشرة دون كتابة يدوية أو يشارك صفحتك عبر QR.',
        bodyEn: 'Visitors save your phone number straight to their address book in one tap or share via QR.',
        bodyTr: 'Ziyaretçiler numaranızı tek dokunuşla rehberine kaydeder veya QR kodla paylaşır.',
      },
      {
        topPercent: 42,
        heightPercent: 28,
        titleAr: 'المنيو والمنتجات والعروض',
        titleEn: 'Featured Catalog & Offers',
        titleTr: 'Öne Çıkan Ürün ve Fırsatlar',
        bodyAr: 'عرض بصري أنيق للأطباق، الخدمات، أو العقارات بالصور والأسعار مع زر طلب مباشر على واتساب.',
        bodyEn: 'Visual showcase for dishes, services, or listings with pricing and direct WhatsApp ordering.',
        bodyTr: 'Yemekler, hizmetler veya ürünler için fiyatlı ve WhatsApp siparişli görsel vitrin.',
      },
      {
        topPercent: 70,
        heightPercent: 16,
        titleAr: 'الروابط الذكية المرتبة',
        titleEn: 'Smart Categorized Links',
        titleTr: 'Akıllı Sıralı Bağlantılar',
        bodyAr: 'إنستغرام، تيك توك، يوتيوب، الموقع على الخرائط، وواتساب بألوانها الرسمية وتعرف تلقائي.',
        bodyEn: 'Instagram, TikTok, Maps, and WhatsApp styled automatically with verified brand icons.',
        bodyTr: 'Instagram, TikTok, Haritalar ve WhatsApp bağlantıları otomatik marka ikonlarıyla.',
      },
      {
        topPercent: 85,
        heightPercent: 13,
        titleAr: 'ربط بطاقة NFC وكود QR',
        titleEn: 'Dynamic QR & NFC Ready',
        titleTr: 'Dinamik QR ve NFC Uyumlu',
        bodyAr: 'نفس التصميم يفتح بلمسة بطاقة NFC أو مسح ستاند الطاولة مع تتبع دقيق للزيارات والنقرات.',
        bodyEn: 'Opens seamlessly from any NFC card tap or table QR stand with real-time visit analytics.',
        bodyTr: 'Her NFC kart dokunuşundan veya masa QR standından canlı istatistiklerle açılır.',
      },
    ],
    []
  );

  useEffect(() => {
    if (tourPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setSelectedSpotIdx((prev) => (prev + 1) % spotGuides.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [tourPaused, spotGuides.length]);

  const activePreset = tourPresets[selectedDemoIdx] || tourPresets[0];
  const activeSpot = spotGuides[selectedSpotIdx];
  const matchedTemplate = templates.find((t) => t.id === activePreset.templateId) || templates[0] || null;

  const openPresetModal = () => {
    if (matchedTemplate) {
      setPreviewModalTpl(matchedTemplate);
    } else {
      onOpenPublicPreview();
    }
  };

  return (
    <section
      id="demo-tour"
      ref={sectionRef}
      onMouseEnter={() => setTourPaused(true)}
      onMouseLeave={() => setTourPaused(false)}
      className={`max-w-7xl mx-auto px-4 sm:px-6 linko-reveal ${isVisible ? 'is-visible' : ''}`}
    >
      <div className="space-y-8">
        <div className="text-center space-y-2.5 max-w-2xl mx-auto">
          <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
            {pickLang(lang, 'جولة تفاعلية من قوالبنا', 'Live Interactive Showcase', 'Canlı Şablon Vitrini')}
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight text-balance">
            {pickLang(
              lang,
              'جرّب بنفسك. اختار نشاط وشاهد التصميم الحقيقي',
              'Try It Yourself. Pick an Industry & Inspect the Page',
              'Kendiniz Deneyin. Bir Sektör Seçip Sayfayı İnceleyin'
            )}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {pickLang(
              lang,
              'اختار نموذج وشوف كل تفصيلة فيه على الموبايل — وكل نشاط يتخصص بهويته الكاملة.',
              'Pick an industry showcase and inspect every section live on mobile.',
              'Bir sektör seçin ve sayfanın her bölümünü mobilde canlı inceleyin.'
            )}
          </p>
        </div>

        {/* Circular Avatar Chip Tabs (Linkoo Signature Pills) */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {tourPresets.map((preset, idx) => {
            const isSelected = idx === selectedDemoIdx;
            return (
              <button
                key={preset.templateId}
                type="button"
                aria-selected={isSelected}
                onClick={() => {
                  setSelectedDemoIdx(idx);
                  setSelectedSpotIdx(0);
                }}
                className={`p-1.5 pe-4 rounded-full text-start transition-all cursor-pointer flex items-center gap-2.5 shrink-0 border ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 border-transparent ring-2 ring-pink-500 shadow-[0_12px_26px_-14px_rgba(219,39,119,0.55)] -translate-y-0.5'
                    : 'bg-white/80 dark:bg-slate-900/80 border-pink-100 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 hover:-translate-y-0.5'
                }`}
              >
                <img
                  src={preset.imageSrc}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-9 h-9 rounded-full object-cover object-top shrink-0 border border-pink-100 dark:border-slate-700"
                />
                <span className="flex flex-col leading-tight">
                  <strong className="text-xs font-black text-slate-950 dark:text-white">
                    {pickLang(lang, preset.nameAr, preset.nameEn, preset.nameTr)}
                  </strong>
                  <small className={`text-[11px] font-bold ${isSelected ? 'text-pink-600 dark:text-pink-400' : 'text-slate-500 dark:text-slate-400'}`}>
                    {pickLang(lang, preset.nicheAr, preset.nicheEn, preset.nicheTr)}
                  </small>
                </span>
              </button>
            );
          })}
        </div>

        {/* 3-Column Interactive Tour Stage with 3D Flip-In Phone Image & Spotlight Window */}
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 p-5 sm:p-9 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-24 start-1/3 w-80 h-80 rounded-full bg-pink-500/10 blur-3xl animate-linko-drift"
            aria-hidden="true"
          />

          {/* Column 1: Step Story & Counter */}
          <div className="lg:col-span-4 space-y-5 text-start relative z-10">
            <div className="flex items-center gap-2 text-xs font-black tabular-nums" dir="ltr">
              <span className="text-pink-600 dark:text-pink-400">0{selectedSpotIdx + 1}</span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="text-slate-500 dark:text-slate-400">05</span>
              <span className="text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-600 dark:text-slate-300 font-bold truncate" dir="auto">
                {pickLang(lang, activePreset.nicheAr, activePreset.nicheEn, activePreset.nicheTr)}
              </span>
            </div>

            <div key={`${activePreset.templateId}-${selectedSpotIdx}`} className="animate-linko-step space-y-2.5">
              <h3 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white leading-snug">
                {pickLang(lang, activeSpot.titleAr, activeSpot.titleEn, activeSpot.titleTr)}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {pickLang(lang, activeSpot.bodyAr, activeSpot.bodyEn, activeSpot.bodyTr)}
              </p>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 pt-1">
                {pickLang(lang, activePreset.descAr, activePreset.descEn, activePreset.descTr)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (onSelectTemplate && matchedTemplate) {
                    onSelectTemplate(matchedTemplate.id);
                  } else {
                    onOpenPublicPreview();
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-black shadow-md shadow-pink-500/20 flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
              >
                <span>{pickLang(lang, 'ابدأ بهذا التصميم', 'Start With This Design', 'Bu Tasarımla Başla')}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>

              <button
                type="button"
                onClick={openPresetModal}
                className="px-4 py-2.5 rounded-xl bg-pink-50 dark:bg-slate-800 hover:bg-pink-100 dark:hover:bg-slate-700 border border-pink-100 dark:border-slate-700 text-pink-700 dark:text-pink-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{pickLang(lang, 'معاينة بالحجم الكامل', 'Full Preview', 'Tam Önizleme')}</span>
              </button>
            </div>
          </div>

          {/* Column 2: Center 3D Phone Frame with Image + Animated Spotlight Highlight Window */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center linko-perspective relative z-10">
            <div
              key={activePreset.templateId}
              className="group w-[256px] sm:w-[270px] rounded-[40px] p-2.5 bg-slate-950 shadow-[0_0_0_2px_#e2e8f0,0_32px_64px_-24px_rgba(219,39,119,0.35)] relative transition-transform duration-300 hover:-translate-y-1 animate-linko-phone-in"
            >
              {/* Side Hardware Buttons */}
              <span className="hidden sm:block absolute -end-[6px] top-[24%] w-1 h-11 rounded-full bg-slate-400/80" aria-hidden="true" />
              <span className="hidden sm:block absolute -start-[6px] top-[20%] w-1 h-7 rounded-full bg-slate-400/80" aria-hidden="true" />

              <div className="w-20 h-3.5 bg-slate-900 rounded-full mx-auto mb-1.5" />

              <div className="aspect-[9/16] rounded-[30px] overflow-hidden relative bg-slate-900 border border-slate-800">
                <img
                  src={activePreset.imageSrc}
                  alt={pickLang(lang, activePreset.nameAr, activePreset.nameEn, activePreset.nameTr)}
                  decoding="async"
                  className={`w-full h-full ${activePreset.cropClass || 'object-cover object-top'}`}
                />

                {/* Linkoo Spotlight Focus Frame tracking active step */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 rounded-2xl ring-2 ring-pink-500 shadow-[0_0_24px_rgba(219,39,119,0.5),0_0_0_999px_rgba(15,23,42,0.4)] transition-all duration-500 ease-out"
                  style={{
                    top: `${activeSpot.topPercent}%`,
                    height: `${activeSpot.heightPercent}%`,
                  }}
                />

                {/* Specular Screen Glare */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-transparent"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-slate-950/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                >
                  <span className="px-4 py-2 rounded-xl bg-white/95 text-slate-900 text-xs font-black shadow-lg flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-pink-600" />
                    <span>{pickLang(lang, 'فتح المعاينة التفاعلية', 'Full Preview', 'Tam Önizleme')}</span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={openPresetModal}
                aria-label={pickLang(
                  lang,
                  `معاينة ${activePreset.nameAr}`,
                  `Preview ${activePreset.nameEn}`,
                  `${activePreset.nameTr} önizle`
                )}
                className="absolute inset-0 z-10 rounded-[40px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
              />
            </div>

            <div
              className="w-40 h-5 rounded-full bg-pink-500/20 blur-md mt-3 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          {/* Column 3: 5 Interactive Section Selectors */}
          <div className="lg:col-span-4 space-y-2 relative z-10">
            {spotGuides.map((spot, idx) => {
              const isCurrent = idx === selectedSpotIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedSpotIdx(idx);
                    setTourPaused(true);
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-start flex items-center justify-between gap-3 transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-gradient-to-r from-pink-50 to-orange-50/70 dark:from-pink-950/40 dark:to-orange-950/20 border-pink-400 dark:border-pink-500/60 shadow-sm translate-x-0.5 rtl:-translate-x-0.5'
                      : 'bg-slate-50/60 dark:bg-slate-950/50 border-slate-200/80 dark:border-slate-800 hover:border-pink-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg text-[11px] font-black flex items-center justify-center shrink-0 tabular-nums transition-colors ${
                        isCurrent
                          ? 'bg-gradient-to-tr from-pink-600 to-orange-500 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                      dir="ltr"
                    >
                      0{idx + 1}
                    </span>
                    <span className={`text-xs font-extrabold truncate ${isCurrent ? 'text-slate-950 dark:text-white' : 'text-slate-700 dark:text-slate-300'}`}>
                      {pickLang(lang, spot.titleAr, spot.titleEn, spot.titleTr)}
                    </span>
                  </div>
                  <ArrowRight className={`w-3.5 h-3.5 shrink-0 rtl:rotate-180 ${isCurrent ? 'text-pink-600 dark:text-pink-400' : 'text-slate-400'}`} />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {previewModalTpl && (
        <Suspense fallback={null}>
          <TemplatePreviewModal
            template={previewModalTpl}
            allTemplates={templates}
            lang={lang}
            mode="public"
            onClose={() => setPreviewModalTpl(null)}
            onPrimaryAction={(tpl) => {
              setPreviewModalTpl(null);
              if (onSelectTemplate) {
                onSelectTemplate(tpl.id);
              } else {
                onOpenPublicPreview();
              }
            }}
          />
        </Suspense>
      )}
    </section>
  );
};

/* ============================================================================
 * 3. ORBIT SECTION ("One Link Instead of Ten")
 * ============================================================================ */

interface OrbitLinksSectionProps {
  lang: AppLang;
  onGetStarted: () => void;
}

export const OrbitLinksSection: React.FC<OrbitLinksSectionProps> = ({ lang, onGetStarted }) => {
  const [selectedNode, setSelectedNode] = useState(0);

  const nodes = useMemo(
    () => [
      {
        labelAr: 'المنيو والكتالوج',
        labelEn: 'Menu & Catalog',
        labelTr: 'Menü & Katalog',
        detailAr: 'قائمة طعام أو كتالوج منتجات بالصور والأسعار المحدثة لحظياً.',
        detailEn: 'Live-updated digital menu or priced product showcase.',
        detailTr: 'Anlık güncellenen dijital menü ve ürün kataloğu.',
        icon: Utensils,
        posClass: 'lg:top-6 lg:start-1/2 lg:-translate-x-1/2 lg:rtl:translate-x-1/2',
      },
      {
        labelAr: 'المتجر والطلبات',
        labelEn: 'Store & Orders',
        labelTr: 'Mağaza & Sipariş',
        detailAr: 'استقبال طلبات جاهزة مباشرة عبر واتساب أو نموذج الطلب.',
        detailEn: 'Receive ready orders directly via WhatsApp or quick form.',
        detailTr: 'Siparişleri doğrudan WhatsApp veya form ile alın.',
        icon: ShoppingBag,
        posClass: 'lg:top-[18%] lg:end-[8%]',
      },
      {
        labelAr: 'حجز المواعيد',
        labelEn: 'Bookings',
        labelTr: 'Randevular',
        detailAr: 'جدولة مواعيد العيادات والصالونات والاستشارات بسهولة.',
        detailEn: 'Effortless appointment scheduling for clinics and services.',
        detailTr: 'Klinikler ve danışmanlıklar için kolay randevu yönetimi.',
        icon: Calendar,
        posClass: 'lg:top-1/2 lg:-translate-y-1/2 lg:end-2',
      },
      {
        labelAr: 'واتساب مباشر',
        labelEn: 'Direct WhatsApp',
        labelTr: 'Doğrudan WhatsApp',
        detailAr: 'زر محادثة فوري برسالة ترحيب مخصصة لكل خدمة أو منتج.',
        detailEn: 'Instant WhatsApp chat with pre-filled service context.',
        detailTr: 'Hazır mesaj şablonlu anında WhatsApp sohbet düğmesi.',
        icon: MessageCircle,
        posClass: 'lg:bottom-[18%] lg:end-[8%]',
      },
      {
        labelAr: 'حفظ الرقم vCard',
        labelEn: '1-Tap vCard',
        labelTr: 'Tek Tık vCard',
        detailAr: 'إضافة اسمك وهاتفك وبريدك مباشرة لجهات اتصال العميل.',
        detailEn: 'Save your complete contact card into iOS & Android contacts.',
        detailTr: 'İletişim bilgilerinizi tek dokunuşla telefon rehberine kaydedin.',
        icon: Phone,
        posClass: 'lg:bottom-6 lg:start-1/2 lg:-translate-x-1/2 lg:rtl:translate-x-1/2',
      },
      {
        labelAr: 'الفروع والخريطة',
        labelEn: 'Maps & Branches',
        labelTr: 'Konum & Şubeler',
        detailAr: 'توجيه دقيق لموقعك على خرائط جوجل وساعات العمل.',
        detailEn: 'Exact Google Maps pins and daily business hours.',
        detailTr: 'Google Haritalar konumu ve günlük çalışma saatleri.',
        icon: MapPin,
        posClass: 'lg:bottom-[18%] lg:start-[8%]',
      },
      {
        labelAr: 'التقييمات',
        labelEn: 'Reviews',
        labelTr: 'Değerlendirmeler',
        detailAr: 'جمع تقييمات عملائك على خرائط جوجل لرفع ظهورك وثقتك.',
        detailEn: 'Route satisfied customers straight to your Google review page.',
        detailTr: 'Müşterileri tek dokunuşla Google yorum sayfanıza yönlendirin.',
        icon: Star,
        posClass: 'lg:top-1/2 lg:-translate-y-1/2 lg:start-2',
      },
      {
        labelAr: 'بطاقة NFC & QR',
        labelEn: 'NFC & QR Card',
        labelTr: 'NFC & QR Kart',
        detailAr: 'ربط فوري ببطاقات Linko Pro الذكية وستاندات الطاولات.',
        detailEn: 'Seamless pairing with Linko Pro NFC cards and QR stands.',
        detailTr: 'Linko Pro NFC kartları ve QR standlarıyla tam uyum.',
        icon: Nfc,
        posClass: 'lg:top-[18%] lg:start-[8%]',
      },
    ],
    []
  );

  const currentNode = nodes[selectedNode];
  const CurrentIcon = currentNode.icon;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6">
      <div className="rounded-3xl bg-gradient-to-br from-white via-[#FFF5F7] to-orange-50/60 dark:from-slate-900 dark:via-slate-950 dark:to-slate-900 border border-pink-100 dark:border-slate-800 p-6 sm:p-12 overflow-hidden relative shadow-sm">
        <div className="text-center space-y-2.5 max-w-2xl mx-auto mb-10 relative z-10">
          <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
            {pickLang(lang, 'كل أدواتك متصلة معاً', 'Everything Connected in One Hub', 'Tüm Araçlarınız Tek Merkezde')}
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight text-balance">
            {pickLang(lang, 'بدل عشر لينكات، لينك واحد', 'One Smart Link Instead of Ten', 'On Bağlantı Yerine Tek Akıllı Bağlantı')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {pickLang(
              lang,
              'كل ما كان متفرقاً بين السوشيال ميديا والواتساب والملفات أصبح في صفحة واحدة باسم علامتك.',
              'Everything once scattered across chats, PDFs, and social apps now lives inside one branded hub.',
              'Sohbetlere, PDF’lere ve sosyal medyaya dağılan her şey artık markanızın tek sayfasında.'
            )}
          </p>
        </div>

        {/* Orbit Stage */}
        <div className="relative lg:min-h-[470px] flex flex-col lg:block items-center justify-center gap-6">
          {/* Concentric Animated Orbit Rings (Desktop) */}
          <div className="hidden lg:flex items-center justify-center absolute inset-0 pointer-events-none" aria-hidden="true">
            <div className="w-[430px] h-[430px] rounded-full border border-dashed border-pink-300/70 dark:border-pink-500/25 animate-linko-orbit relative">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500 absolute -top-1.5 start-1/2 -translate-x-1/2" />
            </div>
            <div className="w-[310px] h-[310px] rounded-full border border-pink-200/80 dark:border-slate-700/80 animate-linko-orbit-reverse absolute">
              <span className="w-2 h-2 rounded-full bg-orange-400 absolute -bottom-1 start-1/2 -translate-x-1/2" />
            </div>
          </div>

          {/* Center Phone / Hub */}
          <div className="lg:absolute lg:top-1/2 lg:start-1/2 lg:-translate-x-1/2 lg:rtl:translate-x-1/2 lg:-translate-y-1/2 z-10 w-full max-w-[245px]">
            <div className="rounded-[30px] bg-slate-950 p-2 shadow-2xl border-2 border-pink-200 dark:border-slate-700">
              <div className="rounded-[24px] bg-white dark:bg-slate-900 p-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-700 via-rose-500 to-orange-400 text-white flex items-center justify-center mx-auto shadow-md">
                  <CurrentIcon className="w-6 h-6" />
                </div>
                <div key={selectedNode} className="animate-linko-step space-y-1 min-h-[74px]">
                  <h3 className="text-sm font-black text-slate-950 dark:text-white">
                    {pickLang(lang, currentNode.labelAr, currentNode.labelEn, currentNode.labelTr)}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pickLang(lang, currentNode.detailAr, currentNode.detailEn, currentNode.detailTr)}
                  </p>
                </div>
                <div
                  dir="ltr"
                  className="px-3 py-1.5 rounded-xl bg-pink-50 dark:bg-slate-800 border border-pink-100 dark:border-slate-700 text-[11px] font-mono font-bold text-pink-700 dark:text-pink-300 truncate"
                >
                  linko.alaareklam.com/@yourbrand
                </div>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="w-full py-2 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-black transition cursor-pointer"
                >
                  {pickLang(lang, 'احجز رابطك الآن', 'Claim Your Link', 'Bağlantını Al')}
                </button>
              </div>
            </div>
          </div>

          {/* 8 Interactive Orbit Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:contents gap-2.5 w-full relative z-10">
            {nodes.map((node, idx) => {
              const Icon = node.icon;
              const isSelected = idx === selectedNode;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedNode(idx)}
                  onMouseEnter={() => setSelectedNode(idx)}
                  className={`lg:absolute ${node.posClass} px-3.5 py-2.5 rounded-2xl border text-xs font-extrabold flex items-center gap-2 transition cursor-pointer whitespace-nowrap shadow-xs ${
                    isSelected
                      ? 'bg-gradient-to-r from-pink-600 to-orange-500 text-white border-transparent shadow-md scale-[1.03]'
                      : 'bg-white dark:bg-slate-900 border-pink-100 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-pink-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-pink-600 dark:text-pink-400'}`} />
                  <span className="truncate">{pickLang(lang, node.labelAr, node.labelEn, node.labelTr)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
 * 4. SMART NFC & QR PRODUCTS SHOWCASE (Rail + Filter + Quick Order Modal)
 * ============================================================================ */

interface SmartProductsSectionProps {
  lang: AppLang;
  displayCurrency: DisplayCurrency;
  tryRate: number;
  onGetStarted: () => void;
}

const CustomProductArtwork: React.FC<{ variant: SmartProductItem['visualVariant'] }> = ({ variant }) => {
  if (variant === 'team_id') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-pink-950 to-slate-900 p-5 flex items-center justify-center relative overflow-hidden">
        <div className="w-48 h-30 rounded-2xl bg-gradient-to-tr from-pink-600 via-rose-500 to-orange-400 p-4 text-white shadow-xl flex flex-col justify-between transform -rotate-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black tracking-wider uppercase">TEAM ID · NFC</span>
            <Nfc className="w-4 h-4" />
          </div>
          <div className="space-y-0.5 text-start">
            <div className="w-16 h-2 rounded-full bg-white/40" />
            <div className="w-24 h-1.5 rounded-full bg-white/25" />
          </div>
          <div className="flex items-center justify-between text-[9px] font-mono opacity-85" dir="ltr">
            <span>ID-0482</span>
            <span>LINKO PRO</span>
          </div>
        </div>
      </div>
    );
  }
  if (variant === 'car_qr') {
    return (
      <div className="w-full h-full bg-gradient-to-br from-rose-50 via-[#FFF5F7] to-orange-50 dark:from-slate-800 dark:to-slate-900 p-5 flex items-center justify-center relative overflow-hidden">
        <div className="w-36 h-36 rounded-3xl bg-white dark:bg-slate-950 border-2 border-pink-200 dark:border-pink-500/40 shadow-lg p-4 flex flex-col items-center justify-center gap-2">
          <QrCode className="w-16 h-16 text-slate-900 dark:text-white" />
          <span className="text-[10px] font-black text-pink-600 dark:text-pink-400 tracking-wide">
            CAR QR · CONTACT
          </span>
        </div>
      </div>
    );
  }
  return (
    <div className="w-full h-full bg-gradient-to-br from-purple-950 via-pink-900 to-orange-900 p-5 flex items-center justify-center relative overflow-hidden">
      <div className="w-44 h-32 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-4 text-white flex flex-col justify-between shadow-xl">
        <div className="flex items-center justify-between">
          <Layers className="w-5 h-5 text-orange-300" />
          <span className="text-[10px] font-black uppercase tracking-wider text-pink-200">PRO BUNDLE</span>
        </div>
        <div className="text-start space-y-1">
          <div className="text-xs font-black">Smart Bio + Metal NFC</div>
          <div className="text-[10px] text-white/80">Ready in 24h · Full Setup</div>
        </div>
      </div>
    </div>
  );
};

export const SmartProductsSection: React.FC<SmartProductsSectionProps> = ({
  lang,
  displayCurrency,
  tryRate,
  onGetStarted,
}) => {
  const isRtl = lang === 'ar';
  const [category, setCategory] = useState<SmartProductCategory>('all');
  const [selectedProduct, setSelectedProduct] = useState<SmartProductItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const railRef = useRef<HTMLDivElement | null>(null);

  const filteredProducts = useMemo(
    () =>
      category === 'all'
        ? SMART_PRODUCTS_CATALOG
        : SMART_PRODUCTS_CATALOG.filter((p) => p.category === category),
    [category]
  );

  useEffect(() => {
    if (!selectedProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedProduct]);

  const scrollRail = (direction: 'prev' | 'next') => {
    const el = railRef.current;
    if (!el) return;
    const step = 320;
    const signedDelta =
      direction === 'next' ? (isRtl ? -step : step) : isRtl ? step : -step;
    el.scrollBy({ left: signedDelta, behavior: 'smooth' });
  };

  const buildOrderWhatsAppUrl = (item: SmartProductItem) => {
    const title = pickLang(lang, item.titleAr, item.titleEn, item.titleTr);
    const price = formatAlaaPrice(item.priceUsd, displayCurrency, tryRate, true);
    const msg = pickLang(
      lang,
      `مرحباً فريق علاء ريكلام (Linko Pro)، أرغب بطلب المنتج الذكي: ${title} (${price})`,
      `Hello Alaa Reklam (Linko Pro) team, I would like to order: ${title} (${price})`,
      `Merhaba Alaa Reklam (Linko Pro) ekibi, şu ürünü sipariş etmek istiyorum: ${title} (${price})`
    );
    return `https://wa.me/905360618314?text=${encodeURIComponent(msg)}`;
  };

  return (
    <section id="products" className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Header + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
            {pickLang(lang, 'متجر المنتجات الذكية · علاء ريكلام', 'Smart Hardware & Setup Store', 'Akıllı Ürünler Mağazası')}
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight text-balance">
            {pickLang(lang, 'منتجات Linko Pro الذكية', 'Linko Pro Smart NFC & QR Products', 'Linko Pro Akıllı NFC & QR Ürünleri')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {pickLang(
              lang,
              'ستاندات طاولات، كروت NFC معدنية، استيكرات موبايل، أساور حماية، وميداليات ذكية — كلها تفتح صفحتك بلمسة أو مسحة.',
              'Countertop stands, metal NFC cards, phone tags, wristbands, and pet tags — every piece opens your page on tap or scan.',
              'Masaüstü standlar, metal NFC kartlar, telefon etiketleri ve bileklikler — hepsi sayfanızı tek dokunuşla açar.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end lg:self-auto">
          <button
            type="button"
            onClick={() => scrollRail('prev')}
            aria-label={pickLang(lang, 'السابق', 'Previous', 'Önceki')}
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 hover:border-pink-300 text-slate-700 dark:text-slate-200 flex items-center justify-center transition cursor-pointer shadow-xs"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => scrollRail('next')}
            aria-label={pickLang(lang, 'التالي', 'Next', 'Sonraki')}
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 hover:border-pink-300 text-slate-700 dark:text-slate-200 flex items-center justify-center transition cursor-pointer shadow-xs"
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {SMART_PRODUCT_CATEGORIES.map((cat) => {
          const isActive = category === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer whitespace-nowrap shrink-0 border ${
                isActive
                  ? 'bg-gradient-to-r from-pink-600 to-orange-500 text-white border-transparent shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-pink-100 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-pink-300'
              }`}
            >
              {pickLang(lang, cat.ar, cat.en, cat.tr)}
            </button>
          );
        })}
      </div>

      {/* Horizontal Product Rail */}
      <div
        ref={railRef}
        className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth no-scrollbar"
      >
        {filteredProducts.map((product) => {
          const title = pickLang(lang, product.titleAr, product.titleEn, product.titleTr);
          const catLabel = pickLang(lang, product.categoryLabelAr, product.categoryLabelEn, product.categoryLabelTr);
          const desc = pickLang(lang, product.descAr, product.descEn, product.descTr);
          const currentPrice = formatAlaaPrice(product.priceUsd, displayCurrency, tryRate, true);
          const oldPrice = product.oldPriceUsd
            ? formatAlaaPrice(product.oldPriceUsd, displayCurrency, tryRate, true)
            : '';
          const showPhoto = Boolean(product.imageUrl && !failedImages[product.id]);

          return (
            <article
              key={product.id}
              className="snap-start shrink-0 w-[275px] sm:w-[295px] rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 hover:border-pink-300 dark:hover:border-pink-500/40 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div>
                {/* Product Media */}
                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="w-full aspect-square relative overflow-hidden bg-[#FFF5F7] dark:bg-slate-950 block cursor-pointer"
                >
                  {showPhoto ? (
                    <img
                      src={product.imageUrl}
                      alt={title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [product.id]: true }))}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                    />
                  ) : (
                    <CustomProductArtwork variant={product.visualVariant} />
                  )}

                  {product.hasDiscount && (
                    <span className="absolute top-3 start-3 px-2.5 py-1 rounded-lg bg-gradient-to-r from-pink-600 to-orange-500 text-white text-[10px] font-black shadow-sm">
                      {pickLang(lang, 'عرض خاص', 'Special Offer', 'Özel Fırsat')}
                    </span>
                  )}
                </button>

                {/* Card Copy */}
                <div className="p-4 space-y-2 text-start">
                  <div className="text-[11px] font-extrabold text-pink-600 dark:text-pink-400">
                    {catLabel}
                  </div>
                  <h3 className="text-sm font-black text-slate-950 dark:text-white leading-snug line-clamp-2 min-h-[2.5rem]">
                    {title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {desc}
                  </p>
                </div>
              </div>

              {/* Price + Quick Action */}
              <div className="px-4 pb-4 pt-2 border-t border-pink-50 dark:border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-baseline gap-2" dir="ltr">
                  <span className="text-base font-black text-slate-950 dark:text-white tabular-nums">
                    <bdi dir="ltr">{currentPrice}</bdi>
                  </span>
                  {oldPrice && (
                    <span className="text-xs font-bold text-slate-400 line-through tabular-nums">
                      <bdi dir="ltr">{oldPrice}</bdi>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="px-3.5 py-2 rounded-xl bg-pink-50 dark:bg-slate-800 hover:bg-gradient-to-r hover:from-pink-600 hover:to-orange-500 text-pink-700 dark:text-pink-300 hover:text-white text-xs font-black transition cursor-pointer whitespace-nowrap"
                >
                  {pickLang(lang, 'تفاصيل وطلب', 'Details & Order', 'Detay & Sipariş')}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Product Details & Order Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={pickLang(lang, selectedProduct.titleAr, selectedProduct.titleEn, selectedProduct.titleTr)}
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:col-span-5 aspect-square md:aspect-auto bg-[#FFF5F7] dark:bg-slate-950 relative">
              {selectedProduct.imageUrl && !failedImages[selectedProduct.id] ? (
                <img
                  src={selectedProduct.imageUrl}
                  alt={pickLang(lang, selectedProduct.titleAr, selectedProduct.titleEn, selectedProduct.titleTr)}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <CustomProductArtwork variant={selectedProduct.visualVariant} />
              )}
            </div>

            <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5 text-start">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
                      {pickLang(
                        lang,
                        selectedProduct.categoryLabelAr,
                        selectedProduct.categoryLabelEn,
                        selectedProduct.categoryLabelTr
                      )}
                    </div>
                    <h3 className="text-lg font-black text-slate-950 dark:text-white mt-0.5 leading-snug">
                      {pickLang(lang, selectedProduct.titleAr, selectedProduct.titleEn, selectedProduct.titleTr)}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
                    className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {pickLang(lang, selectedProduct.descAr, selectedProduct.descEn, selectedProduct.descTr)}
                </p>

                <ul className="space-y-2 border-t border-pink-100 dark:border-slate-800 pt-3">
                  {(lang === 'ar'
                    ? selectedProduct.featuresAr
                    : lang === 'tr'
                      ? selectedProduct.featuresTr
                      : selectedProduct.featuresEn
                  ).map((feat, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-pink-600 dark:text-pink-400 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 pt-2 border-t border-pink-100 dark:border-slate-800">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {pickLang(lang, 'السعر المعتمد', 'Store Price', 'Mağaza Fiyatı')}
                  </span>
                  <div className="flex items-baseline gap-2" dir="ltr">
                    <span className="text-2xl font-black text-slate-950 dark:text-white tabular-nums">
                      <bdi dir="ltr">{formatAlaaPrice(selectedProduct.priceUsd, displayCurrency, tryRate, true)}</bdi>
                    </span>
                    {selectedProduct.oldPriceUsd && (
                      <span className="text-sm font-bold text-slate-400 line-through tabular-nums">
                        <bdi dir="ltr">{formatAlaaPrice(selectedProduct.oldPriceUsd, displayCurrency, tryRate, true)}</bdi>
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={buildOrderWhatsAppUrl(selectedProduct)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <BrandIcon platform="whatsapp" className="w-4 h-4 text-white" />
                    <span>{pickLang(lang, 'اطلب عبر واتساب', 'Order via WhatsApp', 'WhatsApp ile Sipariş')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProduct(null);
                      onGetStarted();
                    }}
                    className="py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <span>{pickLang(lang, 'أنشئ صفحتك أولاً', 'Create Page First', 'Önce Sayfa Oluştur')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

/* ============================================================================
 * 5. CLIENT WALL MARQUEE ("Every Business Type, Styled to Match" — Live Template Screens!)
 * ============================================================================ */

interface ClientWallMarqueeSectionProps {
  lang: AppLang;
  templates: IndustryActivityTemplate[];
  onSelectTemplate?: (templateId: string) => void;
  onOpenPublicPreview: () => void;
}

export const ClientWallMarqueeSection: React.FC<ClientWallMarqueeSectionProps> = ({
  lang,
  templates,
  onSelectTemplate,
  onOpenPublicPreview,
}) => {
  const isAr = lang === 'ar';
  const { ref: wallRef, visible: isVisible } = useScrollReveal();
  const [previewModalTpl, setPreviewModalTpl] = useState<IndustryActivityTemplate | null>(null);

  const row1Presets = useMemo(() => {
    const base = SHOWCASE_SCREEN_PRESETS.slice(0, 6);
    return [...base, ...base];
  }, []);

  const row2Presets = useMemo(() => {
    const base = [
      SHOWCASE_SCREEN_PRESETS[4],
      SHOWCASE_SCREEN_PRESETS[5],
      SHOWCASE_SCREEN_PRESETS[6],
      SHOWCASE_SCREEN_PRESETS[7],
      SHOWCASE_SCREEN_PRESETS[2],
      SHOWCASE_SCREEN_PRESETS[3],
    ];
    return [...base, ...base];
  }, []);

  const openPresetModal = (preset: ShowcaseScreenPreset) => {
    const matched = templates.find((t) => t.id === preset.templateId) || templates[0] || null;
    if (matched) {
      setPreviewModalTpl(matched);
    } else {
      onOpenPublicPreview();
    }
  };

  const renderPhoneCard = (preset: ShowcaseScreenPreset, keyStr: string) => {
    const title = pickLang(lang, preset.nameAr, preset.nameEn, preset.nameTr);
    const niche = pickLang(lang, preset.nicheAr, preset.nicheEn, preset.nicheTr);
    return (
      <div
        key={keyStr}
        className="group relative w-[224px] rounded-[30px] bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 hover:border-pink-400 dark:hover:border-pink-500/50 p-2 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 text-start shrink-0 flex flex-col gap-2"
      >
        {/* Crisp Smartphone Bezel Containing Generated Template Screen Image */}
        <div className="rounded-[24px] bg-slate-950 p-1.5 overflow-hidden relative">
          <div className="w-14 h-2.5 bg-slate-900 rounded-full mx-auto mb-1" />
          <div className="aspect-[9/16] rounded-[18px] overflow-hidden relative bg-slate-900">
            <img
              src={preset.imageSrc}
              alt={title}
              loading="lazy"
              decoding="async"
              className={`w-full h-full ${preset.cropClass || 'object-cover object-top'}`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
            >
              <span className="px-3.5 py-1.5 rounded-xl bg-white/95 text-slate-900 text-[11px] font-black shadow-md flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-pink-600" />
                <span>{pickLang(lang, 'معاينة التصميم', 'Preview Page', 'Önizle')}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Clean Caption Below Phone */}
        <div className="px-2 pb-1.5 flex items-center justify-between gap-2" dir={isAr ? 'rtl' : 'ltr'}>
          <div className="min-w-0">
            <div className="text-xs font-black text-slate-950 dark:text-white truncate">
              {title}
            </div>
            <div className="text-[11px] font-bold text-pink-600 dark:text-pink-400 truncate">
              {niche}
            </div>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-pink-600 shrink-0 transition-colors" />
        </div>

        <button
          type="button"
          onClick={() => openPresetModal(preset)}
          aria-label={pickLang(lang, `معاينة ${preset.nameAr}`, `Preview ${preset.nameEn}`, `${preset.nameTr} önizle`)}
          className="absolute inset-0 z-10 rounded-[30px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
        />
      </div>
    );
  };

  return (
    <section
      id="templates"
      ref={wallRef}
      className={`w-full py-4 space-y-6 overflow-hidden linko-reveal ${isVisible ? 'is-visible' : ''}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
            {pickLang(lang, 'جدار الأعمال المتنوعة', 'Multi-Industry Showcase Wall', 'Sektörel Vitrin Duvarı')}
          </p>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight">
            {pickLang(lang, 'كل نوع شغل، بشكله وهويته.', 'Every Business Type, Styled to Match.', 'Her İş Koluna Özgün Tasarım.')}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => openPresetModal(SHOWCASE_SCREEN_PRESETS[0])}
          className="text-xs font-extrabold text-pink-700 dark:text-pink-400 hover:underline flex items-center gap-1.5 self-start sm:self-end cursor-pointer"
        >
          <span>{pickLang(lang, 'معاينة النماذج الحية', 'Inspect Live Examples', 'Canlı Örnekleri İncele')}</span>
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </button>
      </div>

      {/* Marquee Track 1 */}
      <div className="marquee-pause-on-hover overflow-hidden" dir="ltr">
        <div className="flex gap-4 w-max animate-linko-marquee-forward px-2">
          {row1Presets.map((preset, i) => renderPhoneCard(preset, `r1-${preset.templateId}-${i}`))}
        </div>
      </div>

      {/* Marquee Track 2 */}
      <div className="marquee-pause-on-hover overflow-hidden" dir="ltr">
        <div className="flex gap-4 w-max animate-linko-marquee-reverse px-2">
          {row2Presets.map((preset, i) => renderPhoneCard(preset, `r2-${preset.templateId}-${i}`))}
        </div>
      </div>

      {/* Full Interactive Preview Modal on Click */}
      {previewModalTpl && (
        <Suspense fallback={null}>
          <TemplatePreviewModal
            template={previewModalTpl}
            allTemplates={templates}
            lang={lang}
            mode="public"
            onClose={() => setPreviewModalTpl(null)}
            onPrimaryAction={(tpl) => {
              setPreviewModalTpl(null);
              if (onSelectTemplate) {
                onSelectTemplate(tpl.id);
              } else {
                onOpenPublicPreview();
              }
            }}
          />
        </Suspense>
      )}
    </section>
  );
};

/* ============================================================================
 * 6. THREE KEY FACTS STRIP ("2 Minutes · Dynamic QR · Tracked Visits")
 * ============================================================================ */

export const KeyFactsSection: React.FC<{ lang: AppLang }> = ({ lang }) => {
  const facts = [
    {
      num: pickLang(lang, 'دقيقتين', '2 Minutes', '2 Dakika'),
      title: pickLang(lang, 'وصفحتك جاهزة للنشر', 'And Your Page Is Live', 'Ve Sayfanız Yayında'),
      desc: pickLang(
        lang,
        'اختر القالب المناسب لنشاطك، أضف روابطك أو منتجاتك، وانشر فوراً بدون أي مبرمج.',
        'Pick a template for your niche, add your links or catalog, and publish immediately with zero code.',
        'Sektörünüze uygun şablonu seçin, bilgilerinizi ekleyin ve kod yazmadan hemen yayınlayın.'
      ),
      icon: Clock,
    },
    {
      num: pickLang(lang, 'QR ثابت', 'Dynamic QR', 'Dinamik QR'),
      title: pickLang(lang, 'غيّر بياناتك براحتك', 'Update Anytime Freely', 'İstediğiniz An Güncelleyin'),
      desc: pickLang(
        lang,
        'عدّل الأسعار أو الأرقام أو العروض في أي وقت، والكود المطبوع على الكرت والستاند يظل يعمل كما هو.',
        'Change prices, numbers, or offers anytime while your printed QR cards and table stands stay working.',
        'Fiyatları veya numaraları dilediğiniz zaman değiştirin; basılı QR kodunuz hep çalışmaya devam eder.'
      ),
      icon: QrCode,
    },
    {
      num: pickLang(lang, 'كل زيارة', 'Every Visit', 'Her Ziyaret'),
      title: pickLang(lang, 'محسوبة في لوحتك', 'Measured in Real Time', 'Panelinizde Ölçülür'),
      desc: pickLang(
        lang,
        'اعرف عدد من فتح صفحتك، ولمسات NFC، وأكثر الروابط التي ضغط عليها زوارك بدقة.',
        'Track profile views, NFC taps, vCard saves, and top clicked links straight from your dashboard.',
        'Sayfa görüntülemelerini, NFC dokunuşlarını ve en çok tıklanan bağlantıları anlık takip edin.'
      ),
      icon: BarChart3,
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {facts.map((fact, idx) => {
          const Icon = fact.icon;
          return (
            <div
              key={idx}
              className="rounded-3xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 p-7 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl sm:text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400">
                  {fact.num}
                </span>
                <span className="w-11 h-11 rounded-2xl bg-pink-50 dark:bg-pink-500/15 border border-pink-100 dark:border-pink-500/30 text-pink-600 dark:text-pink-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
              </div>
              <div className="space-y-1.5 text-start">
                <h3 className="text-base font-black text-slate-950 dark:text-white">{fact.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{fact.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

