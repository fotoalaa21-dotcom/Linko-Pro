import { BusinessActivity, LayoutStyle, LinkItem, TemplateCategory } from '../types';
import { sanitizeMediaUrl } from '../utils/urlSecurity';

const safeImg = (url: string): string => sanitizeMediaUrl(url, 'image');

export const ALL_LAYOUT_STYLES: {
  id: LayoutStyle;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}[] = [
  { id: 'classic_list', labelAr: 'القائمة الكلاسيكية', labelEn: 'Classic List', descAr: 'ترتيب خطي نظيف وسريع', descEn: 'Clean vertical stack' },
  { id: 'bento_grid', labelAr: 'شبكة بينتو (2-Col)', labelEn: 'Bento Grid', descAr: 'مربعات متداخلة عصرية', descEn: '2-column modular tiles' },
  { id: 'glass_cards', labelAr: 'كروت زجاجية', labelEn: 'Glass Cards', descAr: 'شفافية ضبابية أنيقة', descEn: 'Frosted glassmorphism' },
  { id: 'neon_glow', labelAr: 'توهج النيون', labelEn: 'Neon Glow', descAr: 'إضاءة ساطعة وحيوية', descEn: 'Vibrant glowing frames' },
  { id: 'minimal_clean', labelAr: 'مينيمال صافي', labelEn: 'Minimal Clean', descAr: 'حواف حادة وبساطة فائقة', descEn: 'Crisp Swiss minimalism' },
  { id: 'arch_hero', labelAr: 'غلاف القوس المعماري', labelEn: 'Arch Hero', descAr: 'إطار علوي مقوّس وأنيق', descEn: 'Arched focal portrait' },
  { id: 'masonry_gallery', labelAr: 'معرض صور عمودين', labelEn: 'Masonry Gallery', descAr: 'شبكة بصرية لعرض الأعمال', descEn: '2-col visual portfolio' },
  { id: 'full_cover_hero', labelAr: 'غلاف كامل درامي', labelEn: 'Full Cover Hero', descAr: 'صورة غلاف ممتدة وتدرج عميق', descEn: 'Full-bleed dark scrim hero' },
  { id: 'serif_editorial', labelAr: 'تحريري كلاسيكي Serif', labelEn: 'Serif Editorial', descAr: 'خط مجلات فاخرة وفواصل رفيعة', descEn: 'Editorial serif typography' },
  { id: 'carousel_hero', labelAr: 'كاروسيل صور أفقي', labelEn: 'Carousel Hero', descAr: 'معرض صور متحرك مع فيديو', descEn: 'Swipeable showcase & media' },
  { id: 'retro_neon', labelAr: 'نيون ريترو سايبر', labelEn: 'Retro Neon', descAr: 'تباين ألعاب ونيون مزدوج', descEn: 'Bold cyber arcade frame' },
];

export const FREE_TEMPLATE_IDS: readonly string[] = [
  'real_estate',
  'creator',
  'gamer',
  'specialty_coffee',
  'travel_agency',
  'language_academy',
];

export function isTemplateFreeForPlan(templateId: string, index = 0, explicitIsFree?: boolean): boolean {
  if (typeof explicitIsFree === 'boolean') return explicitIsFree;
  if (FREE_TEMPLATE_IDS.includes(templateId)) return true;
  return index < 3 && FREE_TEMPLATE_IDS.length === 0;
}

export interface NicheTemplateMeta {
  bgCustom?: string;
  cardCustom?: string;
  textCustom?: string;
  fontVariant?: 'cairo' | 'serif' | 'mono';
  workingHours?: {
    labelAr?: string;
    labelEn?: string;
    daysAr: string;
    daysEn: string;
    openHour: number;
    closeHour: number;
    hoursText: string;
  };
  locationCard?: {
    titleAr: string;
    titleEn: string;
    addressAr: string;
    addressEn: string;
    mapsUrl: string;
  };
  eventDate?: string;
  eventVenue?: string;
  countdownDays?: number;
  rsvpLabel?: string;
  rsvpUrl?: string;
  galleryImages?: string[];
  youtubeVideoUrl?: string;
  youtubeEmbedId?: string;
  youtubeTitle?: string;
  audioTrack?: {
    title: string;
    artist: string;
    duration: string;
    platformLabel: string;
    externalUrl?: string;
  };
  concertDates?: { date: string; city: string; venue: string }[];
  fitnessPackages?: { title: string; price: string; note: string }[];
  beforeAfter?: { beforeLabel: string; afterLabel: string; beforeImg: string; afterImg: string };
  prayerSchedule?: { name: string; time: string }[];
  donationGoal?: { raised: string; target: string; percent: number };
}

export interface IndustryActivityTemplate {
  id: BusinessActivity | string;
  titleAr: string;
  titleEn: string;
  badgeAr: string;
  badgeEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category?: TemplateCategory;
  isPublished?: boolean;
  order?: number;
  isFree?: boolean;
  icon: string;
  accentColor: string;
  sampleName: string;
  sampleTagline: string;
  sampleBio: string;
  sampleAvatar: string;
  sampleCover: string;
  themeId: string;
  layoutStyle: LayoutStyle;
  specialBadge?: string;
  stats?: { labelAr: string; value: string }[];
  featuredItems?: {
    id: string;
    title: string;
    subtitle: string;
    price?: string;
    badge?: string;
    imageUrl: string;
    actionLabel: string;
    actionUrl: string;
  }[];
  quickActions: {
    labelAr: string;
    labelEn: string;
    icon: string;
    color: string;
    url: string;
  }[];
  sampleLinks: LinkItem[];
  meta?: NicheTemplateMeta;
}

