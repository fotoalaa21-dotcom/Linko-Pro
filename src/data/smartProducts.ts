import metalCardImg from '../assets/images/nfc_metal_card_1798818551171.jpg';
import qrStandImg from '../assets/images/nfc_qr_stand_1798818549064.jpg';
import phoneTagImg from '../assets/images/nfc_phone_tag_1798818550200.jpg';
import bagTagImg from '../assets/images/nfc_bag_tag_1798818551107.jpg';
import wristbandImg from '../assets/images/nfc_wristband_1798818551324.jpg';
import petTagImg from '../assets/images/nfc_pet_tag_1798818553004.jpg';

export type SmartProductCategory = 'all' | 'cards' | 'stands' | 'accessories' | 'wearables';

export interface SmartProductItem {
  id: string;
  category: Exclude<SmartProductCategory, 'all'>;
  imageUrl?: string;
  visualVariant: 'photo' | 'team_id' | 'car_qr' | 'setup_bundle';
  hasDiscount?: boolean;
  priceUsd: number;
  oldPriceUsd?: number;
  titleAr: string;
  titleEn: string;
  titleTr: string;
  categoryLabelAr: string;
  categoryLabelEn: string;
  categoryLabelTr: string;
  descAr: string;
  descEn: string;
  descTr: string;
  featuresAr: string[];
  featuresEn: string[];
  featuresTr: string[];
}

export const SMART_PRODUCT_CATEGORIES: Array<{
  key: SmartProductCategory;
  ar: string;
  en: string;
  tr: string;
}> = [
  { key: 'all', ar: 'كل المنتجات', en: 'All Products', tr: 'Tüm Ürünler' },
  { key: 'cards', ar: 'بطاقات NFC', en: 'NFC Cards', tr: 'NFC Kartlar' },
  { key: 'stands', ar: 'ستاندات QR', en: 'QR Stands', tr: 'QR Standlar' },
  { key: 'accessories', ar: 'إكسسوارات ذكية', en: 'Smart Tags', tr: 'Akıllı Etiketler' },
  { key: 'wearables', ar: 'أساور وحماية', en: 'Wearables', tr: 'Bileklikler' },
];

