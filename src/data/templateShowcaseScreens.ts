import restaurantScreenImg from '../assets/images/tpl_restaurant_phone_1798819608991.jpg';
import medicalScreenImg from '../assets/images/tpl_medical_phone_1798819609856.jpg';
import ecommerceScreenImg from '../assets/images/tpl_ecommerce_phone_1798819609230.jpg';
import realEstateScreenImg from '../assets/images/tpl_realestate_phone_1798819626922.jpg';
import agencyScreenImg from '../assets/images/tpl_agency_phone_1798819628640.jpg';
import coffeeScreenImg from '../assets/images/tpl_coffee_phone_1798819629059.jpg';
import beautyScreenImg from '../assets/images/tpl_beauty_phone_1798819626729.jpg';
import creatorScreenImg from '../assets/images/tpl_creator_phone_1798819628798.jpg';

export interface ShowcaseScreenPreset {
  templateId: string;
  imageSrc: string;
  cropClass?: string;
  nameAr: string;
  nameEn: string;
  nameTr: string;
  nicheAr: string;
  nicheEn: string;
  nicheTr: string;
  descAr: string;
  descEn: string;
  descTr: string;
}

export const SHOWCASE_SCREEN_PRESETS: ShowcaseScreenPreset[] = [
  {
    templateId: 'restaurant',
    imageSrc: restaurantScreenImg,
    cropClass: 'object-cover object-top',
    nameAr: 'مطعم أمواج',
    nameEn: 'Amwaj Seafood',
    nameTr: 'Amwaj Restoran',
    nicheAr: 'مطاعم وكافيهات',
    nicheEn: 'Restaurants & Cafes',
    nicheTr: 'Restoran & Kafe',
    descAr: 'منيو تفاعلي بالصور والأسعار مع زر طلب مباشر على واتساب ولوكيشن الفرع.',
    descEn: 'Interactive photo menu with prices, instant WhatsApp ordering, and map pin.',
    descTr: 'Fotoğraflı interaktif menü, WhatsApp siparişi ve konum bağlantısı.',
  },
  {
    templateId: 'medical',
    imageSrc: medicalScreenImg,
    cropClass: 'object-cover object-top',
    nameAr: 'عيادة د. ياسمين',
    nameEn: 'Dr. Yasmin Clinic',
    nameTr: 'Dr. Yasmin Kliniği',
    nicheAr: 'عيادات وأطباء',
    nicheEn: 'Clinics & Healthcare',
    nicheTr: 'Klinik & Sağlık',
    descAr: 'عرض التخصصات والأسعار، حجز المواعيد أونلاين، وتقييمات المرضى في مكان واحد.',
    descEn: 'Services, transparent pricing, online booking, and verified patient reviews.',
    descTr: 'Hizmetler, fiyatlar, online randevu ve doğrulanmış hasta yorumları.',
  },
  {
    templateId: 'ecommerce',
    imageSrc: ecommerceScreenImg,
    cropClass: 'object-cover object-top scale-[1.12]',
    nameAr: 'متجر السلطانة',
    nameEn: 'Al-Sultana Store',
    nameTr: 'Al-Sultana Mağaza',
    nicheAr: 'متاجر إلكترونية',
    nicheEn: 'E-Commerce & Boutiques',
    nicheTr: 'E-Ticaret & Butik',
    descAr: 'كتالوج منتجات مرتب مع شارات الخصم وطلب فوري عبر واتساب بدون عمولات.',
    descEn: 'Curated storefront grid with discount tags and zero-commission WhatsApp checkout.',
    descTr: 'İndirim etiketli ürün kataloğu ve komisyonsuz WhatsApp siparişi.',
  },
  {
    templateId: 'real_estate',
    imageSrc: realEstateScreenImg,
    cropClass: 'object-cover object-top',
    nameAr: 'المتحدة العقارية',
    nameEn: 'United Real Estate',
    nameTr: 'United Gayrimenkul',
    nicheAr: 'عقارات واستثمار',
    nicheEn: 'Real Estate & Villas',
    nicheTr: 'Emlak & Yatırım',
    descAr: 'عرض الفلل والمشاريع بالمواصفات والأسعار مع حجز معاينة وخريطة الموقع.',
    descEn: 'Showcase luxury listings with specs, direct viewing requests, and location map.',
    descTr: 'Lüks ilan vitrini, görüşme randevusu ve konum haritası.',
  },
  {
    templateId: 'agency',
    imageSrc: agencyScreenImg,
    cropClass: 'object-cover object-top scale-[1.06]',
    nameAr: 'فيفيد كرياتيف',
    nameEn: 'Vivid Creative',
    nameTr: 'Vivid Ajans',
    nicheAr: 'وكالات وشركات',
    nicheEn: 'Agencies & Studios',
    nicheTr: 'Ajans & Kurumsal',
    descAr: 'معرض أعمال بينتو، أرقام الإنجازات، وطلب عرض سعر وحفظ جهة الاتصال.',
    descEn: 'Editorial bento portfolio, agency stats, quote request, and 1-tap vCard.',
    descTr: 'Bento portfolyo vitrini, ajans istatistikleri ve tek tık vCard.',
  },
  {
    templateId: 'specialty_coffee',
    imageSrc: coffeeScreenImg,
    cropClass: 'object-cover object-top',
    nameAr: 'محمصة البن',
    nameEn: 'Al-Bon Roastery',
    nameTr: 'Al-Bon Kahve',
    nicheAr: 'مقاهي مختصة',
    nicheEn: 'Specialty Coffee',
    nicheTr: 'Nitelikli Kahve',
    descAr: 'منيو المشروبات الباردة والمخبوزات وطلب الطاولة عبر مسح كود QR.',
    descEn: 'Iced coffee & pastry digital menu built for instant table QR ordering.',
    descTr: 'Masa QR siparişi için özel soğuk içecek ve tatlı menüsü.',
  },
  {
    templateId: 'beauty_creator',
    imageSrc: beautyScreenImg,
    cropClass: 'object-cover object-top',
    nameAr: 'نور بيوتي ستوديو',
    nameEn: 'Noor Beauty Studio',
    nameTr: 'Noor Güzellik',
    nicheAr: 'تجميل وعناية',
    nicheEn: 'Beauty & Skincare',
    nicheTr: 'Güzellik & Bakım',
    descAr: 'باقات العناية بالبشرة بالمدة والسعر مع حجز الجلسات وتقييمات العميلات.',
    descEn: 'Skincare session packages with durations, ratings, and instant WhatsApp booking.',
    descTr: 'Cilt bakım paketleri, müşteri puanları ve hızlı randevu.',
  },
  {
    templateId: 'photography',
    imageSrc: creatorScreenImg,
    cropClass: 'object-cover object-center scale-[1.12]',
    nameAr: 'طارق ستوديو',
    nameEn: 'Tarek Studio',
    nameTr: 'Tarek Stüdyo',
    nicheAr: 'صناع محتوى وتصوير',
    nicheEn: 'Creators & Photo',
    nicheTr: 'İçerik Üretici',
    descAr: 'شورييل فيديو، باقات التصوير بالأسعار، ونموذج حجز مباشر داخل شبكة بينتو.',
    descEn: 'Video showreel, priced shoot packages, Instagram preview, and booking form.',
    descTr: 'Video showreel, çekim paketleri ve canlı rezervasyon formu.',
  },
];

export const HERO_SCREEN_PRESETS = {
  center: SHOWCASE_SCREEN_PRESETS[0],
  left: SHOWCASE_SCREEN_PRESETS[1],
  right: SHOWCASE_SCREEN_PRESETS[2],
};
