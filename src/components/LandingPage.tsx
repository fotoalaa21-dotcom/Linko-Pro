import React, { useState, Suspense, lazy } from 'react';
import {
  ArrowRight,
  Zap,
  Check,
  ChevronDown,
  Phone,
  Share2,
  CheckCircle2,
  ExternalLink,
  TrendingUp,
} from 'lucide-react';
import { IndustryActivityTemplate } from '../data/industryTemplates';
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettingsDoc } from '../firebase/saasService';
import { TenantProfile } from '../types';
import { BrandIcon } from './BrandIcons';

const MasterTemplatesGallery = lazy(() =>
  import('./MasterTemplatesGallery').then((m) => ({ default: m.MasterTemplatesGallery }))
);
import { sanitizeMediaUrl } from '../utils/urlSecurity';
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
  tenant,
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
  const activePlans = platformSettings.plans?.length ? platformSettings.plans : DEFAULT_PLATFORM_SETTINGS.plans;
  const trialDays = platformSettings.trialDays || 7;
  const tryRate = sanitizeTryRate(platformSettings.tryExchangeRate);

  const handleCurrencyChange = (next: DisplayCurrency) => {
    setDisplayCurrency(next);
    persistCurrency(next);
  };

  const faqs = [
    {
      qAr: 'كيف تختلف منصتنا عن Linktree والبطاقات الورقية العادية؟',
      qEn: 'How does our platform differ from basic Linktree and paper cards?',
      qTr: 'Platformumuz klasik kartvizitler ve Linktree ile nasıl fark yaratır?',
      aAr: 'منصتنا توفر لك صفحة روابط ذكية سريعة وخفيفة جداً، مع التعرف التلقائي على الروابط وجلب الأيقونات والألوان فورياً، وحفظ جهة الاتصال بنقرة واحدة للهاتف (vCard)، ولوحة إحصائيات متقدمة لمتابعة النقرات والزوار بدقة.',
      aEn: 'Our platform delivers an ultra-fast, lightweight bio link page with instant auto platform recognition, 1-click native vCard contact saving, and detailed click analytics.',
      aTr: 'Platformumuz; otomatik platform algılama, tek dokunuşla telefon rehberine vCard kaydetme ve canlı tıklama analizleri sunan ultra hızlı akıllı biyografi sayfası sağlar.'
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
      qAr: 'ما هي الإحصائيات التي أحصل عليها لروابطي؟',
      qEn: 'What analytics do I get for my links?',
      qTr: 'Bağlantılarım için hangi istatistikleri görebilirim?',
      aAr: 'تحصل على إحصائيات دقيقة وفورية: إجمالي الزيارات، عدد النقرات لكل رابط، نسبة التحويل (CTR)، أنواع الأجهزة (iPhone, Android, Desktop)، ومصادر الزيارات (Instagram, TikTok, WhatsApp, QR).',
      aEn: 'You get real-time metrics: total visits, clicks per link, CTR conversion rates, device breakdown, and traffic sources.',
      aTr: 'Toplam ziyaret, her bağlantı için ayrı tıklama sayısı, tıklama oranı (CTR) ve gelen müşteri taleplerini anlık görebilirsiniz.'
    },
    {
      qAr: 'هل المنصة سريعة وتدعم الجوال بالكامل وتعمل كتطبيق PWA؟',
      qEn: 'Is the platform mobile-first and PWA supported?',
      qTr: 'Platform mobil cihazlarda hızlı mı?',
      aAr: 'نعم بالكامل! المنصة مبنية بأكواد خفيفة جداً وسريعة التحميل لتعمل بسلاسة على كافة الهواتف والشبكات الضعيفة، مع دعم التثبيت على شاشة الجوال كتطبيق ويب تقدمي (PWA).',
      aEn: 'Completely lightweight and mobile-first, loading in milliseconds across all devices and networks.',
      aTr: 'Tamamen mobil öncelikli ve hafif mimariyle geliştirilmiştir; tüm cihazlarda milisaniyeler içinde açılır.'
    }
  ];

  return (
    <div className="w-full space-y-24 py-8 text-slate-900 dark:text-slate-100 bg-[#FFF5F7] dark:bg-slate-950 transition-colors duration-200">
      {platformSettings.announcement && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 -mb-16">
          <div className="rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-orange-500 text-white px-4 py-2.5 text-xs font-bold text-center shadow-sm">
            {platformSettings.announcement}
          </div>
        </div>
      )}
      
      {/* 1. HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Start Text / Value Prop */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-start">
            
            <p className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
              {pickLang(
                lang,
                'صفحة روابط خفيفة وسريعة لبطاقتك وأعمالك',
                'Lightweight Smart Bio Links & Digital Card',
                'İşletmeniz ve Kartınız İçin Hızlı Akıllı Biyografi Sayfası'
              )}
            </p>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-950 dark:text-white tracking-tight leading-[1.22] text-balance">
              {lang === 'ar' ? (
                <>
                  صفحة واحدة ذكية <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400">
                    تجمع كل روابطك في مكان واحد
                  </span>
                </>
              ) : lang === 'tr' ? (
                <>
                  Tek Akıllı Sayfa <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400">
                    Tüm Bağlantılarınız Tek Yerde
                  </span>
                </>
              ) : (
                <>
                  One Smart Bio Page <br />
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400">
                    All Your Links in One Place
                  </span>
                </>
              )}
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed font-medium">
              {pickLang(
                lang,
                'أدخل اسمك وأضف روابطك وأرقامك خلال دقيقة واحدة، لتحصل على صفحة سريعة وخفيفة يقرؤها زوّارك من الجوال أو بلمسة NFC فوراً.',
                'Claim your handle, add your links and contact info in 1 minute, and share a fast mobile bio page via link, QR, or NFC.',
                'Kullanıcı adınızı seçin, bağlantılarınızı 1 dakikada ekleyin; mobil, QR veya NFC dokunuşuyla hemen paylaşın.'
              )}
            </p>

            {/* Claim Username Bar — Single Clear Primary CTA */}
            <div className="pt-2 max-w-lg mx-auto lg:mx-0">
              <div className="p-2 rounded-2xl bg-white dark:bg-slate-900 border-2 border-pink-100 dark:border-slate-700 shadow-lg shadow-pink-500/10 flex flex-col sm:flex-row items-center gap-2">
                <div className="flex items-center gap-1 px-3 py-2 text-slate-500 dark:text-slate-400 font-bold text-sm w-full sm:w-auto" dir="ltr">
                  <span>linkinpro.me/</span>
                  <input
                    type="text"
                    value={claimSlug}
                    onChange={(e) => setClaimSlug(e.target.value)}
                    placeholder={pickLang(lang, 'اسمك_أو_علامتك', 'yourbrand', 'markaniz')}
                    className="w-full sm:w-36 bg-transparent text-slate-900 dark:text-white font-bold focus:outline-none placeholder:text-slate-400"
                  />
                </div>
                <button
                  onClick={() => onGetStarted(claimSlug)}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-black text-xs text-white bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400 hover:opacity-95 shadow-lg shadow-pink-500/20 transition flex items-center justify-center gap-2 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <span>{pickLang(lang, 'ابدأ الآن مجاناً', 'Start Free Now', 'Ücretsiz Başla')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>

            {/* Feature Highlights */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-pink-100 dark:border-slate-800 text-start">
              <div className="space-y-1">
                <span className="text-lg font-black text-slate-950 dark:text-white tabular-nums" dir="ltr">100%</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">{pickLang(lang, 'خفيف وسريع للجوال', 'Mobile First', 'Mobil Öncelikli')}</p>
              </div>
              <div className="space-y-1">
                <span className="text-lg font-black text-pink-600 dark:text-pink-400" dir="ltr">vCard</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">{pickLang(lang, 'حفظ الأرقام فوري', '1-Tap Contacts', 'Tek Tıkla Rehber')}</p>
              </div>
              <div className="space-y-1">
                <span className="text-lg font-black text-orange-500 dark:text-orange-400">Live</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">{pickLang(lang, 'إحصائيات النقرات', 'Clicks Analytics', 'Canlı İstatistik')}</p>
              </div>
            </div>

          </div>

          {/* Right Side: Interactive Clean Mobile Mockup */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[340px] rounded-[42px] p-3 bg-slate-950 shadow-2xl border-4 border-slate-200 dark:border-slate-800 relative">
              
              {/* Notch */}
              <div className="w-24 h-4 bg-slate-900 rounded-full mx-auto mb-2" />

              {/* Screen Body */}
              <div className="bg-white rounded-[32px] overflow-hidden shadow-inner border border-slate-200 flex flex-col h-[520px]">
                
                {/* Profile Cover */}
                <div className="h-24 relative overflow-hidden bg-slate-900">
                  {sanitizeMediaUrl(tenant.coverUrl, 'image') && (
                    <img
                      src={sanitizeMediaUrl(tenant.coverUrl, 'image')}
                      alt=""
                      width={316}
                      height={96}
                      loading="eager"
                      fetchPriority="high"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/60" />
                </div>

                {/* Profile Avatar & Details */}
                <div className="px-4 relative -mt-10 text-center space-y-2">
                  <div className="relative inline-block">
                    <img
                      src={sanitizeMediaUrl(tenant.avatarUrl, 'image')}
                      alt={tenant.displayName}
                      width={64}
                      height={64}
                      loading="eager"
                      fetchPriority="high"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-md mx-auto bg-slate-100"
                    />
                    <span className="absolute bottom-0 end-0 w-4 h-4 rounded-full bg-gradient-to-tr from-pink-600 to-orange-500 text-white flex items-center justify-center text-[10px] shadow-xs">
                      ✓
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-sm text-slate-900 leading-tight">
                      {tenant.displayName}
                    </h3>
                    <p className="text-[11px] text-pink-700 font-semibold mt-0.5">
                      @{tenant.slug} · {isAr ? 'وكالة تسويق وبطاقات ذكية' : 'Digital Agency'}
                    </p>
                  </div>

                  {/* Quick Action Buttons (Save Contact + Share) */}
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      onClick={onOpenPublicPreview}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs transition cursor-pointer"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>{pickLang(lang, 'مشاركة', 'Share', 'Paylaş')}</span>
                    </button>

                    <button
                      onClick={onOpenPublicPreview}
                      className="px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-100 text-pink-700 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                    >
                      <Phone className="w-3 h-3 text-pink-700" />
                      <span>{pickLang(lang, 'حفظ الرقم', 'Save Contact', 'Kaydet')}</span>
                    </button>
                  </div>
                </div>

                {/* Smart Links List inside Phone */}
                <div className="flex-1 overflow-y-auto p-3 space-y-2 mt-2">
                  <span className="text-[10px] font-bold text-slate-600 block px-1 text-start">
                    {pickLang(lang, 'الروابط الذكية المباشرة:', 'Smart Direct Links:', 'Akıllı Bağlantılar:')}
                  </span>
                  
                  {tenant.links.map((link) => (
                    <div
                      key={link.id}
                      className="p-2.5 rounded-xl border border-slate-200 hover:border-pink-200 bg-white shadow-xs flex items-center justify-between text-xs transition"
                    >
                      <div className="flex items-center gap-2">
                        <span 
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ backgroundColor: link.color }}
                        >
                          <BrandIcon platform={link.platformKey} className="w-3.5 h-3.5 text-white" />
                        </span>
                        <span className="font-bold text-slate-800 truncate max-w-[160px] text-[11px]">
                          {link.title}
                        </span>
                      </div>
                      <ArrowRight className="w-3 h-3 text-slate-500 rtl:rotate-180" />
                    </div>
                  ))}
                </div>

                {/* Footer preview action */}
                <div className="p-2 border-t border-pink-100 bg-pink-50/40 text-center">
                  <button
                    onClick={onOpenPublicPreview}
                    className="text-[11px] font-bold text-pink-700 hover:text-pink-800 hover:underline flex items-center justify-center gap-1 w-full cursor-pointer"
                  >
                    <span>{pickLang(lang, 'فتح المعاينة بالحجم الكامل', 'Open Full Preview', 'Tam Önizlemeyi Aç')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

              </div>

            </div>
          </div>

        </div>
      </section>

      {/* 2. CORE FEATURES (Smart Links + Analytics + vCard) */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-3 max-w-2xl mx-auto mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-pink-50 dark:bg-pink-500/15 border border-pink-100 dark:border-pink-500/30 text-xs font-extrabold text-pink-700 dark:text-pink-400">
            {isAr ? 'بساطة وسرعة بدون أي تعقيد' : 'Pure Performance'}
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight">
            {isAr ? 'ركّز على الروابط وتحليل النتائج' : 'Focus on Links & Analytics'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {isAr 
              ? 'صممنا لك نظاماً خفيفاً وسريعاً جداً يمنحك أفضل تجربة لروابطك مع إحصائيات نقرات فورية.'
              : 'Engineered lightweight and fast for managing your bio links and tracking clicks in real-time.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Feature 1: Smart Links & Magic Detection */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 hover:border-pink-200 dark:hover:border-slate-700 transition space-y-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-pink-50 dark:bg-pink-500/15 border border-pink-100 dark:border-pink-500/30 flex items-center justify-center text-pink-600 dark:text-pink-400">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isAr ? '1. التعرف التلقائي على الروابط' : '1. Auto Platform Detection'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isAr
                ? 'فقط ضع رابط إنستغرام، واتساب، تيك توك، يوتيوب، أو سناب شات، وسيتعرف النظام عليه تلقائياً ويجلب الأيقونة واللون المعتمد.'
                : 'Paste any WhatsApp, Instagram, or TikTok link, and the system automatically matches the platform icon and color.'}
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs font-bold text-pink-700 dark:text-pink-400">
              <Check className="w-4 h-4 text-pink-600 dark:text-pink-400" />
              <span>{isAr ? 'ترتيب وإخفاء بنقرة زر' : 'Easy Drag & Reorder'}</span>
            </div>
          </div>

          {/* Feature 2: Real-time Analytics & Click Tracking */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-pink-200 dark:border-pink-500/35 transition space-y-4 shadow-md">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-pink-600 to-orange-500 flex items-center justify-center text-white shadow-sm">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isAr ? '2. إحصائيات النقرات والزيارات' : '2. Real-Time Click Analytics'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isAr
                ? 'شاهد بدقة عدد النقرات على كل رابط، ومعدل التحويل (CTR)، ومصادر الزيارات من إنستغرام أو واتساب أو تيك توك والأجهزة المستخدمة.'
                : 'Monitor real-time clicks on each link, CTR conversion rates, device breakdown, and incoming sources.'}
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs font-bold text-orange-600 dark:text-orange-400">
              <Check className="w-4 h-4 text-orange-500 dark:text-orange-400" />
              <span>{isAr ? 'تقارير يومية وشاملة' : 'Daily & Weekly Reports'}</span>
            </div>
          </div>

          {/* Feature 3: Native vCard & Mobile QR */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-800 hover:border-pink-200 dark:hover:border-slate-700 transition space-y-4 shadow-sm">
            <div className="w-11 h-11 rounded-xl bg-orange-50 dark:bg-orange-500/15 border border-orange-100 dark:border-orange-500/30 flex items-center justify-center text-orange-600 dark:text-orange-400">
              <Phone className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {isAr ? '3. حفظ الأرقام vCard ورمز QR' : '3. 1-Tap Contacts & QR Code'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {isAr
                ? 'بضغطة واحدة يحفظ العميل رقم هاتفك واسمك وصورتك في جهات اتصاله مباشرة دون كتابة يدوية، مع رمز QR للطباعة على كروتك.'
                : 'Save your complete contact profile directly to client phones with 1 tap, plus exportable vector QR code.'}
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{isAr ? 'متوافق مع آيفون وأندرويد' : 'Universal iOS & Android'}</span>
            </div>
          </div>

        </div>
      </section>

      {/* 2.5 NICHE TEMPLATES & SPECIALTIES GALLERY */}
      {templates.length > 0 && (
        <section id="templates" className="max-w-7xl mx-auto px-4 sm:px-6">
          <Suspense
            fallback={
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 min-h-[320px] animate-pulse" />
            }
          >
            <MasterTemplatesGallery
              mode="public"
              templates={templates}
              platformSettings={platformSettings}
              lang={lang}
              onUseForClient={(tpl) => {
                if (onSelectTemplate) {
                  onSelectTemplate(tpl.id);
                } else {
                  onGetStarted();
                }
              }}
            />
          </Suspense>
        </section>
      )}

      {/* 3. PRICING SECTION (USD PRIMARY + AUTOMATIC TRY CONVERSION) */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-3 max-w-2xl mx-auto mb-12">
          <span className="inline-block px-3 py-1 rounded-full bg-pink-50 dark:bg-pink-500/15 border border-pink-100 dark:border-pink-500/30 text-xs font-extrabold text-pink-700 dark:text-pink-400">
            {pickLang(lang, 'باقات مرنة تناسب طموحك', 'Affordable Plans', 'Esnek ve Şeffaf Paketler')}
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 dark:text-white tracking-tight">
            {pickLang(lang, 'ابدأ مجاناً، ورقِّ حسابك عندما تكبر', 'Start Free, Upgrade When You Grow', 'Ücretsiz Başla, İşini Büyüt')}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            {/* Billing Cycle Selector */}
            <div className="inline-flex items-center p-1 rounded-xl bg-white dark:bg-slate-900 border border-pink-100 dark:border-slate-700 text-xs font-bold shadow-xs">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap ${
                  billingCycle === 'monthly' ? 'bg-gradient-to-r from-pink-600 to-orange-500 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {pickLang(lang, 'دفع شهري', 'Monthly', 'Aylık')}
              </button>
              <button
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
                        {formattedPrice}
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

      {/* 4. FAQ ACCORDION */}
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
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-pink-50/40 dark:hover:bg-slate-800/70 transition text-start"
              >
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {pickLang(lang, faq.qAr, faq.qEn, faq.qTr)}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-600 dark:text-slate-400 transition-transform ${openFaq === idx ? 'rotate-180 text-pink-600 dark:text-pink-400' : ''}`} />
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

      {/* 5. BOTTOM CTA BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl p-8 sm:p-12 bg-gradient-to-br from-slate-900 via-slate-950 to-pink-950 border border-pink-900/30 text-white text-center space-y-6 shadow-xl">
          <div className="max-w-2xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
              {pickLang(lang, 'جاهز لإنشاء صفحتك الذكية خلال دقيقة؟', 'Ready to Create Your Smart Bio Page in 1 Minute?', '1 Dakikada Akıllı Sayfanızı Oluşturmaya Hazır mısınız?')}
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
              onClick={() => onGetStarted()}
              className="px-8 py-3.5 rounded-xl font-black text-xs text-white bg-gradient-to-r from-purple-700 via-rose-500 to-orange-400 hover:opacity-95 transition shadow-lg cursor-pointer"
            >
              {pickLang(lang, 'أنشئ صفحتك مجاناً الآن', 'Create Your Free Page Now', 'Hemen Ücretsiz Oluştur')}
            </button>
          </div>
        </div>
      </section>

    </div>
  );
};