export const SMART_PRODUCTS_CATALOG: SmartProductItem[] = [
  {
    id: 'metal-nfc-card',
    category: 'cards',
    imageUrl: metalCardImg,
    visualVariant: 'photo',
    hasDiscount: true,
    priceUsd: 24,
    oldPriceUsd: 35,
    titleAr: 'بطاقة Linko Pro المعدنية الفاخرة NFC',
    titleEn: 'Linko Pro Brushed Metal NFC Card',
    titleTr: 'Linko Pro Metal NFC Kartvizit',
    categoryLabelAr: 'بطاقات NFC',
    categoryLabelEn: 'NFC Cards',
    categoryLabelTr: 'NFC Kartlar',
    descAr: 'بطاقة أعمال ذكية من المعدن الأسود والروز جولد بحفر ليزري دقيق مع رمز QR خلفي — تفتح صفحتك بلمسة واحدة.',
    descEn: 'Precision laser-engraved matte black & rose-gold metal card with backup QR code — instant 1-tap sharing.',
    descTr: 'Lazer işleme siyah ve rose-gold metal kartvizit; yedek QR kod ile tek dokunuşla paylaşım.',
    featuresAr: [
      'متوافقة مع آيفون وأندرويد بدون تطبيق',
      'حفر شعارك واسمك بالليزر عالي الدقة',
      'تحديث البيانات من لوحة التحكم في أي وقت',
    ],
    featuresEn: [
      'Works on iPhone & Android with no app needed',
      'Custom laser engraving for your logo and name',
      'Edit links & contacts anytime from your dashboard',
    ],
    featuresTr: [
      'iPhone ve Android ile uygulama gerektirmeden çalışır',
      'Logo ve isim için özel lazer kazıma',
      'Panelinizden bilgilerinizi dilediğiniz zaman güncelleyin',
    ],
  },
  {
    id: 'table-qr-nfc-stand',
    category: 'stands',
    imageUrl: qrStandImg,
    visualVariant: 'photo',
    hasDiscount: true,
    priceUsd: 19,
    oldPriceUsd: 28,
    titleAr: 'ستاند طاولات وكاشير ذكي QR + NFC',
    titleEn: 'Smart Countertop QR & NFC Stand',
    titleTr: 'Akıllı Masaüstü QR & NFC Standı',
    categoryLabelAr: 'ستاندات QR',
    categoryLabelEn: 'QR Stands',
    categoryLabelTr: 'QR Standlar',
    descAr: 'ستاند أكريليك وقاعدة معدنية مصممة للمطاعم والكافيهات والعيادات لفتح المنيو أو صفحة الدفع وتقييم جوجل فوراً.',
    descEn: 'Minimalist frosted acrylic & aluminum stand for cafes, restaurants, and clinics — scan or tap for menu, payment & reviews.',
    descTr: 'Kafe, restoran ve klinikler için şık akrilik ve alüminyum stand; menü, ödeme ve Google yorumları için ideal.',
    featuresAr: [
      'كود QR مطبوع + شريحة NFC مدمجة في القاعدة',
      'مثالي للمنيو، الواي فاي، وتقييمات Google Maps',
      'تصميم ثابت وأنيق مقاوم للماء والخدوش',
    ],
    featuresEn: [
      'Printed high-contrast QR + embedded NFC chip',
      'Ideal for digital menus, Wi-Fi & Google Reviews',
      'Water-resistant minimalist countertop build',
    ],
    featuresTr: [
      'Yüksek kontrastlı QR kod + dahili NFC çip',
      'Dijital menü, Wi-Fi ve Google yorumları için ideal',
      'Suya dayanıklı şık masaüstü tasarım',
    ],
  },
  {
    id: 'phone-tag-sticker',
    category: 'accessories',
    imageUrl: phoneTagImg,
    visualVariant: 'photo',
    hasDiscount: true,
    priceUsd: 8,
    oldPriceUsd: 12,
    titleAr: 'استيكر Linko Phone Tag الذكي للموبايل',
    titleEn: 'Linko Smart Phone NFC Tap Tag',
    titleTr: 'Linko Akıllı Telefon NFC Etiketi',
    categoryLabelAr: 'إكسسوارات ذكية',
    categoryLabelEn: 'Smart Tags',
    categoryLabelTr: 'Akıllı Etiketler',
    descAr: 'دائرة رفيعة مقاومة للماء تثبت على ظهر الهاتف أو الكفر لمشاركة حساباتك وجهات اتصالك خلال ثانية.',
    descEn: 'Ultra-thin epoxy NFC tap disc for the back of your smartphone or case — share your profile in a tap.',
    descTr: 'Telefon veya kılıf arkasına yapışan ultra ince suya dayanıklı NFC etiketi.',
    featuresAr: [
      'لاصق 3M قوي وآمن على جميع الهواتف',
      'حماية مضادة للتشويش المعدني Anti-Metal',
      'متوفر بلون روز جولد ووردي مطفي وأسود',
    ],
    featuresEn: [
      'Strong 3M adhesive safe for phones and cases',
      'Built-in anti-metal shielding layer',
      'Available in rose-gold, blush pink, and matte black',
    ],
    featuresTr: [
      'Telefon ve kılıflar için güçlü 3M yapışkan',
      'Metal parazit önleyici özel katman',
      'Rose-gold, pudra pembe ve mat siyah seçenekleri',
    ],
  },
  {
    id: 'smart-bag-tag',
    category: 'accessories',
    imageUrl: bagTagImg,
    visualVariant: 'photo',
    hasDiscount: true,
    priceUsd: 14,
    oldPriceUsd: 20,
    titleAr: 'بطاقة Linko Bag Tag للشنط والسفر',
    titleEn: 'Linko Smart Leather Bag & Luggage Tag',
    titleTr: 'Linko Akıllı Deri Çanta & Valiz Etiketi',
    categoryLabelAr: 'إكسسوارات ذكية',
    categoryLabelEn: 'Smart Tags',
    categoryLabelTr: 'Akıllı Etiketler',
    descAr: 'تاج جلدي ومعدني أنيق لحقائب السفر واللابتوب — عند الفقدان يمسح من يجده الكود للتواصل معك فوراً دون كشف بياناتك الخاصة.',
    descEn: 'Pebbled leather & brushed metal luggage tag — lets finders contact you instantly while protecting your privacy.',
    descTr: 'Deri ve fırçalanmış metal valiz etiketi; kaybolma durumunda kişisel verilerinizi koruyarak size ulaşılmasını sağlar.',
    featuresAr: [
      'تبديل وضع «حقيبة مفقودة» من لوحة التحكم',
      'مقاوم للسفر والمطر مع حلقة تثبيت متينة',
      'يعمل عبر اللمس NFC ومسح الكاميرا QR',
    ],
    featuresEn: [
      'Toggle "Lost Bag Alert" anytime from your dashboard',
      'Travel-grade leather with durable metal clasp',
      'Dual NFC tap + QR scan compatibility',
    ],
    featuresTr: [
      'Panelden tek tıkla "Kayıp Çanta" modunu açma',
      'Seyahatlere dayanıklı deri ve metal toka',
      'Hem NFC hem QR kod ile uyumlu',
    ],
  },
  {
    id: 'safe-care-wristband',
    category: 'wearables',
    imageUrl: wristbandImg,
    visualVariant: 'photo',
    hasDiscount: true,
    priceUsd: 15,
    oldPriceUsd: 22,
    titleAr: 'سوار Linko Safe Care الذكي (للفعاليات والعناية)',
    titleEn: 'Linko Safe Care & Events NFC Wristband',
    titleTr: 'Linko Safe Care Akıllı NFC Bileklik',
    categoryLabelAr: 'أساور وحماية',
    categoryLabelEn: 'Wearables',
    categoryLabelTr: 'Bileklikler',
    descAr: 'سوار سيليكون طبي بمشبك معدني يحفظ بيانات الطوارئ الطبية أو أرقام الأهل أو تذاكر الفعاليات والحج والعمرة.',
    descEn: 'Medical-grade silicone & aluminum clasp wristband for emergency ICE info, elderly care, kids, Hajj & events.',
    descTr: 'Acil durum bilgileri, yaşlı ve çocuk güvenliği, etkinlik ve umre organizasyonları için medikal silikon NFC bileklik.',
    featuresAr: [
      'مريح ضد الماء والتعرق للاستخدام اليومي',
      'زر اتصال طوارئ سريع بالمسؤول أو العائلة',
      'عرض الفصيلة والحساسية الطبية عند الطوارئ',
    ],
    featuresEn: [
      'Waterproof medical-grade silicone for 24/7 wear',
      'Instant 1-tap emergency family call button',
      'Displays blood type & medical notes when needed',
    ],
    featuresTr: [
      '7/24 kullanım için su geçirmez medikal silikon',
      'Tek dokunuşla acil aile arama düğmesi',
      'Kan grubu ve tıbbi notları anında gösterir',
    ],
  },
  {
    id: 'pet-collar-tag',
    category: 'wearables',
    imageUrl: petTagImg,
    visualVariant: 'photo',
    hasDiscount: true,
    priceUsd: 12,
    oldPriceUsd: 18,
    titleAr: 'ميدالية Linko Pet Tag للحيوانات الأليفة',
    titleEn: 'Linko Smart Pet Collar NFC & QR Tag',
    titleTr: 'Linko Akıllı Evcil Hayvan NFC Künyesi',
    categoryLabelAr: 'أساور وحماية',
    categoryLabelEn: 'Wearables',
    categoryLabelTr: 'Bileklikler',
    descAr: 'ميدالية ستانلس ستيل خفيفة تفتح ملف حيوانك الأليف وموقعك وأرقام التواصل ومواعيد التطعيم بمسحة أو لمسة.',
    descEn: 'Lightweight stainless steel collar medal linking to your pet profile, owner contact & vet alerts.',
    descTr: 'Evcil dostunuzun profiline, iletişim bilgilerinize ve aşı notlarına anında ulaşım sağlayan çelik künye.',
    featuresAr: [
      'مقاومة للماء والخدوش وخفيفة الوزن',
      'تنبيه فوري للموقع عند مسح الميدالية',
      'تعديل أرقام التواصل في أي وقت',
    ],
    featuresEn: [
      'Scratch-proof, waterproof & featherlight',
      'Instant finder contact & WhatsApp alert',
      'Update phone numbers anytime without replacing tag',
    ],
    featuresTr: [
      'Çizilmeye ve suya dayanıklı hafif gövde',
      'Bulan kişiden anında WhatsApp bildirimi',
      'Künveyi değiştirmeden telefon numarası güncelleme',
    ],
  },
  {
    id: 'team-medical-id',
    category: 'cards',
    visualVariant: 'team_id',
    hasDiscount: true,
    priceUsd: 16,
    oldPriceUsd: 22,
    titleAr: 'بطاقة Linko Team & Medical ID الذكية',
    titleEn: 'Linko Team ID & Emergency Medical Card',
    titleTr: 'Linko Ekip Kimlik & Acil Tıbbi Kartı',
    categoryLabelAr: 'بطاقات NFC',
    categoryLabelEn: 'NFC Cards',
    categoryLabelTr: 'NFC Kartlar',
    descAr: 'بطاقات تعريف موحدة للشركات والفرق أو بطاقات طوارئ طبية شخصية متصلة بلوحة تحكم مركزية.',
    descEn: 'Unified corporate staff ID cards or personal emergency medical IDs managed from one dashboard.',
    descTr: 'Kurumsal personel kimlik kartları veya merkezi panelden yönetilen acil durum tıbbi kartları.',
    featuresAr: [
      'طباعة مخصصة بشعار الشركة وصورة الموظف',
      'إدارة وتعطيل أي بطاقة موظف بنقرة واحدة',
      'متوفرة بنسخ PVC فاخرة أو معدن',
    ],
    featuresEn: [
      'Custom printed with staff photo & company branding',
      'Activate or reassign team cards in 1 click',
      'Available in matte PVC or brushed metal',
    ],
    featuresTr: [
      'Personel fotoğrafı ve şirket logosu ile özel baskı',
      'Tek tıkla ekip kartını aktif/pasif yapma',
      'Mat PVC veya metal seçenekleri',
    ],
  },
  {
    id: 'car-qr-sticker',
    category: 'accessories',
    visualVariant: 'car_qr',
    hasDiscount: true,
    priceUsd: 9,
    oldPriceUsd: 14,
    titleAr: 'ستيكر Linko Car QR للتواصل مع صاحب السيارة',
    titleEn: 'Linko Car QR Windshield Contact Sticker',
    titleTr: 'Linko Araç İçi QR İletişim Etiketi',
    categoryLabelAr: 'إكسسوارات ذكية',
    categoryLabelEn: 'Smart Tags',
    categoryLabelTr: 'Akıllı Etiketler',
    descAr: 'ملصق زجاجي أنيق يتيح التواصل السريع عبر رسالة جاهزة أو تنبيه واتساب عند ركن السيارة دون إظهار رقمك الخاص على الزجاج.',
    descEn: 'Sleek inside-glass sticker enabling instant WhatsApp alerts when parked — without exposing your phone number.',
    descTr: 'Numaranızı cama yazmadan park durumlarında WhatsApp üzerinden size ulaşılmasını sağlayan şık cam etiketi.',
    featuresAr: [
      'يحمي خصوصية رقمك الشخصي من المتطفلين',
      'مقاوم لأشعة الشمس والحرارة العالية',
      'أزرار تنبيه جاهزة (السيارة تعيق الطريق / أضواء مفتوحة)',
    ],
    featuresEn: [
      'Keeps your private phone number hidden on glass',
      'UV & heat-resistant automotive vinyl',
      'Quick alert presets for parking notifications',
    ],
    featuresTr: [
      'Kişisel telefon numaranızı gizli tutar',
      'Güneş ışığına ve ısıya dayanıklı özel malzeme',
      'Hazır hızlı park bildirim şablonları',
    ],
  },
  {
    id: 'business-setup-bundle',
    category: 'stands',
    visualVariant: 'setup_bundle',
    hasDiscount: true,
    priceUsd: 49,
    oldPriceUsd: 75,
    titleAr: 'باقة تجهيز الهوية والصفحة الاحترافية + كارت NFC',
    titleEn: 'Pro Page Setup + Custom NFC Card Bundle',
    titleTr: 'Profesyonel Sayfa Kurulumu + Özel NFC Kart Paketi',
    categoryLabelAr: 'ستاندات QR',
    categoryLabelEn: 'QR Stands',
    categoryLabelTr: 'QR Standlar',
    descAr: 'فريق علاء ريكلام يبني لك صفحتك الكاملة (الروابط، المنتجات، الحجز، الألوان) مع تصميم وطباعة كارت NFC باسمك.',
    descEn: 'Our Alaa Reklam studio builds your full smart page (links, catalog, bookings) plus a custom-printed NFC card.',
    descTr: 'Alaa Reklam ekibi sayfanızı (bağlantılar, ürünler, randevular) baştan kurar ve özel NFC kartınızı hazırlar.',
    featuresAr: [
      'تصميم وتجهيز كامل خلال 24 ساعة',
      'إدخال المنتجات أو المنيو وربط الواتساب',
      'شامل كارت NFC ذكي مخصص بهويتك',
    ],
    featuresEn: [
      'Full page setup & branding within 24 hours',
      'Catalog/menu upload & WhatsApp order setup',
      'Includes 1 custom-branded NFC smart card',
    ],
    featuresTr: [
      '24 saat içinde eksiksiz sayfa kurulumu',
      'Ürün/menü yükleme ve WhatsApp sipariş entegrasyonu',
      'Markanıza özel 1 adet NFC akıllı kart dahil',
    ],
  },
];
