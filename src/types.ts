export type PlanType = 'free' | 'pro' | 'business';

export type PlatformKey = 
  | 'whatsapp' 
  | 'instagram' 
  | 'facebook' 
  | 'tiktok' 
  | 'youtube' 
  | 'snapchat' 
  | 'linkedin' 
  | 'telegram' 
  | 'twitter' 
  | 'spotify' 
  | 'github' 
  | 'calendly' 
  | 'store' 
  | 'phone' 
  | 'email' 
  | 'map' 
  | 'custom';

export interface LinkItem {
  id: string;
  platformKey: PlatformKey;
  title: string;
  url: string;
  deepLink?: string;
  iconName: string;
  color: string;
  badge?: string;
  isActive: boolean;
  isPinned?: boolean;
  clicks: number;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  priceLabel?: string;
  originalPrice?: number;
  imageUrl?: string;
  actionUrl: string;
  actionLabel: string;
  badge?: string;
  deliveryTime?: string;
  features?: string[];
  category?: string;
  isActive: boolean;
}

export interface BookingItem {
  id: string;
  title: string;
  durationMinutes: number;
  price: number;
  currency: string;
  description: string;
  availableDays: string[];
  availableTimes: string[];
  isActive: boolean;
}

export interface BookingRequest {
  id: string;
  serviceTitle: string;
  clientName: string;
  clientPhone: string;
  clientNotes?: string;
  selectedDate: string;
  selectedTime: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface ContactInfo {
  phone: string;
  email: string;
  whatsapp: string;
  address: string;
  company: string;
  jobTitle: string;
  website: string;
}

export interface CalendarEventConfig {
  title: string;
  description: string;
  location: string;
  startDate: string; // ISO string
  durationMinutes: number;
}

export type FontFamilyOption =
  | 'cairo'
  | 'tajawal'
  | 'amiri'
  | 'playfair'
  | 'outfit'
  | 'sans'
  | 'serif'
  | 'mono';

export type NfcTapMode = 'bio_page' | 'direct_vcard' | 'direct_whatsapp' | 'services_menu';
export type NfcCardStyle = 'obsidian_gold' | 'pearl_minimal' | 'brushed_titanium' | 'royal_gradient';

export interface ThemeConfig {
  id: string;
  nameAr: string;
  nameEn: string;
  category: 'luxury' | 'business' | 'creative' | 'minimal' | 'industry' | 'tech';
  background: string;
  cardBg: string;
  cardBorder: string;
  cardHover: string;
  textColor: string;
  subtextColor: string;
  accentColor: string;
  buttonRadius: 'rounded-lg' | 'rounded-xl' | 'rounded-2xl' | 'rounded-3xl' | 'rounded-full' | 'rounded-none';
  fontFamily: 'cairo' | 'sans' | 'serif' | 'mono';
  glassBlur: boolean;
  glowEffect?: string;
}

export type LayoutStyle =
  | 'classic_list'
  | 'bento_grid'
  | 'glass_cards'
  | 'neon_glow'
  | 'minimal_clean'
  | 'arch_hero'
  | 'masonry_gallery'
  | 'full_cover_hero'
  | 'serif_editorial'
  | 'carousel_hero'
  | 'retro_neon';

export type TemplateCategory = 'business' | 'creative' | 'lifestyle' | 'events_faith' | 'tech';

export type BusinessActivity =
  | 'agency'                  // وكالة إعلانات وتسويق
  | 'real_estate'             // عقارات واستثمار وسياحة
  | 'medical'                 // عيادات وأطباء وتجميل
  | 'restaurant'              // مطاعم وكافيهات ومنيو
  | 'creator'                 // صناع محتوى ومؤثرين (Bento Grid)
  | 'ecommerce'               // متاجر وأزياء ومجوهرات
  | 'gamer'                   // صانع محتوى ألعاب وبث مباشر
  | 'wedding'                 // دعوات زفاف ومناسبات خاصة
  | 'photography'             // مصور فوتوغرافي ومعرض أعمال
  | 'beauty_creator'          // تجميل وعناية بالبشرة ومحتوى جمالي
  | 'musician'                // موسيقي وفنان وألبومات
  | 'fitness_coach'           // مدرب لياقة وبرامج تدريب
  | 'fashion_designer'        // مصمم أزياء ودار عرض
  | 'influencer'              // مؤثر اجتماعي وشراكات
  | 'podcaster'               // بودكاست وصوتيات
  | 'artist_illustrator'      // فنان تشكيلي ورسام رقمي
  | 'chef_food_blogger'       // شيف ومدون طعام وصفات
  | 'travel_blogger'          // مدون سفر ورحلات
  | 'coach_consultant'        // مستشار أعمال ومدرب قيادة
  | 'education_teacher'       // معلم ودورات تعليمية
  | 'developer_portfolio'     // مطور برمجيات ومشاريع تقنية
  | 'barber_salon'            // صالون حلاقة وعناية رجالية
  | 'real_estate_agent_card'  // بطاقة وكيل عقاري شخصي
  | 'nonprofit_charity'       // جمعية خيرية ومبادرات تبرع
  | 'event_organizer'         // منظم فعاليات وتذاكر مؤتمرات
  | 'islamic_content'         // محتوى ديني هادئ ومواقيت
  | 'law_consulting'          // محاماة واستشارات قانونية
  | 'car_showroom'            // معرض سيارات وتأجير VIP
  | 'specialty_coffee'        // مقهى مختص ومحمصة قهوة
  | 'perfume_boutique'        // بوتيك عطور وعود فاخر
  | 'dental_cosmetic'         // عيادة أسنان وتجميل فاخرة
  | 'travel_agency'           // وكالة سياحة وسفر وتأشيرات
  | 'electronics_repair'      // مركز صيانة هواتف وإلكترونيات
  | 'interior_design'         // استوديو تصميم داخلي وعمارة
  | 'luxury_gifts'            // تنسيق ورد وهدايا فاخرة
  | 'media_studio'            // استوديو إنتاج فيديو وتسويق
  | 'logistics_shipping'      // شحن دولي وتخليص جمركي
  | 'language_academy';       // أكاديمية لغات وتدريب مهني

export interface TenantProfile {
  id: string;
  ownerEmail: string;
  slug: string;
  displayName: string;
  tagline: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  templateId?: string;
  businessActivity?: BusinessActivity;
  backgroundType?: 'color' | 'image' | 'video';
  backgroundMediaUrl?: string;
  enableAnimations?: boolean;
  animationStyle?: 'glow' | 'floating' | 'pulse' | 'particles';
  layoutStyle?: LayoutStyle;
  isVerified: boolean;
  plan: PlanType;
  themeId: string;
  customTheme?: Partial<ThemeConfig>;
  contactInfo: ContactInfo;
  calendarEvent?: CalendarEventConfig;
  links: LinkItem[];
  services: ServiceItem[];
  bookings: BookingItem[];
  bookingRequests: BookingRequest[];
  socialRow: PlatformKey[];
  showServices: boolean;
  enableBooking: boolean;
  enableVCard: boolean;
  enableWebShare: boolean;
  enableCalendar: boolean;
  fontFamily?: FontFamilyOption;
  nfcMode?: NfcTapMode;
  nfcCardStyle?: NfcCardStyle;
  hideBranding?: boolean;
  enablePageSearch?: boolean;
  showDesktopQr?: boolean;
  faviconUrl?: string;
  enablePwaInstall?: boolean;
  publicDefaultLang?: 'ar' | 'en' | 'tr';
  publicAdditionalLangs?: ('ar' | 'en' | 'tr')[];
  showPublicLangSwitcher?: boolean;
  customDomain?: string;
  customDomainStatus?: 'none' | 'pending' | 'active';
  totalViews: number;
  totalClicks: number;
  inquiriesCount?: number;
  vcardCount?: number;
  nfcTapsCount?: number;
  createdAt: string;
}