export const INDUSTRY_ACTIVITY_TEMPLATES: IndustryActivityTemplate[] = [
  // 1. REAL ESTATE & TOURISM
  {
    id: 'real_estate',
    category: 'business',
    isPublished: true,
    order: 1,
    isFree: true,
    titleAr: 'عقارات واستثمار سياحي (Real Estate)',
    titleEn: 'Luxury Real Estate & Tourism',
    badgeAr: 'مجاني • مرخص عقارياً',
    badgeEn: 'Free • Licensed Broker',
    descriptionAr: 'قالب عريض بشبكة وحدات مميزة، أسعار العقارات، زر طلب جولة معاينة، وزر تحميل كاتالوج المشاريع PDF.',
    descriptionEn: 'Wide showcase with property cards, transparent pricing, inspection tour booking, and project PDF.',
    icon: 'Building2',
    accentColor: '#f59e0b',
    sampleName: 'المتحدة للاستثمار العقاري | Istanbul Properties',
    sampleTagline: 'شقق فاخرة، فلل على البوسفور، وفرص استثمارية مضمونة',
    sampleBio: 'مستشارك العقاري المعتمد في إسطنبول ومرسين وأنطاليا. نقدم استشارات قانونية مجانية وعروض مشاريع مضمونة.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1560250097-0b93528c311a?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'luxury-gold',
    layoutStyle: 'glass_cards',
    specialBadge: 'مشاريع حكومية مضمونة Emlak Konut',
    stats: [
      { labelAr: 'مشاريع جاهزة', value: '+45' },
      { labelAr: 'عملاء راضون', value: '1,200+' },
      { labelAr: 'جنسيات مستفيدة', value: '32 دولة' }
    ],
    featuredItems: [
      {
        id: 'prop-1',
        title: 'فيلا مستقلة إطلالة بوسفور في ساريير',
        subtitle: '5 غرف نوم + مسبح خاص وحديقة 600 م',
        price: '520,000 $',
        badge: 'مناسب للجنسية',
        imageUrl: safeImg('https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'طلب فيديو المعاينة عبر واتساب',
        actionUrl: 'https://wa.me/905000000000?text=أرغب%20في%20معاينة%20فيلا%20ساريير'
      },
      {
        id: 'prop-2',
        title: 'شقة 3+1 مجمع سكني في باشاك شهير',
        subtitle: 'قرب محطة المترو والمدينة الطبية',
        price: '120,000 $',
        badge: 'عائد تأجيري عالي',
        imageUrl: safeImg('https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'استفسر عن خطة التقسيط',
        actionUrl: 'https://wa.me/905000000000?text=أرغب%20في%20شقة%20باشاك%20شهير'
      }
    ],
    quickActions: [
      {
        labelAr: 'طلب استشارة عقارية فورية',
        labelEn: 'Instant Real Estate WhatsApp',
        icon: 'whatsapp',
        color: '#25D366',
        url: 'https://wa.me/905000000000?text=مرحباً،%20أريد%20استشارة%20عقارية%20في%20إسطنبول'
      },
      {
        labelAr: 'موقع مكتبنا الرئيسي (إسطنبول)',
        labelEn: 'Visit Our Istanbul Office',
        icon: 'map',
        color: '#EA4335',
        url: 'https://maps.google.com'
      }
    ],
    sampleLinks: [
      {
        id: 're-1',
        platformKey: 'whatsapp',
        title: 'محادثة مباشرة مع المستشار العقاري المناوب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'متاح الآن',
        isActive: true,
        clicks: 3410
      },
      {
        id: 're-2',
        platformKey: 'custom',
        title: 'تحميل كاتالوج المشاريع والأسعار لشهر 2026 (PDF)',
        url: 'https://linko.alaareklam.com',
        iconName: 'FileText',
        color: '#f59e0b',
        badge: 'PDF',
        isActive: true,
        clicks: 2180
      },
      {
        id: 're-3',
        platformKey: 'youtube',
        title: 'شاهد جولاتنا الميدانية بالفيديو للشقق والفلل',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        badge: 'فيديو',
        isActive: true,
        clicks: 1890
      },
      {
        id: 're-4',
        platformKey: 'phone',
        title: 'اتصال هاتفي مباشر بمكتب المبيعات',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#0284C7',
        isActive: true,
        clicks: 940
      }
    ]
  },

  // 2. CLINIC & MEDICAL CARE
  {
    id: 'medical',
    category: 'business',
    isPublished: true,
    order: 2,
    titleAr: 'عيادات وأطباء وتجميل (Medical & Dental Clinic)',
    titleEn: 'Aesthetic Clinic & Dental Center',
    badgeAr: 'ترخيص طبي معتمد',
    badgeEn: 'Licensed Clinic',
    descriptionAr: 'مظهر سريري نقي وموثوق؛ كروت العمليات، أوقات العمل، زر حجز موعد كشف، وخريطة الموقع GPS.',
    descriptionEn: 'Sterile & reliable medical layout with service cards, operating hours, and 1-click appointment booking.',
    icon: 'Stethoscope',
    accentColor: '#0284c7',
    sampleName: 'مركز إيليت التخصصي للأسنان والتجميل | Elite Dental',
    sampleTagline: 'ابتسامة هوليوود، زراعة الأسنان، وأحدث تقنيات الليزر في إسطنبول',
    sampleBio: 'نخبة من كبار أطباء وجراحي الأسنان في تركيا. نضمن لك رعاية طبية متكاملة مع توفير الترجمة والاستقبال من المطار للمرضى الدوليين.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1629909613654-28e377c37b09?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'medical-clinic',
    layoutStyle: 'glass_cards',
    specialBadge: 'استقبال الحالات وحجز المواعيد متاح اليوم',
    stats: [
      { labelAr: 'عملية ناجحة', value: '+12,000' },
      { labelAr: 'سنوات خبرة', value: '16 عام' },
      { labelAr: 'تقييم المرضى', value: '4.9 / 5' }
    ],
    featuredItems: [
      {
        id: 'med-1',
        title: 'ابتسامة هوليوود (E-Max الفاخر)',
        subtitle: 'عدسات ألمانية مقاومة للتصبغات مع ضمان 10 سنوات',
        price: '18,000 TRY',
        badge: 'الأكثر طلباً',
        imageUrl: safeImg('https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'احجز استشارة وفحص مجاني',
        actionUrl: 'https://wa.me/905000000000?text=أريد%20استشارة%20ابتسامة%20هوليوود'
      },
      {
        id: 'med-2',
        title: 'زراعة الأسنان الفورية بدون ألم',
        subtitle: 'زرعات سويسرية معتمدة بتقنية الليزر في جلسة واحدة',
        price: '8,500 TRY',
        badge: 'ضمان مدى الحياة',
        imageUrl: safeImg('https://images.unsplash.com/photo-1606811841689-23dfddce3e95?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'تحدث مع الطبيب عبر واتساب',
        actionUrl: 'https://wa.me/905000000000?text=أريد%20معلومات%20عن%20زراعة%20الأسنان'
      }
    ],
    quickActions: [
      {
        labelAr: 'حجز موعد عيادة فوري',
        labelEn: 'Book Clinic Appointment',
        icon: 'whatsapp',
        color: '#25D366',
        url: 'https://wa.me/905000000000?text=مرحباً،%20أريد%20حجز%20موعد%20كشف'
      },
      {
        labelAr: 'موقع العيادة (Google Maps)',
        labelEn: 'Clinic GPS Location',
        icon: 'map',
        color: '#EA4335',
        url: 'https://maps.google.com'
      }
    ],
    sampleLinks: [
      {
        id: 'med-l1',
        platformKey: 'whatsapp',
        title: 'حجز كشف واستشارة طبية فورية عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'كشفية مجانية',
        isActive: true,
        clicks: 4890
      },
      {
        id: 'med-l2',
        platformKey: 'instagram',
        title: 'شاهد نتائج الحالات الحقيقية قبل وبعد',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        badge: 'قبل وبعد',
        isActive: true,
        clicks: 3120
      },
      {
        id: 'med-l3',
        platformKey: 'phone',
        title: 'الاتصال المباشر بالاستقبال والطوارئ',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#0284C7',
        isActive: true,
        clicks: 1420
      },
      {
        id: 'med-l4',
        platformKey: 'map',
        title: 'الوصول إلى فرع العيادة عبر خرائط غوغل',
        url: 'https://maps.google.com',
        iconName: 'MapPin',
        color: '#10b981',
        isActive: true,
        clicks: 980
      }
    ]
  },

  // 3. RESTAURANT & CAFE MENU
  {
    id: 'restaurant',
    category: 'business',
    isPublished: true,
    order: 3,
    titleAr: 'مطاعم وكافيهات ومنيو رقمي (Restaurant & Cafe)',
    titleEn: 'Digital Restaurant Menu & Delivery',
    badgeAr: 'مفتوح الآن للطلبات',
    badgeEn: 'Open Now for Orders',
    descriptionAr: 'قالب شهي يعرض الأطباق الأكثر مبيعاً بالصور والأسعار، زر المنيو الكامل PDF، وزر طلب دليفري سريع.',
    descriptionEn: 'Mouthwatering menu layout with best sellers, prices, PDF menu, and 1-tap WhatsApp delivery.',
    icon: 'UtensilsCrossed',
    accentColor: '#e11d48',
    sampleName: 'مطعم ومشاوي بيت البركة | Baraka Grill',
    sampleTagline: 'أشهى المشاوي الشامية والوجبات الشرقية والغربية في قلب إسطنبول',
    sampleBio: 'أصالة الطعم الحلبي الدمشقي. نستخدم أجود أنواع اللحوم الطازجة يومياً. متاح صالة عائلية فاخرة وخدمة توصيل سريعة لجميع المناطق.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1544025162-d76694265947?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'restaurant-style',
    layoutStyle: 'glass_cards',
    specialBadge: 'توصيل سريع ساخن في أقل من 35 دقيقة',
    stats: [
      { labelAr: 'ساعات العمل', value: '11:00 - 02:00' },
      { labelAr: 'أطباق يومية', value: '+60 صنف' },
      { labelAr: 'اللحم', value: '100% طازج' }
    ],
    featuredItems: [
      {
        id: 'rest-1',
        title: 'وجبة مشكل مشاوي حلبية عائلية',
        subtitle: 'شقف غنم، كباب، شيش طاووق مع الخبز المحمص والمقبلات',
        price: '490 TRY',
        badge: 'الأكثر طلباً',
        imageUrl: safeImg('https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'اطلب الوجبة الآن عبر واتساب',
        actionUrl: 'https://wa.me/905000000000?text=أريد%20طلب%20وجبة%20مشكل%20مشاوي'
      },
      {
        id: 'rest-2',
        title: 'برغر كرسبي دجاج دبل مع صوص الجبن',
        subtitle: 'مع بطاطا مقرمشة ومشروب بارد',
        price: '195 TRY',
        badge: 'كومبو وجبة',
        imageUrl: safeImg('https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'طلب دليفري سريع',
        actionUrl: 'https://wa.me/905000000000?text=أريد%20طلب%20برغر%20كرسبي'
      }
    ],
    quickActions: [
      {
        labelAr: 'طلب دليفري وتوصيل سريع',
        labelEn: 'Fast WhatsApp Delivery',
        icon: 'whatsapp',
        color: '#25D366',
        url: 'https://wa.me/905000000000?text=مرحباً،%20أريد%20طلب%20وجبة%20دليفري'
      },
      {
        labelAr: 'موقع المطعم (خرائط غوغل)',
        labelEn: 'Restaurant Location GPS',
        icon: 'map',
        color: '#EA4335',
        url: 'https://maps.google.com'
      }
    ],
    sampleLinks: [
      {
        id: 'rest-l1',
        platformKey: 'custom',
        title: 'تصفح قائمة الطعام والمنيو الكامل بالأسعار (PDF)',
        url: 'https://linko.alaareklam.com',
        iconName: 'BookOpen',
        color: '#e11d48',
        badge: 'المنيو',
        isActive: true,
        clicks: 8420
      },
      {
        id: 'rest-l2',
        platformKey: 'whatsapp',
        title: 'طلب دليفري مباشر وإرسال اللوكيشن عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'دليفري فوري',
        isActive: true,
        clicks: 6510
      },
      {
        id: 'rest-l3',
        platformKey: 'instagram',
        title: 'تابع يومياتنا وعروض الشيف على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 3820
      },
      {
        id: 'rest-l4',
        platformKey: 'map',
        title: 'حجز طاولة عائلية والموقع عبر الخرائط',
        url: 'https://maps.google.com',
        iconName: 'MapPin',
        color: '#f59e0b',
        isActive: true,
        clicks: 2150
      }
    ]
  },

  // 4. CREATOR & INFLUENCER BENTO
  {
    id: 'creator',
    category: 'creative',
    isPublished: true,
    order: 4,
    isFree: true,
    titleAr: 'صناع محتوى ومؤثرين (Creator Bento Grid)',
    titleEn: 'Social Media Creator Bento Grid',
    badgeAr: 'مجاني • شبكة بينتو',
    badgeEn: 'Free • Viral Bento',
    descriptionAr: 'شبكة بينتو عصرية متداخلة بأشكال هندسية، إحصائيات المتابعين، زر الرعايات، وأبرز الروابط.',
    descriptionEn: 'High-energy Bento grid with follower counters, video highlights, and brand partnership CTA.',
    icon: 'Sparkles',
    accentColor: '#8b5cf6',
    sampleName: 'عمر فلوغز | Omar Vlogs',
    sampleTagline: 'صانع محتوى تجارب، سفر، وتكنولوجيا في تركيا والعالم',
    sampleBio: 'أشارككم أمتع المغامرات وأفضل الأماكن السياحية والمطاعم. للتعاون التجاري والإعلانات الرسمية تواصل عبر الرابط أدناه.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'neon-cyber',
    layoutStyle: 'bento_grid',
    specialBadge: 'أكثر من 2 مليون مشاهدة شهرية',
    stats: [
      { labelAr: 'تيك توك', value: '1.4M' },
      { labelAr: 'إنستغرام', value: '520K' },
      { labelAr: 'يوتيوب', value: '310K' }
    ],
    quickActions: [
      {
        labelAr: 'طلب رعاية إعلانية (Business)',
        labelEn: 'Brand Sponsorships',
        icon: 'whatsapp',
        color: '#8b5cf6',
        url: 'https://wa.me/905000000000?text=استفسار%20بخصوص%20رعاية%20إعلانية'
      }
    ],
    sampleLinks: [
      {
        id: 'cr-1',
        platformKey: 'youtube',
        title: 'أحدث فلوغ نزل على يوتيوب: جولة سرية في إسطنبول',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        badge: 'جديد',
        isActive: true,
        clicks: 9410
      },
      {
        id: 'cr-2',
        platformKey: 'tiktok',
        title: 'تيك توك الرسمي (يوميات ومقاطع قصيرة)',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#000000',
        badge: '1.4M',
        isActive: true,
        clicks: 7210
      },
      {
        id: 'cr-3',
        platformKey: 'instagram',
        title: 'إنستغرام (ستوريات حية وتغطيات)',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 5890
      },
      {
        id: 'cr-4',
        platformKey: 'telegram',
        title: 'قناة التيلغرام للعروض والخصومات الحصرية',
        url: 'https://t.me',
        iconName: 'Brand',
        color: '#229ED9',
        badge: 'VIP',
        isActive: true,
        clicks: 3410
      }
    ]
  },

  // 5. LUXURY BOUTIQUE & E-COMMERCE
  {
    id: 'ecommerce',
    category: 'business',
    isPublished: true,
    order: 5,
    titleAr: 'متاجر وأزياء ومجوهرات (Luxury Boutique)',
    titleEn: 'Haute Couture & Luxury Store',
    badgeAr: 'مجوهرات وأزياء فاخرة',
    badgeEn: 'Fine Jewelry & Fashion',
    descriptionAr: 'تصميم أسود وذهبي إمبراطوري مخصص لبيوت الأزياء والمجوهرات والعطور مع كروت المنتجات وزر الشراء.',
    descriptionEn: 'Imperial black & gold aesthetic tailored for jewelry, perfumes, and fashion houses.',
    icon: 'Crown',
    accentColor: '#d4af37',
    sampleName: 'دار السلطانة للأزياء والمجوهرات | Sultana Boutique',
    sampleTagline: 'قطع ذهبية راقية، فساتين هوت كوتور، وعطور شرقية نادرة',
    sampleBio: 'فخامة التصميم ودقة التفاصيل الحرفية. شحن آمن ومؤمن لكافة دول الخليج والعالم، مع ضمان الجودة والأصالة.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'fashion-style',
    layoutStyle: 'glass_cards',
    specialBadge: 'شحن سريع ومجاني للطلبات فوق 100 $',
    stats: [
      { labelAr: 'قطع حصرية', value: 'Handmade' },
      { labelAr: 'ذهب عيار', value: '18K / 21K' },
      { labelAr: 'شحن آمن', value: 'DHL Express' }
    ],
    featuredItems: [
      {
        id: 'ecom-1',
        title: 'سوار ذهب إمبراطوري مرصع بأحجار الزمرد',
        subtitle: 'تصميم عثماني أصيل مشغول يدوياً عيار 21',
        price: '420 $',
        badge: 'قطعة وحيدة',
        imageUrl: safeImg('https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'طلب وحجز القطعة عبر واتساب',
        actionUrl: 'https://wa.me/905000000000?text=أريد%20شراء%20سوار%20الذهب'
      },
      {
        id: 'ecom-2',
        title: 'عطر مسك الغزال الملكي المعتق',
        subtitle: 'ثبات فواح يدوم لأكثر من 48 ساعة في قنينة كريستال',
        price: '65 $',
        badge: 'الأكثر مبيعاً',
        imageUrl: safeImg('https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=600&auto=format&fm=webp&fit=crop&q=80'),
        actionLabel: 'اطلب العطر الآن',
        actionUrl: 'https://wa.me/905000000000?text=أريد%20طلب%20عطر%20مسك%20الغزال'
      }
    ],
    quickActions: [
      {
        labelAr: 'طلب فوري ومساعدة بالمقاسات',
        labelEn: 'Instant WhatsApp Order',
        icon: 'whatsapp',
        color: '#25D366',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'ec-1',
        platformKey: 'store',
        title: 'تصفح المتجر الإلكتروني وشراء الكولكشن الجديد',
        url: 'https://sultana.com',
        iconName: 'ShoppingBag',
        color: '#d4af37',
        badge: 'تسوق الآن',
        isActive: true,
        clicks: 5210
      },
      {
        id: 'ec-2',
        platformKey: 'instagram',
        title: 'حسابنا على إنستغرام لمشاهدة جلسات التصوير',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 4120
      },
      {
        id: 'ec-3',
        platformKey: 'whatsapp',
        title: 'طلب تفصيل فستان خاص وحجز موعد البروفة',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        isActive: true,
        clicks: 2980
      },
      {
        id: 'ec-4',
        platformKey: 'tiktok',
        title: 'مقاطع كواليس الأزياء والمجوهرات على تيك توك',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#0f172a',
        isActive: true,
        clicks: 1640
      }
    ]
  },

  // 6. CORPORATE & ADVERTISING AGENCY
  {
    id: 'agency',
    category: 'business',
    isPublished: true,
    order: 6,
    titleAr: 'شركات ووكالات إعلانات (Alaa Reklam Agency)',
    titleEn: 'Creative Agency & Media Production',
    badgeAr: 'خدمات رقمية متكاملة',
    badgeEn: 'Full Media Agency',
    descriptionAr: 'قالب وكالات التسويق والإنتاج المرئي؛ سابقة الأعمال، باقات التصوير، طلب عرض سعر، وحفظ كرت الاتصال.',
    descriptionEn: 'High-end agency showcase with media portfolios, marketing packages, quote request, and vCard.',
    icon: 'Briefcase',
    accentColor: '#db2777',
    sampleName: 'الوكالة الرقمية الإبداعية | Alaa Reklam',
    sampleTagline: 'إنتاج إعلامي، حملات تسويقية، وبرمجة المنصات الذكية في تركيا',
    sampleBio: 'نصنع هويات بصرية لا تُنسى ونقود حملاتك التسويقية لتحقيق أعلى مبيعات. فريق محترف بأحدث معدات التصوير السينمائي.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'instagram-vibe',
    layoutStyle: 'glass_cards',
    specialBadge: 'أكثر من 50 مليون وصول إعلاني لعملائنا',
    stats: [
      { labelAr: 'مشاريع منفذة', value: '+350' },
      { labelAr: 'سنوات خبرة', value: '8 سنوات' },
      { labelAr: 'معدات التصوير', value: 'Cinema 4K' }
    ],
    quickActions: [
      {
        labelAr: 'طلب عرض سعر فوري (Quote)',
        labelEn: 'Request a Quote WhatsApp',
        icon: 'whatsapp',
        color: '#25D366',
        url: 'https://wa.me/905000000000?text=أرغب%20في%20طلب%20عرض%20سعر%20تسويقي'
      }
    ],
    sampleLinks: [
      {
        id: 'ag-1',
        platformKey: 'whatsapp',
        title: 'محادثة مباشرة واستشارات فورية عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'خدمة 24/7',
        isActive: true,
        clicks: 7420
      },
      {
        id: 'ag-2',
        platformKey: 'instagram',
        title: 'حسابنا الرسمي على إنستغرام (تغطيات وكواليس العمل)',
        url: 'https://instagram.com/alaareklam',
        iconName: 'Brand',
        color: '#E4405F',
        badge: 'أعمالنا',
        isActive: true,
        clicks: 5310
      },
      {
        id: 'ag-3',
        platformKey: 'youtube',
        title: 'معرض أعمالنا والإنتاج الوثائقي والإعلاني على يوتيوب',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        badge: 'فيديو 4K',
        isActive: true,
        clicks: 4120
      },
      {
        id: 'ag-4',
        platformKey: 'store',
        title: 'تصفح باقات إدارة السوشيال ميديا والتصوير الاحترافي',
        url: 'https://alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#8b5cf6',
        badge: 'باقاتنا',
        isActive: true,
        clicks: 2950
      }
    ]
  },

  // ============================================================================
  // 20 NEW NICHE TEMPLATES (7 -> 26)
  // ============================================================================

  // 7. GAMER & STREAMER (FREE SLOT #3)
  {
    id: 'gamer',
    category: 'tech',
    isPublished: true,
    order: 7,
    isFree: true,
    titleAr: 'صناع ألعاب وبث مباشر (Gamer & Streamer)',
    titleEn: 'Gamer & Live Streamer',
    badgeAr: 'مجاني • نيون ريترو',
    badgeEn: 'Free • Retro Neon',
    descriptionAr: 'خلفية بنفسجية نيون، غلاف كبير بألوان سايبر، خط عريض، وأزرار Twitch وYouTube وDiscord وSteam.',
    descriptionEn: 'Purple & neon arcade backdrop, wide gaming cover hero, bold typography, and Twitch/YouTube/Discord/Steam links.',
    icon: 'Gamepad2',
    accentColor: '#a855f7',
    sampleName: 'تاركوف برو | TarekGG Live',
    sampleTagline: 'بثوث يومية FPS، مراجعات عتاد، وبطولات Esports مباشرة',
    sampleBio: 'ستريمر وصانع محتوى ألعاب. انضم لسيرفر الديسكورد الرسمي للعب المشترك ومتابعة جدول البثوث الأسبوعي.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1566577739112-5180d4bf9390?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'neon-cyber',
    layoutStyle: 'retro_neon',
    specialBadge: 'LIVE STREAM 21:00 UTC+3',
    stats: [
      { labelAr: 'Twitch', value: '185K' },
      { labelAr: 'Discord', value: '24K' },
      { labelAr: 'YouTube', value: '420K' }
    ],
    quickActions: [
      {
        labelAr: 'دخول سيرفر Discord',
        labelEn: 'Join Discord Server',
        icon: 'custom',
        color: '#5865F2',
        url: 'https://discord.com'
      },
      {
        labelAr: 'مشاهدة البث المباشر Twitch',
        labelEn: 'Watch Live on Twitch',
        icon: 'youtube',
        color: '#9146FF',
        url: 'https://twitch.tv'
      }
    ],
    sampleLinks: [
      {
        id: 'gm-1',
        platformKey: 'custom',
        title: 'البث المباشر اليومي على Twitch • Live Now',
        url: 'https://twitch.tv',
        iconName: 'Tv',
        color: '#9146FF',
        badge: 'LIVE',
        isActive: true,
        isPinned: true,
        clicks: 6420
      },
      {
        id: 'gm-2',
        platformKey: 'youtube',
        title: 'قناة اليوتيوب الرئيسية — ملخصات ومراجعات 4K',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        badge: '420K',
        isActive: true,
        clicks: 5180
      },
      {
        id: 'gm-3',
        platformKey: 'custom',
        title: 'سيرفر مجتمع اللاعبين الرسمي على Discord',
        url: 'https://discord.com',
        iconName: 'MessageCircle',
        color: '#5865F2',
        badge: 'مجتمع 24/7',
        isActive: true,
        clicks: 4210
      },
      {
        id: 'gm-4',
        platformKey: 'store',
        title: 'حسابي وقائمة العتاد على Steam Store',
        url: 'https://store.steampowered.com',
        iconName: 'Gamepad2',
        color: '#1b2838',
        badge: 'Steam',
        isActive: true,
        clicks: 1980
      },
      {
        id: 'gm-5',
        platformKey: 'tiktok',
        title: 'مقاطع كليبات حماسية يومية على TikTok',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#ec4899',
        isActive: true,
        clicks: 2890
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(155deg, #160a2c 0%, #240b4c 50%, #09061a 100%)',
      cardCustom: 'rgba(139, 92, 246, 0.16)',
      textCustom: '#f8fafc',
      fontVariant: 'cairo'
    }
  },

  // 8. WEDDING & RSVP INVITATION
  {
    id: 'wedding',
    category: 'events_faith',
    isPublished: true,
    order: 8,
    titleAr: 'دعوات زفاف ومناسبات (Wedding & RSVP)',
    titleEn: 'Wedding Invitation & RSVP',
    badgeAr: 'قوس كلاسيكي فاخر',
    badgeEn: 'Arch Editorial Wedding',
    descriptionAr: 'تصميم كحلي وكريمي، صورة غلاف بشكل قوس أنيق، خط Serif، عدّاد تنازلي لليوم، تأكيد الحضور RSVP، والمكان.',
    descriptionEn: 'Navy & cream palette with architectural arch cover portrait, serif typography, day countdown, RSVP, and venue details.',
    icon: 'HeartHandshake',
    accentColor: '#1e3a5f',
    sampleName: 'كريم وليلى | Karim & Layla',
    sampleTagline: 'يسعدنا مشاركتكم فرحتنا بحفل زفافنا السعيد',
    sampleBio: 'ندعوكم لحضور حفل زفافنا في قاعة قصر البوسفور، مع أطيب الأماني بقضاء أمسية مليئة بالفرح والبهجة.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1519741497674-611481863552?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'elegant-business',
    layoutStyle: 'arch_hero',
    specialBadge: '18 October 2026 • Istanbul',
    quickActions: [
      {
        labelAr: 'تأكيد الحضور (RSVP)',
        labelEn: 'Confirm RSVP Attendance',
        icon: 'whatsapp',
        color: '#1e3a5f',
        url: 'https://wa.me/905000000000?text=أؤكد%20حضوري%20لحفل%20الزفاف'
      },
      {
        labelAr: 'موقع القاعة GPS',
        labelEn: 'Venue Map Location',
        icon: 'map',
        color: '#b48a5a',
        url: 'https://maps.google.com'
      }
    ],
    sampleLinks: [
      {
        id: 'wd-1',
        platformKey: 'whatsapp',
        title: 'تأكيد الحضور وتحديد عدد المرافقين (RSVP)',
        url: 'https://wa.me/905000000000?text=RSVP',
        iconName: 'CheckCircle',
        color: '#1e3a5f',
        badge: 'RSVP',
        isActive: true,
        isPinned: true,
        clicks: 640
      },
      {
        id: 'wd-2',
        platformKey: 'map',
        title: 'موقع قاعة قصر البوسفور — خرائط غوغل',
        url: 'https://maps.google.com',
        iconName: 'MapPin',
        color: '#b48a5a',
        badge: '19:30',
        isActive: true,
        clicks: 520
      },
      {
        id: 'wd-3',
        platformKey: 'calendly',
        title: 'حفظ موعد الحفل في تقويم الهاتف',
        url: 'https://calendar.google.com',
        iconName: 'Calendar',
        color: '#0f172a',
        isActive: true,
        clicks: 380
      },
      {
        id: 'wd-4',
        platformKey: 'custom',
        title: 'ألبوم الصور ومشاركة لقطات الحفل',
        url: 'https://unsplash.com',
        iconName: 'Camera',
        color: '#64748b',
        isActive: true,
        clicks: 290
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #faf6ee 0%, #f1eadb 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.92)',
      textCustom: '#172554',
      fontVariant: 'serif',
      eventDate: '2026-10-18 • 19:30',
      eventVenue: 'قاعة قصر البوسفور، بشكتاش — إسطنبول',
      countdownDays: 42,
      rsvpLabel: 'تأكيد الحضور الآن RSVP',
      rsvpUrl: 'https://wa.me/905000000000?text=RSVP'
    }
  },

  // 9. PHOTOGRAPHY PORTFOLIO (MASONRY)
  {
    id: 'photography',
    category: 'creative',
    isPublished: true,
    order: 9,
    titleAr: 'مصور فوتوغرافي ومعرض أعمال (Photography)',
    titleEn: 'Photographer & Print Portfolio',
    badgeAr: 'أبيض وأسود • شبكة صور',
    badgeEn: 'Monochrome Masonry',
    descriptionAr: 'تصميم أبيض وأسود، اسم المصور بخط Serif ضخم، صورة دائرية، شبكة صور عمودين مع روابط المتجر والطباعة.',
    descriptionEn: 'Stark monochrome aesthetic, oversized serif title, circular avatar, 2-column masonry gallery & print shop.',
    icon: 'Camera',
    accentColor: '#18181b',
    sampleName: 'طارق منصور | Tarek Studio',
    sampleTagline: 'تصوير معماري، بورتريه فني، ومعرض مطبوعات محدودة',
    sampleBio: 'مصور وثائقي ومعماري مقيم في إسطنبول. ألتقط القصص الصامتة في الضوء والظل، مع إتاحة حجز الجلسات وشراء اللوحات المطبوعة.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1452587925148-ce544e77e70d?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'photographer',
    layoutStyle: 'masonry_gallery',
    specialBadge: 'Exhibition 2026 • Fine Art Prints',
    quickActions: [
      {
        labelAr: 'حجز جلسة تصوير',
        labelEn: 'Book a Shoot',
        icon: 'whatsapp',
        color: '#18181b',
        url: 'https://wa.me/905000000000?text=حجز%20جلسة%20تصوير'
      }
    ],
    sampleLinks: [
      {
        id: 'ph-1',
        platformKey: 'store',
        title: 'متجري — لوحات مطبوعة بإصدار محدود',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#18181b',
        badge: 'طباعة فنية',
        isActive: true,
        isPinned: true,
        clicks: 2430
      },
      {
        id: 'ph-2',
        platformKey: 'custom',
        title: 'معرض الأعمال الكامل • Portfolio Archive',
        url: 'https://unsplash.com',
        iconName: 'Image',
        color: '#3f3f46',
        badge: '+120 صورة',
        isActive: true,
        clicks: 1940
      },
      {
        id: 'ph-3',
        platformKey: 'whatsapp',
        title: 'حجز جلسة تصوير تجارية أو بورتريه',
        url: 'https://wa.me/905000000000',
        iconName: 'Camera',
        color: '#09090b',
        isActive: true,
        clicks: 1120
      },
      {
        id: 'ph-4',
        platformKey: 'instagram',
        title: 'يوميات العدسة على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#27272a',
        isActive: true,
        clicks: 1650
      }
    ],
    meta: {
      bgCustom: '#fafafa',
      cardCustom: '#ffffff',
      textCustom: '#09090b',
      fontVariant: 'serif',
      galleryImages: [
        safeImg('https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1493863641943-9b68992a8d07?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1508921912186-1d1a45ebb3c1?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=500&auto=format&fm=webp&fit=crop&q=80'),
      ]
    }
  },

  // 10. BEAUTY CREATOR (CAROUSEL + YOUTUBE)
  {
    id: 'beauty_creator',
    category: 'lifestyle',
    isPublished: true,
    order: 10,
    titleAr: 'صانعة محتوى تجميل وعناية (Beauty Creator)',
    titleEn: 'Beauty & Skincare Creator',
    badgeAr: 'كاروسيل صور + فيديو',
    badgeEn: 'Carousel + YouTube',
    descriptionAr: 'تدرج أخضر مائي وبنفسجي داكن، كاروسيل صور منتجات، قائمة روابط خطية أنيقة، وبطاقة فيديو YouTube.',
    descriptionEn: 'Teal & deep plum palette, horizontal lookbook carousel, sleek linear links, and featured YouTube video.',
    icon: 'Sparkles',
    accentColor: '#14b8a6',
    sampleName: 'نور بيوتي | Noor Glow',
    sampleTagline: 'روتين العناية بالبشرة، مراجعات المكياج، وإطلالات يومية',
    sampleBio: 'خبيرة عناية بالبشرة وميك آب أرتست. تجدين هنا روابط المنتجات المفضلة وأكواد الخصم الحصرية وأحدث فيديو على يوتيوب.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'beauty-center',
    layoutStyle: 'carousel_hero',
    specialBadge: 'كود خصم 20%: NOOR20',
    quickActions: [
      {
        labelAr: 'تواصل لإعلانات التجميل',
        labelEn: 'PR & Brand Collab',
        icon: 'whatsapp',
        color: '#14b8a6',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'bt-1',
        platformKey: 'store',
        title: 'قائمة منتجات العناية المفضلة لشهر 2026',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#14b8a6',
        badge: 'كود خصم',
        isActive: true,
        isPinned: true,
        clicks: 4320
      },
      {
        id: 'bt-2',
        platformKey: 'youtube',
        title: 'يوتيوب: روتيني الصباحي للبشرة الزجاجية',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        badge: '12:40 دقيقة',
        isActive: true,
        clicks: 3890
      },
      {
        id: 'bt-3',
        platformKey: 'instagram',
        title: 'ريلز التجميل اليومية على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 2940
      },
      {
        id: 'bt-4',
        platformKey: 'tiktok',
        title: 'اختبار المنتجات السريع على TikTok',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#7e22ce',
        isActive: true,
        clicks: 2510
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(155deg, #0d3b3e 0%, #2e1047 65%, #160925 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.12)',
      textCustom: '#f0fdfa',
      galleryImages: [
        safeImg('https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=500&auto=format&fm=webp&fit=crop&q=80'),
      ],
      youtubeVideoUrl: 'https://youtube.com',
      youtubeTitle: 'فيديو جديد: أفضل 5 سيرومات نضارة لعام 2026'
    }
  },

  // 11. MUSICIAN & ARTIST (MINI PLAYER + CONCERTS)
  {
    id: 'musician',
    category: 'creative',
    isPublished: true,
    order: 11,
    titleAr: 'موسيقي وفنان ألبومات (Musician & Artist)',
    titleEn: 'Musician, Albums & Tour Dates',
    badgeAr: 'مشغّل مصغّر + حفلات',
    badgeEn: 'Mini Player + Tour',
    descriptionAr: 'غلاف ألبوم كامل، مشغّل صوتي مصغّر، روابط Spotify وApple Music وSoundCloud، وجدول مواعيد الحفلات.',
    descriptionEn: 'Full-cover album showcase with interactive mini track preview, streaming links, and live concert schedule.',
    icon: 'Music',
    accentColor: '#1db954',
    sampleName: 'زياد سليم | Ziad Sound',
    sampleTagline: 'ملحن ومغني — ألبوم "صدى الليل" متاح الآن',
    sampleBio: 'موسيقى معاصرة تمزج الآلات الشرقية بالإيقاعات الإلكترونية. استمع للألبوم الجديد واحجز تذاكر جولة الخريف.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'tech-dark',
    layoutStyle: 'full_cover_hero',
    specialBadge: 'New Album Out Now',
    quickActions: [
      {
        labelAr: 'استمع عبر Spotify',
        labelEn: 'Listen on Spotify',
        icon: 'spotify',
        color: '#1DB954',
        url: 'https://open.spotify.com'
      }
    ],
    sampleLinks: [
      {
        id: 'ms-1',
        platformKey: 'spotify',
        title: 'استمع لألبوم "صدى الليل" على Spotify',
        url: 'https://open.spotify.com',
        iconName: 'Brand',
        color: '#1DB954',
        badge: 'جديد',
        isActive: true,
        isPinned: true,
        clicks: 8210
      },
      {
        id: 'ms-2',
        platformKey: 'custom',
        title: 'Apple Music — بث بجودة Lossless',
        url: 'https://music.apple.com',
        iconName: 'Music',
        color: '#FA243C',
        badge: 'Hi-Res',
        isActive: true,
        clicks: 4920
      },
      {
        id: 'ms-3',
        platformKey: 'custom',
        title: 'SoundCloud — ريمكسات ومقطوعات حصرية',
        url: 'https://soundcloud.com',
        iconName: 'Radio',
        color: '#FF5500',
        isActive: true,
        clicks: 3640
      },
      {
        id: 'ms-4',
        platformKey: 'youtube',
        title: 'الفيديو كليب الرسمي على YouTube',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        badge: '4K',
        isActive: true,
        clicks: 5410
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #0b0f17 0%, #111827 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.08)',
      textCustom: '#f8fafc',
      audioTrack: {
        title: 'أغنية: نسيم الشرق (Acoustic Mix)',
        artist: 'Ziad Sound • 2026',
        duration: '03:42',
        platformLabel: 'Preview Track'
      },
      concertDates: [
        { date: '24 OCT', city: 'Istanbul', venue: 'Zorlu PSM Stage' },
        { date: '08 NOV', city: 'Dubai', venue: 'Coca-Cola Arena' },
        { date: '19 NOV', city: 'Riyadh', venue: 'Boulevard Hall' }
      ]
    }
  },

  // 12. FITNESS COACH
  {
    id: 'fitness_coach',
    category: 'lifestyle',
    isPublished: true,
    order: 12,
    titleAr: 'مدرب لياقة وبرامج تدريب (Fitness Coach)',
    titleEn: 'Fitness Coach & Training Plans',
    badgeAr: 'برامج تدريب + قبل وبعد',
    badgeEn: 'Plans + Before & After',
    descriptionAr: 'عرض برامج التدريب بالأسعار، نتائج قبل وبعد للمتدربين، وزر حجز جلسة تقييم فورية.',
    descriptionEn: 'Training packages with pricing, before/after results card, and 1-tap coaching session booking.',
    icon: 'Dumbbell',
    accentColor: '#f97316',
    sampleName: 'كابتن رامي | Coach Rami Fit',
    sampleTagline: 'تدريب أونلاين، جداول تغذية مخصصة، وتحول بدني خلال 90 يوم',
    sampleBio: 'مدرب لياقة بدنية معتمد دولياً. ساعدت أكثر من 600 متدرب على بناء العضلات وحرق الدهون بخطط علمية مرنة.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'black-premium',
    layoutStyle: 'bento_grid',
    specialBadge: 'نتائج مضمونة + متابعة أسبوعية',
    stats: [
      { labelAr: 'متدربون', value: '+640' },
      { labelAr: 'سنوات تدريب', value: '9 سنوات' },
      { labelAr: 'رضا المشتركين', value: '98%' }
    ],
    quickActions: [
      {
        labelAr: 'احجز جلسة التقييم المجانية',
        labelEn: 'Book Discovery Session',
        icon: 'whatsapp',
        color: '#f97316',
        url: 'https://wa.me/905000000000?text=أرغب%20بحجز%20جلسة%20تدريب'
      }
    ],
    sampleLinks: [
      {
        id: 'fit-1',
        platformKey: 'whatsapp',
        title: 'احجز جلسة تقييم مجانية عبر واتساب الآن',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'حجز فوري',
        isActive: true,
        isPinned: true,
        clicks: 4210
      },
      {
        id: 'fit-2',
        platformKey: 'store',
        title: 'باقة التحول الشامل لمدة 12 أسبوع — 149 $',
        url: 'https://linko.alaareklam.com',
        iconName: 'Dumbbell',
        color: '#f97316',
        badge: '149 $',
        isActive: true,
        clicks: 3120
      },
      {
        id: 'fit-3',
        platformKey: 'youtube',
        title: 'شروحات التمارين الصحيحة على يوتيوب',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        isActive: true,
        clicks: 2450
      },
      {
        id: 'fit-4',
        platformKey: 'instagram',
        title: 'قصص نجاح المتدربين قبل وبعد',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 3890
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #09090b 0%, #18181b 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.08)',
      textCustom: '#f8fafc',
      fitnessPackages: [
        { title: 'باقة المتابعة الشهرية', price: '59 $', note: 'برنامج تمرين + تغذية أسبوعية' },
        { title: 'باقة التحول 90 يوم VIP', price: '149 $', note: 'متابعة يومية + مكالمات فيديو' }
      ],
      beforeAfter: {
        beforeLabel: 'قبل 12 أسبوع: 96 kg',
        afterLabel: 'النتيجة الحالية: 79 kg',
        beforeImg: safeImg('https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&auto=format&fm=webp&fit=crop&q=80'),
        afterImg: safeImg('https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?w=400&auto=format&fm=webp&fit=crop&q=80')
      }
    }
  },

  // 13. FASHION DESIGNER
  {
    id: 'fashion_designer',
    category: 'creative',
    isPublished: true,
    order: 13,
    titleAr: 'مصمم أزياء ودار عرض (Fashion Designer)',
    titleEn: 'Fashion Designer & Atelier',
    badgeAr: 'تصميم راقي • قوس',
    badgeEn: 'Atelier Arch',
    descriptionAr: 'قالب راقي لدور الأزياء وعرض التشكيلات الموسمية مع حجز البروفة وطلب التصاميم الخاصة.',
    descriptionEn: 'Sophisticated atelier layout featuring seasonal lookbooks, custom tailoring inquiries, and showroom map.',
    icon: 'Scissors',
    accentColor: '#9f1239',
    sampleName: 'أتيليه سلمى للأزياء | Salma Couture',
    sampleTagline: 'تشكيلة خريف/شتاء 2026 — فساتين سهرة وتفصيل خاص',
    sampleBio: 'دار أزياء متخصصة بالقصات الملكية والتطريز اليدوي المتقن. احجزي موعد زيارتك للأتيليه أو اطلبي عبر المتجر.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'fashion-style',
    layoutStyle: 'arch_hero',
    specialBadge: 'Atelier Privé • New Collection',
    quickActions: [
      {
        labelAr: 'حجز موعد بروفة',
        labelEn: 'Book Fitting',
        icon: 'whatsapp',
        color: '#9f1239',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'fd-1',
        platformKey: 'store',
        title: 'تصفح كولكشن خريف 2026 والأسعار',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#9f1239',
        badge: 'كولكشن جديد',
        isActive: true,
        isPinned: true,
        clicks: 4120
      },
      {
        id: 'fd-2',
        platformKey: 'whatsapp',
        title: 'حجز موعد خاص داخل الأتيليه',
        url: 'https://wa.me/905000000000',
        iconName: 'Calendar',
        color: '#25D366',
        isActive: true,
        clicks: 2890
      },
      {
        id: 'fd-3',
        platformKey: 'instagram',
        title: 'عروض الأزياء والتفاصيل على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 3650
      },
      {
        id: 'fd-4',
        platformKey: 'map',
        title: 'موقع دار العرض — نيشان تاشي',
        url: 'https://maps.google.com',
        iconName: 'MapPin',
        color: '#1e293b',
        isActive: true,
        clicks: 1210
      }
    ],
    meta: {
      fontVariant: 'serif',
      bgCustom: 'linear-gradient(180deg, #fff1f2 0%, #ffe4e6 100%)',
      cardCustom: '#ffffff',
      textCustom: '#4c0519'
    }
  },

  // 14. INFLUENCER
  {
    id: 'influencer',
    category: 'lifestyle',
    isPublished: true,
    order: 14,
    titleAr: 'مؤثر اجتماعي وشراكات (Influencer)',
    titleEn: 'Lifestyle Influencer & Media Kit',
    badgeAr: 'تفاعل عالي • كاروسيل',
    badgeEn: 'Media Kit + Carousel',
    descriptionAr: 'ملف إعلامي متكامل للمؤثرين مع معرض إطلالات، أرقام الوصول، وروابط التعاون التجاري.',
    descriptionEn: 'Creator media kit featuring audience stats, lifestyle carousel, affiliate picks, and brand inquiries.',
    icon: 'Star',
    accentColor: '#ec4899',
    sampleName: 'دانا لايف | Dana Lifestyle',
    sampleTagline: 'لايف ستايل، قهوة مختصة، ورحلات ملهمة حول العالم',
    sampleBio: 'أوثق لحظات الحياة اليومية وأجمل المقاهي والوجهات. للتعاون التجاري وإعلانات العلامات التجارية عبر البريد والواتساب.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'instagram-vibe',
    layoutStyle: 'carousel_hero',
    specialBadge: 'Media Kit 2026',
    stats: [
      { labelAr: 'Instagram', value: '890K' },
      { labelAr: 'Snapchat', value: '450K' },
      { labelAr: 'Reach/Mo', value: '6.2M' }
    ],
    quickActions: [
      {
        labelAr: 'إعلانات وتعاون تجاري',
        labelEn: 'Collab Inquiry',
        icon: 'whatsapp',
        color: '#ec4899',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'inf-1',
        platformKey: 'instagram',
        title: 'إنستغرام — يوميات وستوريات حصرية',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        badge: '890K',
        isActive: true,
        isPinned: true,
        clicks: 7920
      },
      {
        id: 'inf-2',
        platformKey: 'snapchat',
        title: 'سناب شات — تغطيات حية ومباشرة',
        url: 'https://snapchat.com',
        iconName: 'Brand',
        color: '#eab308',
        isActive: true,
        clicks: 4310
      },
      {
        id: 'inf-3',
        platformKey: 'store',
        title: 'مختاراتي من المنتجات وأكواد الخصم',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#ec4899',
        badge: 'تخفيض 15%',
        isActive: true,
        clicks: 5210
      },
      {
        id: 'inf-4',
        platformKey: 'email',
        title: 'تحميل الملف الإعلامي Media Kit للإعلانات',
        url: 'mailto:collab@linko.alaareklam.com',
        iconName: 'Mail',
        color: '#0f172a',
        isActive: true,
        clicks: 1120
      }
    ],
    meta: {
      galleryImages: [
        safeImg('/assets/templates/specialty-coffee.webp'),
        safeImg('https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=500&auto=format&fm=webp&fit=crop&q=80'),
      ]
    }
  },

  // 15. PODCASTER
  {
    id: 'podcaster',
    category: 'tech',
    isPublished: true,
    order: 15,
    titleAr: 'بودكاست وصوتيات (Podcaster Show)',
    titleEn: 'Podcaster & Audio Show',
    badgeAr: 'غلاف كامل + حلقات',
    badgeEn: 'Audio Show Hero',
    descriptionAr: 'واجهة داكنة لصانعي البودكاست مع بطاقة الحلقة الجديدة، روابط Apple Podcasts وSpotify، واقتراح الضيوف.',
    descriptionEn: 'Dark studio interface for podcasts featuring latest episode spotlight, Spotify/Apple links, and guest pitch CTA.',
    icon: 'Mic',
    accentColor: '#6366f1',
    sampleName: 'بودكاست أفق | Horizon Podcast',
    sampleTagline: 'حوارات عميقة في التقنية، ريادة الأعمال، وبناء المنتجات',
    sampleBio: 'كل يوم خميس حلقة جديدة مع مؤسسين ومبدعين من العالم العربي. متاح صوتياً ومرئياً على جميع المنصات.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'tech-dark',
    layoutStyle: 'full_cover_hero',
    specialBadge: 'Episode #142 Out Now',
    quickActions: [
      {
        labelAr: 'اقتراح ضيف للحلقة',
        labelEn: 'Pitch a Guest',
        icon: 'whatsapp',
        color: '#6366f1',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'pod-1',
        platformKey: 'spotify',
        title: 'استمع إلى الحلقة 142 على Spotify Podcasts',
        url: 'https://open.spotify.com',
        iconName: 'Brand',
        color: '#1DB954',
        badge: 'الحلقة الجديدة',
        isActive: true,
        isPinned: true,
        clicks: 6120
      },
      {
        id: 'pod-2',
        platformKey: 'youtube',
        title: 'شاهد النسخة المرئية الكاملة على YouTube',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        badge: 'فيديو 54د',
        isActive: true,
        clicks: 4910
      },
      {
        id: 'pod-3',
        platformKey: 'custom',
        title: 'Apple Podcasts — اشترك ليصلك كل جديد',
        url: 'https://podcasts.apple.com',
        iconName: 'Mic',
        color: '#9333ea',
        isActive: true,
        clicks: 3420
      },
      {
        id: 'pod-4',
        platformKey: 'telegram',
        title: 'نشرة أفق الأسبوعية — ملخص أهم الأفكار',
        url: 'https://t.me',
        iconName: 'Brand',
        color: '#229ED9',
        isActive: true,
        clicks: 2180
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #0f172a 0%, #1e1b4b 100%)',
      cardCustom: 'rgba(255,255,255,0.08)',
      textCustom: '#f8fafc',
      audioTrack: {
        title: 'Ep 142: كيف تبني منتجاً رقمياً عالمياً؟',
        artist: 'بودكاست أفق • 54 دقيقة',
        duration: '54:12',
        platformLabel: 'Audio Ep'
      }
    }
  },

  // 16. ARTIST & ILLUSTRATOR
  {
    id: 'artist_illustrator',
    category: 'creative',
    isPublished: true,
    order: 16,
    titleAr: 'فنان تشكيلي ورسام رقمي (Artist & Illustrator)',
    titleEn: 'Fine Artist & Illustrator',
    badgeAr: 'معرض لوحات عمودين',
    badgeEn: 'Artwork Masonry',
    descriptionAr: 'معرض لوحات عمودين لرسوماتك الرقمية أو التشكيلية مع روابط طلب رسم خاص (Commissions) ومتجر الملصقات.',
    descriptionEn: 'Masonry gallery for illustrations & paintings with open commissions link and print store.',
    icon: 'Brush',
    accentColor: '#e11d48',
    sampleName: 'مايا للفنون | Maya Art Studio',
    sampleTagline: 'لوحات رقمية، تصميم شخصيات، ومطبوعات فنية ملونة',
    sampleBio: 'أرسم عوالم خيالية وشخصيات كرتونية، وأستقبل طلبات الرسم الخاص والهويات الإبداعية للكتب والعلامات التجارية.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'creative-creator',
    layoutStyle: 'masonry_gallery',
    specialBadge: 'Commissions Open (2 Slots)',
    quickActions: [
      {
        labelAr: 'طلب رسم خاص Commission',
        labelEn: 'Request Commission',
        icon: 'whatsapp',
        color: '#e11d48',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'art-1',
        platformKey: 'store',
        title: 'متجر اللوحات والملصقات الفنية المطبوعة',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#e11d48',
        badge: 'من 25 $',
        isActive: true,
        isPinned: true,
        clicks: 2910
      },
      {
        id: 'art-2',
        platformKey: 'whatsapp',
        title: 'حجز طلب رسم خاص أو تصميم غلاف كتاب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brush',
        color: '#25D366',
        badge: 'متاح الآن',
        isActive: true,
        clicks: 1840
      },
      {
        id: 'art-3',
        platformKey: 'instagram',
        title: 'معرض السكتشات والخطوات على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 3420
      },
      {
        id: 'art-4',
        platformKey: 'custom',
        title: 'حزمة فرش Procreate الاحترافية',
        url: 'https://linko.alaareklam.com',
        iconName: 'Sparkles',
        color: '#7c3aed',
        badge: '15 $',
        isActive: true,
        clicks: 1590
      }
    ],
    meta: {
      galleryImages: [
        safeImg('https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1547891654-e66ed7ebb968?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?w=500&auto=format&fm=webp&fit=crop&q=80'),
        safeImg('https://images.unsplash.com/photo-1549490349-8643362247b5?w=500&auto=format&fm=webp&fit=crop&q=80'),
      ]
    }
  },

  // 17. CHEF & FOOD BLOGGER
  {
    id: 'chef_food_blogger',
    category: 'lifestyle',
    isPublished: true,
    order: 17,
    titleAr: 'شيف ومدون وصفات طعام (Chef & Food)',
    titleEn: 'Chef & Culinary Recipes',
    badgeAr: 'كتاب وصفات + فيديو',
    badgeEn: 'Editorial Recipes',
    descriptionAr: 'تصميم تحريري دافئ لمدوني الطبخ والشيفات مع روابط كتاب الوصفات الإلكتروني، المقاطع القصيرة، وحجز التموين.',
    descriptionEn: 'Warm editorial template for chefs with digital cookbook link, YouTube recipe hub, and catering bookings.',
    icon: 'ChefHat',
    accentColor: '#d97706',
    sampleName: 'الشيف حلا | Chef Hala Kitchen',
    sampleTagline: 'وصفات شرقية مبتكرة، مخبوزات منزلية، وأسرار المطبخ السريع',
    sampleBio: 'شيف ومؤلفة كتاب "نكهات البيت". أشارككم وصفات مجربة بمقادير دقيقة وسهلة التطبيق لكل عائلة.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'restaurant-style',
    layoutStyle: 'serif_editorial',
    specialBadge: 'أكثر من 150 وصفة مجانية',
    quickActions: [
      {
        labelAr: 'تواصل لإعلانات المطبخ',
        labelEn: 'Culinary Partnerships',
        icon: 'whatsapp',
        color: '#d97706',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'cf-1',
        platformKey: 'store',
        title: 'تحميل كتاب "50 وصفة في 20 دقيقة" (PDF)',
        url: 'https://linko.alaareklam.com',
        iconName: 'BookOpen',
        color: '#d97706',
        badge: '19 $',
        isActive: true,
        isPinned: true,
        clicks: 4920
      },
      {
        id: 'cf-2',
        platformKey: 'youtube',
        title: 'قناة اليوتيوب — حلقات المطبخ الكاملة',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        isActive: true,
        clicks: 6180
      },
      {
        id: 'cf-3',
        platformKey: 'instagram',
        title: 'ريلز الوصفات السريعة على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        badge: 'جديد',
        isActive: true,
        clicks: 7340
      },
      {
        id: 'cf-4',
        platformKey: 'tiktok',
        title: 'وصفات يومية في 60 ثانية على TikTok',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#0f172a',
        isActive: true,
        clicks: 5410
      }
    ],
    meta: {
      fontVariant: 'serif',
      bgCustom: '#fffbeb',
      cardCustom: '#ffffff',
      textCustom: '#451a03'
    }
  },

  // 18. TRAVEL BLOGGER
  {
    id: 'travel_blogger',
    category: 'lifestyle',
    isPublished: true,
    order: 18,
    titleAr: 'مدون سفر ورحلات (Travel Blogger)',
    titleEn: 'Travel Creator & City Guides',
    badgeAr: 'غلاف رحلات ممتد',
    badgeEn: 'Full Cover Travel',
    descriptionAr: 'غلاف رحلات سينمائي عريض مع أدلة المدن PDF، خرائط الأماكن السرية، وروابط حجز الطيران والفنادق.',
    descriptionEn: 'Scenic full-bleed cover hero for travel creators featuring downloadable city guides, curated maps, and gear links.',
    icon: 'Compass',
    accentColor: '#0ea5e9',
    sampleName: 'يوسف رحال | Youssef Travels',
    sampleTagline: 'أدلة سفر، خرائط غوغل جاهزة، ووجهات سياحية في 42 دولة',
    sampleBio: 'أوثق تجارب السفر الاقتصادي والفاخر وأشارككم مساراتي اليومية جاهزة للحفظ في خرائطكم.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'glass-modern',
    layoutStyle: 'full_cover_hero',
    specialBadge: '42 Countries Explored',
    quickActions: [
      {
        labelAr: 'تخطيط رحلتك عبر واتساب',
        labelEn: 'Plan Your Trip',
        icon: 'whatsapp',
        color: '#0ea5e9',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'tr-1',
        platformKey: 'map',
        title: 'خريطة إسطنبول السرية: 80 مقهى ومطعم محلي',
        url: 'https://maps.google.com',
        iconName: 'MapPin',
        color: '#0ea5e9',
        badge: 'Google Map',
        isActive: true,
        isPinned: true,
        clicks: 6810
      },
      {
        id: 'tr-2',
        platformKey: 'store',
        title: 'دليل السفر إلى الشمال التركي وجورجيا 2026',
        url: 'https://linko.alaareklam.com',
        iconName: 'Compass',
        color: '#0284c7',
        badge: '15 $',
        isActive: true,
        clicks: 3920
      },
      {
        id: 'tr-3',
        platformKey: 'youtube',
        title: 'سلسلة رحلات 4K حول العالم على يوتيوب',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        isActive: true,
        clicks: 5210
      },
      {
        id: 'tr-4',
        platformKey: 'instagram',
        title: 'أفضل الفنادق والخصومات على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 4120
      }
    ]
  },

  // 19. COACH & CONSULTANT
  {
    id: 'coach_consultant',
    category: 'business',
    isPublished: true,
    order: 19,
    titleAr: 'مستشار أعمال ومدرب قيادة (Coach & Consultant)',
    titleEn: 'Executive Coach & Consultant',
    badgeAr: 'تحريري تنفيذي',
    badgeEn: 'Executive Editorial',
    descriptionAr: 'مظهر استشاري رصين بخط Serif وفواصل نظيفة، مصمم لحجز الجلسات الاستشارية، البودكاست، والمقالات.',
    descriptionEn: 'Clean executive editorial styling with 1-on-1 discovery call booking, newsletter, and LinkedIn authority links.',
    icon: 'Briefcase',
    accentColor: '#1e293b',
    sampleName: 'د. حسام الشريف | Executive Coach',
    sampleTagline: 'مستشار استراتيجية الأعمال ونمو الشركات الناشئة',
    sampleBio: 'خبرة +14 عاماً في تطوير فرق القيادة ومضاعفة الإيرادات. احجز مكالمتك الاستشارية المباشرة لمراجعة خطة نموك.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1556157382-97eda2d62296?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'corporate',
    layoutStyle: 'serif_editorial',
    specialBadge: '+180 شركة تم استشارتها',
    quickActions: [
      {
        labelAr: 'حجز استشارة 1:1',
        labelEn: 'Book 1:1 Call',
        icon: 'whatsapp',
        color: '#0f172a',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'cc-1',
        platformKey: 'calendly',
        title: 'حجز جلسة استشارية مغلقة (45 دقيقة — 120 $)',
        url: 'https://calendly.com',
        iconName: 'Calendar',
        color: '#0f172a',
        badge: 'حجز موعد',
        isActive: true,
        isPinned: true,
        clicks: 2420
      },
      {
        id: 'cc-2',
        platformKey: 'linkedin',
        title: 'مقالات القيادة والإدارة على LinkedIn',
        url: 'https://linkedin.com',
        iconName: 'Brand',
        color: '#0A66C2',
        isActive: true,
        clicks: 3890
      },
      {
        id: 'cc-3',
        platformKey: 'custom',
        title: 'النشرة البريدية الأسبوعية لمدراء الشركات',
        url: 'https://linko.alaareklam.com',
        iconName: 'Mail',
        color: '#334155',
        badge: 'مجاناً',
        isActive: true,
        clicks: 1940
      },
      {
        id: 'cc-4',
        platformKey: 'whatsapp',
        title: 'تواصل مباشر لتدريب فرق العمل والشركات',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        isActive: true,
        clicks: 1520
      }
    ],
    meta: {
      fontVariant: 'serif',
      bgCustom: '#f8fafc',
      cardCustom: '#ffffff',
      textCustom: '#0f172a'
    }
  },

  // 20. EDUCATION & TEACHER
  {
    id: 'education_teacher',
    category: 'business',
    isPublished: true,
    order: 20,
    titleAr: 'معلم ودورات تعليمية (Education & Teacher)',
    titleEn: 'Educator & Online Courses',
    badgeAr: 'دورات + ملفات دراسية',
    badgeEn: 'Courses & Study Hub',
    descriptionAr: 'منصة منظمة للمعلمين والمدربين تضم الدورات المسجلة، الحصص الخصوصية أونلاين، وملفات المراجعة المجانية.',
    descriptionEn: 'Structured educator hub featuring recorded courses, live Zoom tutoring booking, and downloadable study notes.',
    icon: 'GraduationCap',
    accentColor: '#2563eb',
    sampleName: 'أ. ريم العلي | Reem Academy',
    sampleTagline: 'تأسيس اللغة الإنجليزية واختبارات IELTS أونلاين بأساليب حديثة',
    sampleBio: 'ماجستير في مناهج اللغة الإنجليزية. نقدم دورات تفاعلية أونلاين للطلاب والموظفين مع متابعة وتصحيح مستمر.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('/assets/templates/law-office.webp'),
    themeId: 'elegant-business',
    layoutStyle: 'classic_list',
    specialBadge: 'تسجيل دفعة سبتمبر مفتوح',
    quickActions: [
      {
        labelAr: 'التسجيل في الدورة عبر واتساب',
        labelEn: 'Enroll via WhatsApp',
        icon: 'whatsapp',
        color: '#25D366',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'edu-1',
        platformKey: 'whatsapp',
        title: 'حجز اختبار تحديد المستوى المجاني والتسجيل',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'مجاناً',
        isActive: true,
        isPinned: true,
        clicks: 4320
      },
      {
        id: 'edu-2',
        platformKey: 'store',
        title: 'دورة التحضير الشامل لاختبار IELTS — 79 $',
        url: 'https://linko.alaareklam.com',
        iconName: 'GraduationCap',
        color: '#2563eb',
        badge: '79 $',
        isActive: true,
        clicks: 2980
      },
      {
        id: 'edu-3',
        platformKey: 'telegram',
        title: 'قناة التيلغرام لملفات القواعد والكلمات اليومية',
        url: 'https://t.me',
        iconName: 'Brand',
        color: '#229ED9',
        isActive: true,
        clicks: 5120
      },
      {
        id: 'edu-4',
        platformKey: 'youtube',
        title: 'شروحات النطق والمحادثة المجانية على YouTube',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        isActive: true,
        clicks: 3890
      }
    ]
  },

  // 21. DEVELOPER PORTFOLIO
  {
    id: 'developer_portfolio',
    category: 'tech',
    isPublished: true,
    order: 21,
    titleAr: 'مطور برمجيات ومشاريع تقنية (Developer)',
    titleEn: 'Software Engineer Portfolio',
    badgeAr: 'تقني داكن • بينتو',
    badgeEn: 'Dark Tech Bento',
    descriptionAr: 'قالب مبرمجين داكن بخط Mono وشبكة بينتو لعرض مشاريع GitHub، السيرة الذاتية، وحجز استشارات تقنية.',
    descriptionEn: 'Monospace dark engineering profile with Bento grid project tiles, GitHub showcase, CV, and tech consultations.',
    icon: 'Code2',
    accentColor: '#10b981',
    sampleName: 'أنس الخطيب | Full-Stack Dev',
    sampleTagline: 'TypeScript • React • Next.js • Firebase Cloud Architecture',
    sampleBio: 'مهندس برمجيات أبني تطبيقات ويب سريعة ومنصات SaaS متكاملة. أشارك مشاريعي مفتوحة المصدر وتجارب البناء على GitHub وX.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'tech-dark',
    layoutStyle: 'bento_grid',
    specialBadge: 'Open to Freelance / Advisory',
    stats: [
      { labelAr: 'GitHub Stars', value: '4.2K' },
      { labelAr: 'Projects', value: '+28' },
      { labelAr: 'Stack', value: 'TS / React' }
    ],
    quickActions: [
      {
        labelAr: 'مناقشة مشروع برمجي',
        labelEn: 'Discuss a Project',
        icon: 'whatsapp',
        color: '#10b981',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'dev-1',
        platformKey: 'github',
        title: 'حسابي ومشاريعي مفتوحة المصدر على GitHub',
        url: 'https://github.com',
        iconName: 'Brand',
        color: '#334155',
        badge: '4.2K Stars',
        isActive: true,
        isPinned: true,
        clicks: 4920
      },
      {
        id: 'dev-2',
        platformKey: 'linkedin',
        title: 'السيرة الذاتية والخبرات المهنية على LinkedIn',
        url: 'https://linkedin.com',
        iconName: 'Brand',
        color: '#0A66C2',
        isActive: true,
        clicks: 3120
      },
      {
        id: 'dev-3',
        platformKey: 'twitter',
        title: 'تغريدات يومية حول هندسة البرمجيات على X',
        url: 'https://x.com',
        iconName: 'Brand',
        color: '#09090b',
        isActive: true,
        clicks: 2840
      },
      {
        id: 'dev-4',
        platformKey: 'calendly',
        title: 'استشارة معمارية ومراجعة كود (60 دقيقة — 95 $)',
        url: 'https://calendly.com',
        iconName: 'Calendar',
        color: '#10b981',
        badge: '95 $',
        isActive: true,
        clicks: 1410
      }
    ],
    meta: {
      fontVariant: 'mono',
      bgCustom: '#09090b',
      cardCustom: 'rgba(16, 185, 129, 0.08)',
      textCustom: '#ecfdf5'
    }
  },

  // 22. BARBER & SALON
  {
    id: 'barber_salon',
    category: 'business',
    isPublished: true,
    order: 22,
    titleAr: 'صالون حلاقة وعناية (Barber & Salon)',
    titleEn: 'Barber Lounge & Hair Salon',
    badgeAr: 'حجز مواعيد + أسعار',
    badgeEn: 'Booking + Price Menu',
    descriptionAr: 'واجهة فخمة لصالونات الحلاقة ومراكز العناية مع قائمة الأسعار، معرض القصات، وحجز الدور بضغطة واحدة.',
    descriptionEn: 'Sharp grooming lounge template with service pricing, arch hero portrait, and instant WhatsApp chair booking.',
    icon: 'Scissors',
    accentColor: '#ca8a04',
    sampleName: 'رويال باربر لاونج | Royal Grooming',
    sampleTagline: 'حلاقة كلاسيكية، عناية بالبشرة، وتجهيز عرسان متكامل',
    sampleBio: 'تجربة عناية رجالية راقية باستخدام أفضل المنتجات الإيطالية. احجز دورك مسبقاً لتجنب الانتظار.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'black-premium',
    layoutStyle: 'arch_hero',
    specialBadge: 'مفتوح يومياً 10:00 - 23:00',
    quickActions: [
      {
        labelAr: 'احجز موعد حلاقة الآن',
        labelEn: 'Book Chair Now',
        icon: 'whatsapp',
        color: '#ca8a04',
        url: 'https://wa.me/905000000000'
      },
      {
        labelAr: 'موقع الصالون GPS',
        labelEn: 'Salon Location',
        icon: 'map',
        color: '#EA4335',
        url: 'https://maps.google.com'
      }
    ],
    sampleLinks: [
      {
        id: 'bb-1',
        platformKey: 'whatsapp',
        title: 'حجز موعد فوري مع الحلاق المفضل عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'حجز فوري',
        isActive: true,
        isPinned: true,
        clicks: 5410
      },
      {
        id: 'bb-2',
        platformKey: 'custom',
        title: 'باقة العريس الملكية المتكاملة — 110 $',
        url: 'https://linko.alaareklam.com',
        iconName: 'Crown',
        color: '#ca8a04',
        badge: '110 $',
        isActive: true,
        clicks: 2340
      },
      {
        id: 'bb-3',
        platformKey: 'instagram',
        title: 'أحدث القصات وأعمال الفريق على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E4405F',
        isActive: true,
        clicks: 3890
      },
      {
        id: 'bb-4',
        platformKey: 'map',
        title: 'موقع الصالون والمواقف المجانية',
        url: 'https://maps.google.com',
        iconName: 'MapPin',
        color: '#475569',
        isActive: true,
        clicks: 1890
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #1c1917 0%, #09090b 100%)',
      cardCustom: 'rgba(202, 138, 4, 0.12)',
      textCustom: '#fefce8'
    }
  },

  // 23. REAL ESTATE AGENT CARD (PERSONAL DIGITAL CARD)
  {
    id: 'real_estate_agent_card',
    category: 'business',
    isPublished: true,
    order: 23,
    titleAr: 'بطاقة وكيل عقاري شخصي (Agent Card)',
    titleEn: 'Real Estate Agent Digital Card',
    badgeAr: 'بطاقة أعمال ذكية',
    badgeEn: 'Agent vCard Profile',
    descriptionAr: 'بطاقة تعريفية مركّزة للوسيط العقاري الشخصي تبرز رقم الترخيص، زر حفظ جهة الاتصال vCard، وقائمة الفرص الحصرية.',
    descriptionEn: 'Personal agent digital business card highlighting license credentials, 1-tap vCard, and private property listings.',
    icon: 'KeyRound',
    accentColor: '#b45309',
    sampleName: 'مازن الدسوقي | Senior Broker',
    sampleTagline: 'وسيط عقاري مرخص • استشارات الفلل والشقق الفاخرة',
    sampleBio: 'أرافقك من اختيار العقار الأنسب وحتى استلام الطابو. تواصل شخصي ومباشر دون وسطاء إضافيين.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'real-estate',
    layoutStyle: 'serif_editorial',
    specialBadge: 'License #TR-88420',
    quickActions: [
      {
        labelAr: 'واتساب مباشر مع مايزن',
        labelEn: 'Direct WhatsApp',
        icon: 'whatsapp',
        color: '#25D366',
        url: 'https://wa.me/905000000000'
      },
      {
        labelAr: 'اتصال هاتفي',
        labelEn: 'Call Broker',
        icon: 'phone',
        color: '#b45309',
        url: 'tel:+905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'rea-1',
        platformKey: 'whatsapp',
        title: 'أرسل ميزانيتك للحصول على أفضل 3 عقارات اليوم',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'رد سريع',
        isActive: true,
        isPinned: true,
        clicks: 4120
      },
      {
        id: 'rea-2',
        platformKey: 'custom',
        title: 'قائمة اللقطات الحصرية لهذا الأسبوع',
        url: 'https://linko.alaareklam.com',
        iconName: 'Building2',
        color: '#b45309',
        badge: '7 عروض',
        isActive: true,
        clicks: 2940
      },
      {
        id: 'rea-3',
        platformKey: 'linkedin',
        title: 'ملفي المهني وسجل الصفقات على LinkedIn',
        url: 'https://linkedin.com',
        iconName: 'Brand',
        color: '#0A66C2',
        isActive: true,
        clicks: 1620
      },
      {
        id: 'rea-4',
        platformKey: 'phone',
        title: 'اتصال مباشر بالمستشار',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#0f172a',
        isActive: true,
        clicks: 1180
      }
    ],
    meta: {
      fontVariant: 'serif'
    }
  },

  // 24. NONPROFIT & CHARITY
  {
    id: 'nonprofit_charity',
    category: 'events_faith',
    isPublished: true,
    order: 24,
    titleAr: 'جمعية خيرية وتبرعات (Nonprofit & Charity)',
    titleEn: 'Nonprofit & Donation Drive',
    badgeAr: 'حملات عطاء موثوقة',
    badgeEn: 'Verified Charity Hub',
    descriptionAr: 'واجهة هادئة وشفافة للجمعيات والمبادرات الخيرية مع مؤشر إنجاز الحملة وروابط التبرع والتطوع.',
    descriptionEn: 'Transparent nonprofit profile featuring fundraising campaign progress, donation links, and volunteer registration.',
    icon: 'HeartHandshake',
    accentColor: '#059669',
    sampleName: 'مبادرة غيث الإنسانية | Ghaith Relief',
    sampleTagline: 'معاً نصنع أثراً مستداماً في التعليم والإغاثة والمساعدات الطبية',
    sampleBio: 'مؤسسة خيرية مرخصة تُعنى بكفالة الأيتام وتوفير المياه النظيفة والمنح الدراسية. تقارير شفافة بنسبة 100%.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'minimal-white',
    layoutStyle: 'classic_list',
    specialBadge: 'تقارير أثر سنوية موثقة',
    quickActions: [
      {
        labelAr: 'تبرع الآن عبر البطاقة',
        labelEn: 'Donate Now',
        icon: 'custom',
        color: '#059669',
        url: 'https://linko.alaareklam.com'
      }
    ],
    sampleLinks: [
      {
        id: 'np-1',
        platformKey: 'custom',
        title: 'ساهم الآن في حملة سقيا الماء الشتوية — 25 $',
        url: 'https://linko.alaareklam.com',
        iconName: 'Heart',
        color: '#059669',
        badge: 'تبرع سريع',
        isActive: true,
        isPinned: true,
        clicks: 7820
      },
      {
        id: 'np-2',
        platformKey: 'custom',
        title: 'برنامج كفالة طالب علم شهرياً — 40 $',
        url: 'https://linko.alaareklam.com',
        iconName: 'GraduationCap',
        color: '#0284c7',
        badge: 'كفالة',
        isActive: true,
        clicks: 4310
      },
      {
        id: 'np-3',
        platformKey: 'whatsapp',
        title: 'التسجيل في فريق التطوع الميداني',
        url: 'https://wa.me/905000000000',
        iconName: 'Users',
        color: '#25D366',
        isActive: true,
        clicks: 2490
      },
      {
        id: 'np-4',
        platformKey: 'youtube',
        title: 'فيديوهات توثيق تسليم المساعدات على أرض الواقع',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        isActive: true,
        clicks: 3120
      }
    ],
    meta: {
      bgCustom: '#f8fafc',
      cardCustom: '#ffffff',
      textCustom: '#064e3b',
      donationGoal: {
        raised: '38,400 $',
        target: '50,000 $',
        percent: 77
      }
    }
  },

  // 25. EVENT ORGANIZER (TICKETS & SCHEDULE)
  {
    id: 'event_organizer',
    category: 'events_faith',
    isPublished: true,
    order: 25,
    titleAr: 'منظم فعاليات وتذاكر (Event Organizer)',
    titleEn: 'Event Organizer & Tickets',
    badgeAr: 'تذاكر + جدول الفعاليات',
    badgeEn: 'Tickets + Lineup',
    descriptionAr: 'تصميم نابض للفعاليات والمؤتمرات والحفلات يعرض تذاكر الحجز، موقع القاعة، وبرنامج المتحدثين.',
    descriptionEn: 'High-impact event hub displaying ticket tiers, speaker lineup, schedule highlights, and venue map.',
    icon: 'Ticket',
    accentColor: '#7c3aed',
    sampleName: 'مؤتمر مستقبل التصميم | Design Summit 2026',
    sampleTagline: '14 نوفمبر 2026 • إسطنبول • أكثر من 25 متحدثاً عالمياً',
    sampleBio: 'أكبر تجمع سنوي لمصممي المنتجات الرقمية ومطوري الواجهات. احجز مقعدك المبكر الآن واستفد من خصم الإطلاق.',
    sampleAvatar: safeImg('https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=300&auto=format&fm=webp&fit=crop&q=80'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'neon-cyber',
    layoutStyle: 'retro_neon',
    specialBadge: 'Early Bird Tickets Open',
    quickActions: [
      {
        labelAr: 'احجز تذكرتك الآن',
        labelEn: 'Get Tickets',
        icon: 'custom',
        color: '#7c3aed',
        url: 'https://linko.alaareklam.com'
      }
    ],
    sampleLinks: [
      {
        id: 'ev-1',
        platformKey: 'store',
        title: 'حجز التذكرة القياسية للمؤتمر — 65 $',
        url: 'https://linko.alaareklam.com',
        iconName: 'Ticket',
        color: '#7c3aed',
        badge: 'Early Bird',
        isActive: true,
        isPinned: true,
        clicks: 6510
      },
      {
        id: 'ev-2',
        platformKey: 'custom',
        title: 'جدول الجلسات وورش العمل (Schedule PDF)',
        url: 'https://linko.alaareklam.com',
        iconName: 'Calendar',
        color: '#0ea5e9',
        isActive: true,
        clicks: 3820
      },
      {
        id: 'ev-3',
        platformKey: 'map',
        title: 'موقع مركز المؤتمرات والوصول عبر المترو',
        url: 'https://maps.google.com',
        iconName: 'MapPin',
        color: '#ec4899',
        isActive: true,
        clicks: 2490
      },
      {
        id: 'ev-4',
        platformKey: 'whatsapp',
        title: 'استفسارات الرعاة وتذاكر الشركات والمجموعات',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        isActive: true,
        clicks: 1740
      }
    ],
    meta: {
      eventDate: '2026-11-14 • 09:00',
      eventVenue: 'Halic Congress Center, Istanbul',
      countdownDays: 68,
      rsvpLabel: 'احجز تذكرتك — 65 $',
      rsvpUrl: 'https://linko.alaareklam.com'
    }
  },

  // 26. ISLAMIC CONTENT (CALM COLORS + PRAYER TIMES)
  {
    id: 'islamic_content',
    category: 'events_faith',
    isPublished: true,
    order: 26,
    titleAr: 'محتوى ديني هادئ ومواقيت (Islamic Content)',
    titleEn: 'Calm Faith Hub & Prayer Times',
    badgeAr: 'ألوان هادئة + مواقيت',
    badgeEn: 'Serene Sage + Prayer Schedule',
    descriptionAr: 'ألوان زمردية وكريمية هادئة مع بطاقة مواقيت الصلاة، روابط الأذكار والقرآن الكريم، وبودكاست السكينة.',
    descriptionEn: 'Calm sage-emerald & cream layout with daily prayer schedule card, Quran/Adhkar links, and reflection audio.',
    icon: 'MoonStar',
    accentColor: '#047857',
    sampleName: 'منصة سكينة | Sakina Faith Hub',
    sampleTagline: 'تلاوات خاشعة، أذكار الصباح والمساء، ومواعيد الدروس الإيمانية',
    sampleBio: 'مساحة هادئة للتدبر والذكر اليومي ومشاركة الروابط النافعة والصدقات الجارية بأسلوب بصري مريح للعين.',
    sampleAvatar: safeImg('/assets/templates/perfume-oud.webp'),
    sampleCover: safeImg('https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=1200&auto=format&fm=webp&fit=crop&q=80'),
    themeId: 'elegant-business',
    layoutStyle: 'arch_hero',
    specialBadge: 'صدقة جارية ومحتوى نافع',
    quickActions: [
      {
        labelAr: 'قناة الدروس اليومية',
        labelEn: 'Daily Reminders',
        icon: 'telegram',
        color: '#047857',
        url: 'https://t.me'
      }
    ],
    sampleLinks: [
      {
        id: 'is-1',
        platformKey: 'youtube',
        title: 'تلاوات هادئة ومقاطع تدبر قصيرة على YouTube',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#047857',
        badge: 'تلاوات',
        isActive: true,
        isPinned: true,
        clicks: 9410
      },
      {
        id: 'is-2',
        platformKey: 'telegram',
        title: 'قناة الأذكار والخواطر الصباحية اليومية',
        url: 'https://t.me',
        iconName: 'Brand',
        color: '#059669',
        badge: 'يومي',
        isActive: true,
        clicks: 6820
      },
      {
        id: 'is-3',
        platformKey: 'spotify',
        title: 'بودكاست السكينة — قصص الأنبياء والسيرة',
        url: 'https://open.spotify.com',
        iconName: 'Brand',
        color: '#065f46',
        isActive: true,
        clicks: 4310
      },
      {
        id: 'is-4',
        platformKey: 'custom',
        title: 'حصن المسلم — أذكار الصباح والمساء كاملة',
        url: 'https://linko.alaareklam.com',
        iconName: 'BookOpen',
        color: '#b45309',
        badge: 'قراءة',
        isActive: true,
        clicks: 5210
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #f3f7f4 0%, #e7f0ea 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.92)',
      textCustom: '#064e3b',
      fontVariant: 'serif',
      prayerSchedule: [
        { name: 'الفجر', time: '05:18' },
        { name: 'الظهر', time: '12:52' },
        { name: 'العصر', time: '16:15' },
        { name: 'المغرب', time: '18:58' },
        { name: 'العشاء', time: '20:18' }
      ]
    }
  },

  // 27. LAW OFFICE & LEGAL CONSULTING
  {
    id: 'law_consulting',
    category: 'business',
    isPublished: true,
    order: 27,
    isFree: false,
    titleAr: 'مكتب محاماة واستشارات قانونية (Law Firm)',
    titleEn: 'Executive Law Firm & Legal Counsel',
    badgeAr: 'رسمي فاخر • Serif',
    badgeEn: 'Executive Serif • Legal',
    descriptionAr: 'تصميم تحريري رصين للمحامين ومكاتب الاستشارات القانونية مع بطاقة ساعات الدوام المباشرة وموقع المكتب وحجز الاستشارة.',
    descriptionEn: 'Authoritative editorial layout for attorneys and legal offices with live office hours, map card, and consultation booking.',
    icon: 'Scale',
    accentColor: '#b45309',
    sampleName: 'مكتب الميزان للمحاماة | Al-Mizan Law',
    sampleTagline: 'محاماة شركات، عقود تجارية، وتمثيل قانوني معتمد',
    sampleBio: 'خبرة تتجاوز 14 عاماً في القضايا التجارية، تأسيس الشركات، والاستشارات العقارية والإقامات بخصوصية تامة.',
    sampleAvatar: safeImg('/assets/templates/law-office.webp'),
    sampleCover: safeImg('/assets/templates/law-office.webp'),
    themeId: 'elegant-business',
    layoutStyle: 'serif_editorial',
    specialBadge: 'محامون معتمدون',
    stats: [
      { labelAr: 'سنة خبرة', value: '+14' },
      { labelAr: 'ملف منجز', value: '1,280' },
      { labelAr: 'سرية تامة', value: '100%' }
    ],
    quickActions: [
      {
        labelAr: 'احجز استشارة قانونية',
        labelEn: 'Book Consultation',
        icon: 'whatsapp',
        color: '#b45309',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'law-1',
        platformKey: 'whatsapp',
        title: 'حجز استشارة قانونية فورية عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'استشارة',
        isActive: true,
        isPinned: true,
        clicks: 3420
      },
      {
        id: 'law-2',
        platformKey: 'calendly',
        title: 'جدولة جلسة مكتبية أو أونلاين (30 دقيقة)',
        url: 'https://calendly.com',
        iconName: 'Calendar',
        color: '#b45309',
        badge: 'مواعيد',
        isActive: true,
        clicks: 1890
      },
      {
        id: 'law-3',
        platformKey: 'linkedin',
        title: 'الملف المهني والشهادات المعتمدة على LinkedIn',
        url: 'https://linkedin.com',
        iconName: 'Brand',
        color: '#0A66C2',
        isActive: true,
        clicks: 1240
      },
      {
        id: 'law-4',
        platformKey: 'phone',
        title: 'الخط المباشر لمكتب المحاماة',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#1e293b',
        isActive: true,
        clicks: 2150
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #faf7f2 0%, #f1ebe1 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.94)',
      textCustom: '#1c1917',
      fontVariant: 'serif',
      workingHours: {
        labelAr: 'أوقات استقبال المراجعين',
        labelEn: 'Office Hours',
        daysAr: 'الإثنين — السبت',
        daysEn: 'Mon — Sat',
        openHour: 9,
        closeHour: 18,
        hoursText: '09:00 — 18:00'
      },
      locationCard: {
        titleAr: 'المقر الرئيسي — ليفنت إسطنبول',
        titleEn: 'Head Office — Levent, Istanbul',
        addressAr: 'برج الأعمال، الطابق 12، مكتب 1204',
        addressEn: 'Business Tower, Floor 12, Suite 1204',
        mapsUrl: 'https://maps.google.com/?q=Levent+Istanbul'
      }
    }
  },

  // 28. LUXURY CAR SHOWROOM & VIP RENTAL
  {
    id: 'car_showroom',
    category: 'business',
    isPublished: true,
    order: 28,
    isFree: false,
    titleAr: 'معرض سيارات وتأجير VIP (Car Showroom)',
    titleEn: 'Luxury Motors & VIP Rental Hub',
    badgeAr: 'غلاف سينمائي • VIP',
    badgeEn: 'Cinematic Hero • Motors',
    descriptionAr: 'واجهة داكنة فاخرة لمعارض السيارات وشركات التأجير الفارهة مع معرض صور وساعات العمل وخريطة المعرض وروابط الحجز.',
    descriptionEn: 'Dark obsidian showcase for auto dealerships and VIP car rentals with photo gallery, showroom map, and live hours.',
    icon: 'Car',
    accentColor: '#f59e0b',
    sampleName: 'رويال موتورز | Royal Motors VIP',
    sampleTagline: 'بيع وتأجير السيارات الفارهة والرياضية مع توصيل للمطار',
    sampleBio: 'أسطول متجدد من أحدث موديلات مرسيدس، بي إم دبليو، ورينج روفر. تسليم فوري داخل إسطنبول والمطارات.',
    sampleAvatar: safeImg('/assets/templates/luxury-cars.webp'),
    sampleCover: safeImg('/assets/templates/luxury-cars.webp'),
    themeId: 'black-premium',
    layoutStyle: 'full_cover_hero',
    specialBadge: 'توصيل فوري للمطار',
    stats: [
      { labelAr: 'سيارة متاحة', value: '+85' },
      { labelAr: 'تقييم العملاء', value: '4.9 ★' },
      { labelAr: 'دعم يومي', value: '24/7' }
    ],
    quickActions: [
      {
        labelAr: 'احجز سيارتك واتساب',
        labelEn: 'Reserve via WhatsApp',
        icon: 'whatsapp',
        color: '#f59e0b',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'car-1',
        platformKey: 'whatsapp',
        title: 'حجز فوري للسيارات وتوصيل المطار عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'حجز فوري',
        isActive: true,
        isPinned: true,
        clicks: 6410
      },
      {
        id: 'car-2',
        platformKey: 'instagram',
        title: 'شاهد أحدث السيارات الواصلة للمعرض على إنستغرام',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        badge: 'محدث يومياً',
        isActive: true,
        clicks: 4920
      },
      {
        id: 'car-3',
        platformKey: 'tiktok',
        title: 'جولات فيديو قصيرة للأسطول على TikTok',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#111827',
        isActive: true,
        clicks: 3180
      },
      {
        id: 'car-4',
        platformKey: 'phone',
        title: 'اتصال مباشر بقسم المبيعات والتأجير VIP',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#f59e0b',
        isActive: true,
        clicks: 2740
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #09090b 0%, #18181b 100%)',
      cardCustom: 'rgba(24, 24, 27, 0.88)',
      textCustom: '#fafafa',
      workingHours: {
        labelAr: 'ساعات عمل المعرض',
        labelEn: 'Showroom Hours',
        daysAr: 'يومياً طوال الأسبوع',
        daysEn: 'Open Daily',
        openHour: 9,
        closeHour: 22,
        hoursText: '09:00 — 22:00'
      },
      locationCard: {
        titleAr: 'صالة العرض الرئيسية — مسلك',
        titleEn: 'Main Showroom — Maslak',
        addressAr: 'شارع بويوك ديره، إسطنبول',
        addressEn: 'Buyukdere Ave, Maslak, Istanbul',
        mapsUrl: 'https://maps.google.com/?q=Maslak+Istanbul'
      },
      galleryImages: [
        safeImg('/assets/templates/luxury-cars.webp'),
        safeImg('/assets/templates/law-office.webp'),
        safeImg('/assets/templates/travel-agency.webp')
      ]
    }
  },

  // 29. SPECIALTY COFFEE & ROASTERY (FREE)
  {
    id: 'specialty_coffee',
    category: 'lifestyle',
    isPublished: true,
    order: 29,
    isFree: true,
    titleAr: 'مقهى مختص ومحمصة قهوة (Specialty Coffee)',
    titleEn: 'Artisan Coffee Bar & Roastery',
    badgeAr: 'مجاني • مقهى مختص',
    badgeEn: 'Free • Coffee Bar',
    descriptionAr: 'قالب دافئ بألوان الرمل والإسبريسو للكافيهات والمحامص المختصة مع حالة الفتح المباشرة، خريطة الفرع، وروابط المنيو والتوصيل.',
    descriptionEn: 'Warm travertine & espresso layout for specialty cafes with live open status, branch map, and quick order links.',
    icon: 'Coffee',
    accentColor: '#92400e',
    sampleName: 'محمصة ومقهى سُمرة | Sumra Roasters',
    sampleTagline: 'قهوة مختصة محمّصة يومياً • تقطير يدوي ومخبوزات طازجة',
    sampleBio: 'نختار أجود محاصيل البن الإثيوبي والكولومبي ونحمّصها أسبوعياً لتصل لك بكوب متوازن كل صباح.',
    sampleAvatar: safeImg('/assets/templates/specialty-coffee.webp'),
    sampleCover: safeImg('/assets/templates/specialty-coffee.webp'),
    themeId: 'restaurant-style',
    layoutStyle: 'arch_hero',
    specialBadge: 'تحميص أسبوعي طازج',
    quickActions: [
      {
        labelAr: 'اطلب عبر واتساب',
        labelEn: 'Order on WhatsApp',
        icon: 'whatsapp',
        color: '#92400e',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'cof-1',
        platformKey: 'custom',
        title: 'تصفح منيو المشروبات والمخبوزات الرقمي (QR Menu)',
        url: 'https://linko.alaareklam.com',
        iconName: 'Globe',
        color: '#92400e',
        badge: 'المنيو',
        isActive: true,
        isPinned: true,
        clicks: 7850
      },
      {
        id: 'cof-2',
        platformKey: 'whatsapp',
        title: 'طلب محاصيل البن المحمّص وتوصيل سريع',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'توصيل',
        isActive: true,
        clicks: 4320
      },
      {
        id: 'cof-3',
        platformKey: 'instagram',
        title: 'أجواء المقهى ووصفات التقطير على Instagram',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        isActive: true,
        clicks: 5190
      },
      {
        id: 'cof-4',
        platformKey: 'spotify',
        title: 'قائمة موسيقى الصباح الهادئة في المقهى',
        url: 'https://open.spotify.com',
        iconName: 'Brand',
        color: '#1DB954',
        isActive: true,
        clicks: 1640
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #faf5ef 0%, #efe4d6 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.92)',
      textCustom: '#291c14',
      workingHours: {
        labelAr: 'ساعات عمل المقهى',
        labelEn: 'Cafe Hours',
        daysAr: 'يومياً — صباحاً ومساءً',
        daysEn: 'Open Every Day',
        openHour: 8,
        closeHour: 23,
        hoursText: '08:00 — 23:00'
      },
      locationCard: {
        titleAr: 'فرع كاديكوي — شارع المودا',
        titleEn: 'Moda Branch — Kadikoy',
        addressAr: 'بجانب حديقة مودا الساحلية',
        addressEn: 'Moda Street, Kadikoy, Istanbul',
        mapsUrl: 'https://maps.google.com/?q=Moda+Kadikoy+Istanbul'
      },
      galleryImages: [
        safeImg('/assets/templates/specialty-coffee.webp'),
        safeImg('/assets/templates/specialty-coffee.webp'),
        safeImg('/assets/templates/law-office.webp')
      ]
    }
  },

  // 30. LUXURY PERFUME & OUD BOUTIQUE
  {
    id: 'perfume_boutique',
    category: 'business',
    isPublished: true,
    order: 30,
    isFree: false,
    titleAr: 'بوتيك عطور وعود فاخر (Perfume & Oud)',
    titleEn: 'Luxury Oud & Fragrance Boutique',
    badgeAr: 'فاخر • زجاجي ذهبي',
    badgeEn: 'Luxury • Obsidian Gold',
    descriptionAr: 'هوية بصرية راقية لعلامات العطور والعود والبخور بكروت زجاجية داكنة ولمسات ذهبية مع روابط المتجر والطلب السريع.',
    descriptionEn: 'Opulent dark-gold glass card layout for luxury perfume & oud houses with boutique map and quick-order links.',
    icon: 'Sparkles',
    accentColor: '#d97706',
    sampleName: 'دار أثر للعطور والعود | Athar Oud',
    sampleTagline: 'عطور نيش، دهن عود معتّق، وتغليف هدايا ملكي',
    sampleBio: 'تركيبات عطرية فرنسية وشرقية ثابتة تدوم طويلاً، مع شحن مبرد وسريع لجميع المدن وتجربة عينات فاخرة.',
    sampleAvatar: safeImg('/assets/templates/perfume-oud.webp'),
    sampleCover: safeImg('/assets/templates/perfume-oud.webp'),
    themeId: 'luxury-gold',
    layoutStyle: 'glass_cards',
    specialBadge: 'تغليف هدايا مجاني',
    stats: [
      { labelAr: 'عطر حصري', value: '42' },
      { labelAr: 'ثبات العطر', value: '24h+' },
      { labelAr: 'شحن سريع', value: 'VIP' }
    ],
    quickActions: [
      {
        labelAr: 'اطلب عطرك الآن',
        labelEn: 'Order Fragrance',
        icon: 'whatsapp',
        color: '#d97706',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'oud-1',
        platformKey: 'store',
        title: 'تصفح مجموعة العطور والعود في المتجر الإلكتروني',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#d97706',
        badge: 'الأكثر مبيعاً',
        isActive: true,
        isPinned: true,
        clicks: 8140
      },
      {
        id: 'oud-2',
        platformKey: 'whatsapp',
        title: 'استشارة اختيار العطر والطلب الفوري عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'طلب سريع',
        isActive: true,
        clicks: 5620
      },
      {
        id: 'oud-3',
        platformKey: 'snapchat',
        title: 'تغطيات دهن العود والإصدارات المحدودة على سناب',
        url: 'https://snapchat.com',
        iconName: 'Brand',
        color: '#ca8a04',
        isActive: true,
        clicks: 3890
      },
      {
        id: 'oud-4',
        platformKey: 'instagram',
        title: 'صور البوكسات الفاخرة وتجارب العملاء',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        isActive: true,
        clicks: 4410
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #110e0a 0%, #1f170f 100%)',
      cardCustom: 'rgba(34, 26, 18, 0.86)',
      textCustom: '#fef3c7',
      workingHours: {
        labelAr: 'أوقات البوتيك',
        labelEn: 'Boutique Hours',
        daysAr: 'يومياً',
        daysEn: 'Open Daily',
        openHour: 10,
        closeHour: 22,
        hoursText: '10:00 — 22:00'
      },
      locationCard: {
        titleAr: 'بوتيك نيشانتاشي — إسطنبول',
        titleEn: 'Nisantasi Boutique — Istanbul',
        addressAr: 'شارع عبدي إيبكجي، مقابل الساحة',
        addressEn: 'Abdi Ipekci St, Nisantasi',
        mapsUrl: 'https://maps.google.com/?q=Nisantasi+Istanbul'
      },
      galleryImages: [
        safeImg('/assets/templates/perfume-oud.webp'),
        safeImg('/assets/templates/specialty-coffee.webp'),
        safeImg('/assets/templates/specialty-coffee.webp')
      ]
    }
  },

  // 31. COSMETIC DENTAL & SMILE CLINIC
  {
    id: 'dental_cosmetic',
    category: 'business',
    isPublished: true,
    order: 31,
    isFree: false,
    titleAr: 'عيادة أسنان وتجميل فاخرة (Dental Studio)',
    titleEn: 'Cosmetic Dental & Smile Studio',
    badgeAr: 'طبي نقي • مينيمال',
    badgeEn: 'Medical Clean • Dental',
    descriptionAr: 'تصميم طبي هادئ ونظيف لعيادات الأسنان والابتسامة مع بطاقة ساعات الدوام المباشرة وموقع العيادة ورابط حجز المعاينة.',
    descriptionEn: 'Serene clinical layout for cosmetic dentistry and aesthetic clinics with live clinic hours, map pin, and appointment links.',
    icon: 'Stethoscope',
    accentColor: '#0f766e',
    sampleName: 'عيادة سمايل لاين | SmileLine Dental',
    sampleTagline: 'ابتسامة هوليوود، زراعة الأسنان الفورية، وتقويم شفاف',
    sampleBio: 'أحدث تقنيات التصميم الرقمي للابتسامة بأيدي أطباء استشاريين مع متابعة دقيقة قبل وبعد الإجراء.',
    sampleAvatar: safeImg('/assets/templates/dental-clinic.webp'),
    sampleCover: safeImg('/assets/templates/dental-clinic.webp'),
    themeId: 'medical-clinic',
    layoutStyle: 'minimal_clean',
    specialBadge: 'معاينة رقمية 3D',
    stats: [
      { labelAr: 'ابتسامة مكتملة', value: '+4,500' },
      { labelAr: 'طبيب مختص', value: '12' },
      { labelAr: 'تقييم المرضى', value: '4.9 ★' }
    ],
    quickActions: [
      {
        labelAr: 'احجز موعدك الآن',
        labelEn: 'Book Appointment',
        icon: 'whatsapp',
        color: '#0f766e',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'den-1',
        platformKey: 'whatsapp',
        title: 'حجز استشارة ومعاينة الأسنان عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'حجز فوري',
        isActive: true,
        isPinned: true,
        clicks: 7120
      },
      {
        id: 'den-2',
        platformKey: 'instagram',
        title: 'نتائج الابتسامة وحالات قبل وبعد على Instagram',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        badge: 'نتائج حقيقية',
        isActive: true,
        clicks: 5830
      },
      {
        id: 'den-3',
        platformKey: 'calendly',
        title: 'اختيار موعد الكشف الطبي أونلاين',
        url: 'https://calendly.com',
        iconName: 'Calendar',
        color: '#0f766e',
        isActive: true,
        clicks: 2490
      },
      {
        id: 'den-4',
        platformKey: 'phone',
        title: 'الرقم المباشر للاستقبال والطوارئ',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#0f766e',
        isActive: true,
        clicks: 3110
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #f4f9f8 0%, #e7f3f1 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.96)',
      textCustom: '#0f2f2c',
      workingHours: {
        labelAr: 'مواعيد العيادة',
        labelEn: 'Clinic Hours',
        daysAr: 'الإثنين — السبت',
        daysEn: 'Mon — Sat',
        openHour: 9,
        closeHour: 20,
        hoursText: '09:00 — 20:00'
      },
      locationCard: {
        titleAr: 'العيادة الطبية — شيشلي إسطنبول',
        titleEn: 'Medical Center — Sisli, Istanbul',
        addressAr: 'شارع هالاسكارغازي، مبنى 48',
        addressEn: 'Halaskargazi St, Building 48',
        mapsUrl: 'https://maps.google.com/?q=Sisli+Istanbul'
      }
    }
  },

  // 32. TRAVEL AGENCY & VISA SERVICES (FREE)
  {
    id: 'travel_agency',
    category: 'business',
    isPublished: true,
    order: 32,
    isFree: true,
    titleAr: 'وكالة سياحة وسفر وتأشيرات (Travel Agency)',
    titleEn: 'Luxury Travel & Tours Agency',
    badgeAr: 'مجاني • سياحة وسفر',
    badgeEn: 'Free • Travel & Visas',
    descriptionAr: 'قالب مشرق لشركات السياحة والسفر وتنظيم البرامج السياحية مع معرض الوجهات وساعات الدوام وخريطة المكتب.',
    descriptionEn: 'Bright coastal layout for travel agencies and tour operators featuring destination gallery, office hours, and WhatsApp booking.',
    icon: 'Plane',
    accentColor: '#0284c7',
    sampleName: 'أفق للسياحة والسفر | Ofoq Travel',
    sampleTagline: 'برامج سياحية عائلية • حجوزات فنادق وتذاكر طيران وتأشيرات',
    sampleBio: 'نصمم لك رحلة متكاملة في تركيا وأوروبا وماليزيا مع استقبال خاص من المطار وخدمة عملاء على مدار الساعة.',
    sampleAvatar: safeImg('/assets/templates/travel-agency.webp'),
    sampleCover: safeImg('/assets/templates/travel-agency.webp'),
    themeId: 'glass-modern',
    layoutStyle: 'carousel_hero',
    specialBadge: 'مرخّص TURSAB',
    stats: [
      { labelAr: 'وجهة سياحية', value: '+35' },
      { labelAr: 'مسافر سعيد', value: '+9,200' },
      { labelAr: 'دعم الرحلة', value: '24/7' }
    ],
    quickActions: [
      {
        labelAr: 'اطلب برنامجك السياحي',
        labelEn: 'Plan Your Trip',
        icon: 'whatsapp',
        color: '#0284c7',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'trv-1',
        platformKey: 'whatsapp',
        title: 'احصل على عرض سعر لرحلتك فوراً عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'رد سريع',
        isActive: true,
        isPinned: true,
        clicks: 8940
      },
      {
        id: 'trv-2',
        platformKey: 'custom',
        title: 'عروض الصيف وبرامج الشمال التركي وأنطاليا',
        url: 'https://linko.alaareklam.com',
        iconName: 'Globe',
        color: '#0284c7',
        badge: 'عروض الموسم',
        isActive: true,
        clicks: 6120
      },
      {
        id: 'trv-3',
        platformKey: 'instagram',
        title: 'تغطيات يومية للفنادق والجولات السياحية',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        isActive: true,
        clicks: 5410
      },
      {
        id: 'trv-4',
        platformKey: 'telegram',
        title: 'قناة عروض تذاكر الطيران المخفضة',
        url: 'https://t.me',
        iconName: 'Brand',
        color: '#26A5E4',
        isActive: true,
        clicks: 3290
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.94)',
      textCustom: '#0c4a6e',
      workingHours: {
        labelAr: 'أوقات عمل المكتب',
        labelEn: 'Agency Hours',
        daysAr: 'الإثنين — الأحد',
        daysEn: 'Mon — Sun',
        openHour: 9,
        closeHour: 21,
        hoursText: '09:00 — 21:00'
      },
      locationCard: {
        titleAr: 'مكتب تقسيم — إسطنبول',
        titleEn: 'Taksim Office — Istanbul',
        addressAr: 'شارع الجمهورية، الطابق الثالث',
        addressEn: 'Cumhuriyet Ave, Floor 3, Taksim',
        mapsUrl: 'https://maps.google.com/?q=Taksim+Istanbul'
      },
      galleryImages: [
        safeImg('/assets/templates/travel-agency.webp'),
        safeImg('/assets/templates/luxury-cars.webp'),
        safeImg('/assets/templates/specialty-coffee.webp')
      ]
    }
  },

  // 33. ELECTRONICS & SMARTPHONE REPAIR CENTER
  {
    id: 'electronics_repair',
    category: 'tech',
    isPublished: true,
    order: 33,
    isFree: false,
    titleAr: 'مركز صيانة هواتف وإلكترونيات (Tech Repair)',
    titleEn: 'Smartphone & Tech Repair Center',
    badgeAr: 'تقني • Bento Grid',
    badgeEn: 'Tech Grid • Repair',
    descriptionAr: 'قالب عملي بشبكة Bento لمتاجر الجوالات ومراكز الصيانة مع ساعات العمل، موقع الفرع، وروابط الاستعلام عن حالة الصيانة.',
    descriptionEn: 'Crisp Bento grid template for smartphone shops & repair labs with live hours, store location, and instant support links.',
    icon: 'Smartphone',
    accentColor: '#2563eb',
    sampleName: 'تك فيكس للصيانة | TechFix Lab',
    sampleTagline: 'صيانة فورية لأجهزة iPhone و Samsung و MacBook بضمان حقيقي',
    sampleBio: 'قطع غيار أصلية، تبديل شاشات وبطاريات خلال 30 دقيقة، واسترجاع بيانات بأحدث أجهزة الفحص الدقيق.',
    sampleAvatar: safeImg('/assets/templates/law-office.webp'),
    sampleCover: safeImg('/assets/templates/law-office.webp'),
    themeId: 'tech-dark',
    layoutStyle: 'bento_grid',
    specialBadge: 'ضمان 6 أشهر',
    stats: [
      { labelAr: 'جهاز تم إصلاحه', value: '+11K' },
      { labelAr: 'متوسط الصيانة', value: '30m' },
      { labelAr: 'تقييم جوجل', value: '4.9 ★' }
    ],
    quickActions: [
      {
        labelAr: 'استفسر عن تكلفة الصيانة',
        labelEn: 'Get Repair Quote',
        icon: 'whatsapp',
        color: '#2563eb',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'rep-1',
        platformKey: 'whatsapp',
        title: 'اسأل عن سعر الصيانة وقطع الغيار عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'تسعير فوري',
        isActive: true,
        isPinned: true,
        clicks: 5430
      },
      {
        id: 'rep-2',
        platformKey: 'store',
        title: 'متجر الإكسسوارات والشواحن الأصلية',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#2563eb',
        isActive: true,
        clicks: 3120
      },
      {
        id: 'rep-3',
        platformKey: 'tiktok',
        title: 'فيديوهات صيانة وتجديد الأجهزة على TikTok',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#0f172a',
        isActive: true,
        clicks: 4290
      },
      {
        id: 'rep-4',
        platformKey: 'phone',
        title: 'الاتصال بمركز الصيانة مباشرة',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#2563eb',
        isActive: true,
        clicks: 1980
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #0b1120 0%, #111827 100%)',
      cardCustom: 'rgba(30, 41, 59, 0.86)',
      textCustom: '#f8fafc',
      workingHours: {
        labelAr: 'ساعات استقبال الأجهزة',
        labelEn: 'Lab Hours',
        daysAr: 'الإثنين — السبت',
        daysEn: 'Mon — Sat',
        openHour: 10,
        closeHour: 20,
        hoursText: '10:00 — 20:00'
      },
      locationCard: {
        titleAr: 'فرع الفاتح — مركز الإلكترونيات',
        titleEn: 'Fatih Tech Center — Istanbul',
        addressAr: 'شارع فوزي باشا، الطابق الأرضي',
        addressEn: 'Fevzipasa Ave, Ground Floor',
        mapsUrl: 'https://maps.google.com/?q=Fatih+Istanbul'
      }
    }
  },

  // 34. INTERIOR DESIGN & ARCHITECTURE STUDIO
  {
    id: 'interior_design',
    category: 'creative',
    isPublished: true,
    order: 34,
    isFree: false,
    titleAr: 'استوديو تصميم داخلي وعمارة (Interior Studio)',
    titleEn: 'Interior Design & Architecture Studio',
    badgeAr: 'معماري • معرض أعمال',
    badgeEn: 'Architectural • Portfolio',
    descriptionAr: 'تصميم معماري راقٍ بدرجات الحجر والفحم لمكاتب الديكور والتصميم الداخلي مع معرض مشاريع وخريطة الاستوديو.',
    descriptionEn: 'Minimal warm-stone portfolio layout for interior designers and architects with visual gallery and studio booking.',
    icon: 'Compass',
    accentColor: '#78716c',
    sampleName: 'استوديو خطوة للعمارة | Khatwa Studio',
    sampleTagline: 'تصميم داخلي للفلل والمكاتب والمطاعم • إشراف وتنفيذ متكامل',
    sampleBio: 'نحوّل المساحات إلى تجربة معيشية هادئة وعملية بتفاصيل معمارية دقيقة ومواد طبيعية مختارة.',
    sampleAvatar: safeImg('/assets/templates/law-office.webp'),
    sampleCover: safeImg('/assets/templates/law-office.webp'),
    themeId: 'minimal-white',
    layoutStyle: 'masonry_gallery',
    specialBadge: 'مشاريع سكنية وتجارية',
    stats: [
      { labelAr: 'مشروع منفّذ', value: '+140' },
      { labelAr: 'جائزة تصميم', value: '9' },
      { labelAr: 'مدن العمل', value: '6' }
    ],
    quickActions: [
      {
        labelAr: 'اطلب عرض تصميم',
        labelEn: 'Request Proposal',
        icon: 'whatsapp',
        color: '#57534e',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'int-1',
        platformKey: 'custom',
        title: 'ملف سابقة الأعمال والمشاريع المنفّذة (Portfolio PDF)',
        url: 'https://linko.alaareklam.com',
        iconName: 'Globe',
        color: '#57534e',
        badge: 'ملف أعمال',
        isActive: true,
        isPinned: true,
        clicks: 4920
      },
      {
        id: 'int-2',
        platformKey: 'whatsapp',
        title: 'احجز جلسة استشارة لمساحتك عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        isActive: true,
        clicks: 3810
      },
      {
        id: 'int-3',
        platformKey: 'instagram',
        title: 'لقطات قبل وبعد وتفاصيل الخامات على Instagram',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        isActive: true,
        clicks: 6250
      },
      {
        id: 'int-4',
        platformKey: 'linkedin',
        title: 'تواصل الشركات والمطورين العقاريين',
        url: 'https://linkedin.com',
        iconName: 'Brand',
        color: '#0A66C2',
        isActive: true,
        clicks: 1410
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #f5f5f4 0%, #e7e5e4 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.94)',
      textCustom: '#1c1917',
      workingHours: {
        labelAr: 'أوقات الاستوديو',
        labelEn: 'Studio Hours',
        daysAr: 'الإثنين — الجمعة',
        daysEn: 'Mon — Fri',
        openHour: 9,
        closeHour: 18,
        hoursText: '09:00 — 18:00'
      },
      locationCard: {
        titleAr: 'استوديو التصميم — كراكوي',
        titleEn: 'Design Studio — Karakoy',
        addressAr: 'حي كراكوي الإبداعي، الطابق الثاني',
        addressEn: 'Karakoy Creative Quarter, Floor 2',
        mapsUrl: 'https://maps.google.com/?q=Karakoy+Istanbul'
      },
      galleryImages: [
        safeImg('/assets/templates/law-office.webp'),
        safeImg('/assets/templates/dental-clinic.webp'),
        safeImg('/assets/templates/law-office.webp')
      ]
    }
  },

  // 35. LUXURY FLOWERS & GIFT BOUTIQUE
  {
    id: 'luxury_gifts',
    category: 'lifestyle',
    isPublished: true,
    order: 35,
    isFree: false,
    titleAr: 'تنسيق ورد وهدايا فاخرة (Floral & Gifts)',
    titleEn: 'Luxury Florist & Bespoke Gifts',
    badgeAr: 'ناعم أنيق • هدايا',
    badgeEn: 'Soft Editorial • Florist',
    descriptionAr: 'قالب راقٍ لمحلات الورد الطبيعي والهدايا والشوكولاتة الفاخرة مع توصيل نفس اليوم، معرض الصور، وموقع المحل.',
    descriptionEn: 'Delicate blush-rose layout for florists and luxury gift boutiques with same-day delivery links and photo gallery.',
    icon: 'Gift',
    accentColor: '#be185d',
    sampleName: 'بتلات للورد والهدايا | Petals Atelier',
    sampleTagline: 'باقات ورد طبيعي، تنسيق مناسبات، وتوصيل خلال ساعتين',
    sampleBio: 'ننسّق باقات فنية بورد طبيعي مستورد يومياً مع بطاقات إهداء مكتوبة بعناية وتغليف فاخر لكل مناسباتكم.',
    sampleAvatar: safeImg('/assets/templates/specialty-coffee.webp'),
    sampleCover: safeImg('/assets/templates/specialty-coffee.webp'),
    themeId: 'beauty-center',
    layoutStyle: 'arch_hero',
    specialBadge: 'توصيل خلال ساعتين',
    quickActions: [
      {
        labelAr: 'اطلب باقة الآن',
        labelEn: 'Order Bouquet',
        icon: 'whatsapp',
        color: '#be185d',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'gif-1',
        platformKey: 'whatsapp',
        title: 'طلب باقة فورية وتوصيل بنفس اليوم عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'توصيل سريع',
        isActive: true,
        isPinned: true,
        clicks: 6890
      },
      {
        id: 'gif-2',
        platformKey: 'instagram',
        title: 'كتالوج الباقات والتنسيقات اليومية على Instagram',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        badge: 'جديد اليوم',
        isActive: true,
        clicks: 7420
      },
      {
        id: 'gif-3',
        platformKey: 'store',
        title: 'بوكسات الشوكولاتة والهدايا الفاخرة',
        url: 'https://linko.alaareklam.com',
        iconName: 'ShoppingBag',
        color: '#be185d',
        isActive: true,
        clicks: 3650
      },
      {
        id: 'gif-4',
        platformKey: 'snapchat',
        title: 'كواليس تنسيق المناسبات والخطوبة',
        url: 'https://snapchat.com',
        iconName: 'Brand',
        color: '#ca8a04',
        isActive: true,
        clicks: 2210
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #fff5f8 0%, #fce7f3 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.94)',
      textCustom: '#4c0519',
      workingHours: {
        labelAr: 'أوقات التوصيل والمحل',
        labelEn: 'Shop & Delivery Hours',
        daysAr: 'يومياً طوال الأسبوع',
        daysEn: 'Open Daily',
        openHour: 9,
        closeHour: 22,
        hoursText: '09:00 — 22:00'
      },
      locationCard: {
        titleAr: 'معرض بتلات — بشكتاش',
        titleEn: 'Petals Atelier — Besiktas',
        addressAr: 'شارع أكاريتلار، رقم 24',
        addressEn: 'Akaretler St, No 24, Besiktas',
        mapsUrl: 'https://maps.google.com/?q=Besiktas+Istanbul'
      },
      galleryImages: [
        safeImg('/assets/templates/specialty-coffee.webp'),
        safeImg('/assets/templates/perfume-oud.webp'),
        safeImg('/assets/templates/specialty-coffee.webp')
      ]
    }
  },

  // 36. VIDEO PRODUCTION & CREATIVE MEDIA STUDIO
  {
    id: 'media_studio',
    category: 'creative',
    isPublished: true,
    order: 36,
    isFree: false,
    titleAr: 'استوديو إنتاج فيديو وتسويق (Media Studio)',
    titleEn: 'Film Production & Creative Media Hub',
    badgeAr: 'فيديو مباشر • سينمائي',
    badgeEn: 'Inline Video • Studio',
    descriptionAr: 'قالب جريء لاستوديوهات التصوير والإنتاج المرئي مع مشغل فيديو يوتيوب مدمج داخل الصفحة ومعرض لقطات وروابط الحجز.',
    descriptionEn: 'Bold cinema-grade layout for video production studios featuring an inline YouTube showreel player and booking links.',
    icon: 'Clapperboard',
    accentColor: '#e11d48',
    sampleName: 'فريم للإنتاج المرئي | Frame Studio',
    sampleTagline: 'إعلانات تجارية، ريلز احترافية، وتغطية مؤتمرات بدقة 4K',
    sampleBio: 'فريق تصوير ومونتاج وإخراج إبداعي يساعد العلامات التجارية على صناعة محتوى بصري يضاعف التفاعل والمبيعات.',
    sampleAvatar: safeImg('/assets/templates/luxury-cars.webp'),
    sampleCover: safeImg('/assets/templates/luxury-cars.webp'),
    themeId: 'black-premium',
    layoutStyle: 'full_cover_hero',
    specialBadge: 'إنتاج 4K سينمائي',
    stats: [
      { labelAr: 'إعلان وفيديو', value: '+320' },
      { labelAr: 'مشاهدة محققة', value: '48M+' },
      { labelAr: 'علامة تجارية', value: '+90' }
    ],
    quickActions: [
      {
        labelAr: 'احجز جلسة تصوير',
        labelEn: 'Book Production',
        icon: 'whatsapp',
        color: '#e11d48',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'med-1',
        platformKey: 'youtube',
        title: 'شاهد الشوريل السنوي وأحدث الإعلانات (4K)',
        url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
        iconName: 'Brand',
        color: '#FF0000',
        badge: 'Showreel',
        isActive: true,
        isPinned: true,
        clicks: 9120
      },
      {
        id: 'med-2',
        platformKey: 'whatsapp',
        title: 'اطلب عرض سعر لتصوير إعلانك أو باقة ريلز',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'عرض سعر',
        isActive: true,
        clicks: 5410
      },
      {
        id: 'med-3',
        platformKey: 'instagram',
        title: 'نماذج الريلز وكواليس التصوير على Instagram',
        url: 'https://instagram.com',
        iconName: 'Brand',
        color: '#E1306C',
        isActive: true,
        clicks: 6390
      },
      {
        id: 'med-4',
        platformKey: 'tiktok',
        title: 'تحديات المونتاج واللقطات الإبداعية',
        url: 'https://tiktok.com',
        iconName: 'Brand',
        color: '#111827',
        isActive: true,
        clicks: 4120
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #09090b 0%, #1c1017 100%)',
      cardCustom: 'rgba(28, 22, 26, 0.88)',
      textCustom: '#fafafa',
      youtubeVideoUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      youtubeEmbedId: 'aqz-KE-bpKQ',
      youtubeTitle: 'الشوريل التعريفي — Frame Studio 4K',
      galleryImages: [
        safeImg('/assets/templates/luxury-cars.webp'),
        safeImg('/assets/templates/perfume-oud.webp'),
        safeImg('/assets/templates/travel-agency.webp')
      ]
    }
  },

  // 37. INTERNATIONAL LOGISTICS & CARGO SHIPPING
  {
    id: 'logistics_shipping',
    category: 'business',
    isPublished: true,
    order: 37,
    isFree: false,
    titleAr: 'شحن دولي وتخليص جمركي (Cargo & Logistics)',
    titleEn: 'Global Cargo & Customs Logistics',
    badgeAr: 'تجاري • شحن دولي',
    badgeEn: 'Corporate • Logistics',
    descriptionAr: 'واجهة منظمة لشركات الشحن البحري والجوي والاستيراد مع أوقات العمل المباشرة وموقع المستودع وروابط تتبع الشحنات.',
    descriptionEn: 'Clear corporate card for freight forwarders and cargo companies with tracking links, live hours, and warehouse map.',
    icon: 'Truck',
    accentColor: '#d97706',
    sampleName: 'مسار للشحن الدولي | Masar Cargo',
    sampleTagline: 'شحن جوي وبحري وبري من تركيا إلى الخليج وأوروبا وأمريكا',
    sampleBio: 'استلام من المصانع، تغليف احترافي، تخليص جمركي كامل، وتوصيل من الباب إلى الباب مع تتبع مباشر للشحنة.',
    sampleAvatar: safeImg('/assets/templates/law-office.webp'),
    sampleCover: safeImg('/assets/templates/law-office.webp'),
    themeId: 'corporate',
    layoutStyle: 'classic_list',
    specialBadge: 'تتبع مباشر للشحنات',
    stats: [
      { labelAr: 'دولة شحن', value: '+45' },
      { labelAr: 'شحنة شهرياً', value: '3,400' },
      { labelAr: 'التزام الموعد', value: '99%' }
    ],
    quickActions: [
      {
        labelAr: 'احسب تكلفة الشحن',
        labelEn: 'Calculate Shipping',
        icon: 'whatsapp',
        color: '#d97706',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'log-1',
        platformKey: 'whatsapp',
        title: 'حاسبة أسعار الشحن وحجز استلام البضائع واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'تسعير فوري',
        isActive: true,
        isPinned: true,
        clicks: 6280
      },
      {
        id: 'log-2',
        platformKey: 'custom',
        title: 'تتبع حالة شحنتك برقم البوليصة (Track Order)',
        url: 'https://linko.alaareklam.com',
        iconName: 'Globe',
        color: '#d97706',
        badge: 'تتبع',
        isActive: true,
        clicks: 4950
      },
      {
        id: 'log-3',
        platformKey: 'email',
        title: 'إرسال فواتير وقوائم التعبئة لقسم التخليص',
        url: 'mailto:cargo@linko.alaareklam.com',
        iconName: 'Mail',
        color: '#1e3a8a',
        isActive: true,
        clicks: 1840
      },
      {
        id: 'log-4',
        platformKey: 'phone',
        title: 'الخط التجاري المباشر لإدارة المستودعات',
        url: 'tel:+905000000000',
        iconName: 'Phone',
        color: '#0f172a',
        isActive: true,
        clicks: 2410
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)',
      cardCustom: 'rgba(30, 41, 59, 0.88)',
      textCustom: '#f8fafc',
      workingHours: {
        labelAr: 'أوقات استلام الشحنات',
        labelEn: 'Warehouse Hours',
        daysAr: 'الإثنين — السبت',
        daysEn: 'Mon — Sat',
        openHour: 8,
        closeHour: 19,
        hoursText: '08:00 — 19:00'
      },
      locationCard: {
        titleAr: 'المستودع الرئيسي — إيكيتللي',
        titleEn: 'Main Hub — Ikitelli Logistics',
        addressAr: 'المنطقة اللوجستية المنظمة، بوابة 4',
        addressEn: 'Ikitelli Logistics Zone, Gate 4',
        mapsUrl: 'https://maps.google.com/?q=Ikitelli+Istanbul'
      }
    }
  },

  // 38. LANGUAGE & SKILLS ACADEMY (FREE)
  {
    id: 'language_academy',
    category: 'business',
    isPublished: true,
    order: 38,
    isFree: true,
    titleAr: 'أكاديمية لغات وتدريب مهني (Language Academy)',
    titleEn: 'Language & Career Training Academy',
    badgeAr: 'مجاني • تعليم وتدريب',
    badgeEn: 'Free • Academy',
    descriptionAr: 'قالب تعليمي عصري لمعاهد اللغات ومراكز التدريب مع اختبار تحديد المستوى، ساعات الدوام، وموقع المعهد.',
    descriptionEn: 'Modern Bento layout for language institutes and training academies with placement test, hours, and campus map.',
    icon: 'GraduationCap',
    accentColor: '#4f46e5',
    sampleName: 'أكاديمية بيان للغات | Bayan Academy',
    sampleTagline: 'اللغة الإنجليزية، التركية، والألمانية • حضوري وأونلاين',
    sampleBio: 'برامج محادثة مكثّفة، تحضير لاختبارات IELTS و TÖMER، ومدربون معتمدون بمتابعة أسبوعية لمستوى كل طالب.',
    sampleAvatar: safeImg('/assets/templates/law-office.webp'),
    sampleCover: safeImg('/assets/templates/law-office.webp'),
    themeId: 'creative-creator',
    layoutStyle: 'bento_grid',
    specialBadge: 'شهادات معتمدة',
    stats: [
      { labelAr: 'خريج وطالب', value: '+6,800' },
      { labelAr: 'مدرب معتمد', value: '28' },
      { labelAr: 'نسبة النجاح', value: '97%' }
    ],
    quickActions: [
      {
        labelAr: 'سجّل في اختبار المستوى',
        labelEn: 'Free Level Test',
        icon: 'whatsapp',
        color: '#4f46e5',
        url: 'https://wa.me/905000000000'
      }
    ],
    sampleLinks: [
      {
        id: 'aca-1',
        platformKey: 'whatsapp',
        title: 'حجز اختبار تحديد المستوى المجاني عبر واتساب',
        url: 'https://wa.me/905000000000',
        iconName: 'Brand',
        color: '#25D366',
        badge: 'مجاني',
        isActive: true,
        isPinned: true,
        clicks: 7340
      },
      {
        id: 'aca-2',
        platformKey: 'custom',
        title: 'جدول المجموعات الجديدة ومواعيد الدورات',
        url: 'https://linko.alaareklam.com',
        iconName: 'Calendar',
        color: '#4f46e5',
        badge: 'التسجيل مفتوح',
        isActive: true,
        clicks: 4820
      },
      {
        id: 'aca-3',
        platformKey: 'youtube',
        title: 'دروس مجانية ومهارات المحادثة على YouTube',
        url: 'https://youtube.com',
        iconName: 'Brand',
        color: '#FF0000',
        isActive: true,
        clicks: 5610
      },
      {
        id: 'aca-4',
        platformKey: 'telegram',
        title: 'مجموعة التمارين والمفردات اليومية للطلاب',
        url: 'https://t.me',
        iconName: 'Brand',
        color: '#26A5E4',
        isActive: true,
        clicks: 3940
      }
    ],
    meta: {
      bgCustom: 'linear-gradient(180deg, #f5f3ff 0%, #ede9fe 100%)',
      cardCustom: 'rgba(255, 255, 255, 0.95)',
      textCustom: '#1e1b4b',
      workingHours: {
        labelAr: 'ساعات التسجيل والمعهد',
        labelEn: 'Campus Hours',
        daysAr: 'الإثنين — السبت',
        daysEn: 'Mon — Sat',
        openHour: 9,
        closeHour: 21,
        hoursText: '09:00 — 21:00'
      },
      locationCard: {
        titleAr: 'مقر الأكاديمية — شيرين إيفلر',
        titleEn: 'Academy Campus — Sirinevler',
        addressAr: 'بجانب محطة المتروبوس، الطابق الرابع',
        addressEn: 'Next to Metrobus Station, Floor 4',
        mapsUrl: 'https://maps.google.com/?q=Sirinevler+Istanbul'
      }
    }
  }
];
