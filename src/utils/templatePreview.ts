import {
  INDUSTRY_ACTIVITY_TEMPLATES,
  IndustryActivityTemplate,
  isTemplateFreeForPlan,
} from '../data/industryTemplates';
import { INITIAL_TENANT_PROFILE } from '../data/mockData';
import {
  BusinessActivity,
  LayoutStyle,
  PlatformKey,
  ServiceItem,
  TenantProfile,
} from '../types';
import { sanitizeMediaUrl, sanitizeSlug } from './urlSecurity';

export type MainSiteSpecialtyKey =
  | 'stores'
  | 'medical'
  | 'beauty'
  | 'restaurants'
  | 'real_estate'
  | 'print'
  | 'education'
  | 'consulting';

export interface MainSiteSpecialtyMeta {
  key: MainSiteSpecialtyKey;
  labelAr: string;
  labelEn: string;
}

export const MAIN_SITE_SPECIALTIES: readonly MainSiteSpecialtyMeta[] = [
  { key: 'stores', labelAr: 'متاجر وشركات', labelEn: 'Stores & Companies' },
  { key: 'medical', labelAr: 'عيادات وطب', labelEn: 'Clinics & Medical' },
  { key: 'beauty', labelAr: 'صالونات وتجميل', labelEn: 'Salons & Beauty' },
  { key: 'restaurants', labelAr: 'مطاعم وكافيهات', labelEn: 'Restaurants & Cafes' },
  { key: 'real_estate', labelAr: 'عقارات ومقاولات', labelEn: 'Real Estate & Contracting' },
  { key: 'print', labelAr: 'مطابع ودعاية', labelEn: 'Print & Advertising' },
  { key: 'education', labelAr: 'تعليم وأكاديميات', labelEn: 'Education & Academies' },
  { key: 'consulting', labelAr: 'استشارات ومحاماة', labelEn: 'Consulting & Legal' },
] as const;

const TEMPLATE_ID_TO_SPECIALTY: Record<string, MainSiteSpecialtyKey> = {
  ecommerce: 'stores',
  developer_portfolio: 'stores',
  gamer: 'stores',
  travel_blogger: 'stores',
  car_showroom: 'stores',
  perfume_boutique: 'stores',
  electronics_repair: 'stores',
  logistics_shipping: 'stores',

  medical: 'medical',
  fitness_coach: 'medical',
  dental_cosmetic: 'medical',

  beauty_creator: 'beauty',
  barber_salon: 'beauty',
  fashion_designer: 'beauty',
  luxury_gifts: 'beauty',

  restaurant: 'restaurants',
  chef_food_blogger: 'restaurants',
  specialty_coffee: 'restaurants',

  real_estate: 'real_estate',
  real_estate_agent_card: 'real_estate',
  interior_design: 'real_estate',

  agency: 'print',
  photography: 'print',
  artist_illustrator: 'print',
  creator: 'print',
  musician: 'print',
  influencer: 'print',
  podcaster: 'print',
  media_studio: 'print',

  education_teacher: 'education',
  islamic_content: 'education',
  language_academy: 'education',

  coach_consultant: 'consulting',
  nonprofit_charity: 'consulting',
  event_organizer: 'consulting',
  wedding: 'consulting',
  law_consulting: 'consulting',
  travel_agency: 'consulting',
};

const SPECIALTY_BY_KEY = new Map<MainSiteSpecialtyKey, MainSiteSpecialtyMeta>(
  MAIN_SITE_SPECIALTIES.map((item) => [item.key, item])
);

export function resolveTemplateSpecialty(
  template: Pick<IndustryActivityTemplate, 'id' | 'category'>
): MainSiteSpecialtyMeta {
  const idLower = String(template.id || '').toLowerCase();
  let key: MainSiteSpecialtyKey | undefined = TEMPLATE_ID_TO_SPECIALTY[idLower];

  if (!key) {
    switch (template.category) {
      case 'lifestyle':
        key = 'beauty';
        break;
      case 'creative':
        key = 'print';
        break;
      case 'events_faith':
        key = 'consulting';
        break;
      case 'tech':
      case 'business':
      default:
        key = 'stores';
        break;
    }
  }

  return SPECIALTY_BY_KEY.get(key) || MAIN_SITE_SPECIALTIES[0];
}

export function sanitizeTemplateSlug(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 64);
}

export interface PublicTemplateCatalogItem {
  id: string;
  slug: string;
  name: string;
  titleAr: string;
  titleEn: string;
  sampleName: string;
  sampleTagline: string;
  category: string;
  categoryKey: MainSiteSpecialtyKey;
  categoryEn: string;
  platformCategory: string;
  description: string;
  descriptionAr: string;
  descriptionEn: string;
  languages: string[];
  previewUrl: string;
  fullPreviewUrl?: string;
  startUrl: string;
  fullStartUrl?: string;
  avatarUrl: string;
  coverUrl: string;
  themeId: string;
  layoutStyle: LayoutStyle;
  accentColor: string;
  isFree: boolean;
  order: number;
}

export function formatPublicTemplateSummary(
  template: IndustryActivityTemplate,
  index: number,
  subsiteOrigin?: string | null
): PublicTemplateCatalogItem {
  const slug = sanitizeTemplateSlug(template.id) || String(template.id);
  const specialty = resolveTemplateSpecialty(template);
  const previewUrl = `/site/${encodeURIComponent(slug)}`;
  const startUrl = `/?template=${encodeURIComponent(slug)}&action=register`;
  const cleanOrigin = subsiteOrigin ? subsiteOrigin.replace(/\/+$/, '') : '';

  return {
    id: template.id,
    slug,
    name: template.sampleName || template.titleAr,
    titleAr: template.titleAr,
    titleEn: template.titleEn,
    sampleName: template.sampleName,
    sampleTagline: template.sampleTagline,
    category: specialty.labelAr,
    categoryKey: specialty.key,
    categoryEn: specialty.labelEn,
    platformCategory: template.category || 'business',
    description: template.descriptionAr || template.descriptionEn || '',
    descriptionAr: template.descriptionAr || '',
    descriptionEn: template.descriptionEn || '',
    languages: ['AR', 'TR', 'EN'],
    previewUrl,
    ...(cleanOrigin ? { fullPreviewUrl: `${cleanOrigin}${previewUrl}` } : {}),
    startUrl,
    ...(cleanOrigin ? { fullStartUrl: `${cleanOrigin}${startUrl}` } : {}),
    avatarUrl: sanitizeMediaUrl(template.sampleAvatar, 'image'),
    coverUrl: sanitizeMediaUrl(template.sampleCover, 'image'),
    themeId: template.themeId,
    layoutStyle: template.layoutStyle,
    accentColor: template.accentColor || '#db2777',
    isFree: isTemplateFreeForPlan(template.id, index, template.isFree),
    order: typeof template.order === 'number' ? template.order : index + 1,
  };
}

const VALID_LAYOUT_STYLES = new Set<LayoutStyle>([
  'classic_list',
  'bento_grid',
  'glass_cards',
  'neon_glow',
  'minimal_clean',
  'arch_hero',
  'masonry_gallery',
  'full_cover_hero',
  'serif_editorial',
  'carousel_hero',
  'retro_neon',
]);

/**
 * Merges static INDUSTRY_ACTIVITY_TEMPLATES with optional persisted Firestore docs.
 * Safe for both Node (server.ts) and browser execution.
 */
export function mergeCatalogTemplates(
  persistedDocs: Array<Partial<IndustryActivityTemplate> & { id: string }>,
  includeUnpublished = false
): IndustryActivityTemplate[] {
  const mergedMap = new Map<string, IndustryActivityTemplate>();

  INDUSTRY_ACTIVITY_TEMPLATES.forEach((tpl, idx) => {
    mergedMap.set(tpl.id, {
      ...tpl,
      isPublished: tpl.isPublished !== false,
      order: tpl.order ?? idx + 1,
    });
  });

  persistedDocs.forEach((docItem, idx) => {
    if (!docItem?.id) return;
    const fallback = mergedMap.get(docItem.id);
    const merged: IndustryActivityTemplate = {
      ...(fallback || ({} as IndustryActivityTemplate)),
      id: docItem.id,
      category: docItem.category || fallback?.category || 'business',
      isPublished: docItem.isPublished !== false,
      order: typeof docItem.order === 'number' ? docItem.order : fallback?.order ?? 100 + idx,
      isFree: typeof docItem.isFree === 'boolean' ? docItem.isFree : fallback?.isFree,
      titleAr: docItem.titleAr || fallback?.titleAr || docItem.id,
      titleEn: docItem.titleEn || fallback?.titleEn || docItem.id,
      badgeAr: docItem.badgeAr ?? fallback?.badgeAr ?? '',
      badgeEn: docItem.badgeEn ?? fallback?.badgeEn ?? '',
      descriptionAr: docItem.descriptionAr ?? fallback?.descriptionAr ?? '',
      descriptionEn: docItem.descriptionEn ?? fallback?.descriptionEn ?? '',
      icon: docItem.icon || fallback?.icon || 'Sparkles',
      accentColor: docItem.accentColor || fallback?.accentColor || '#db2777',
      themeId: docItem.themeId || fallback?.themeId || 'instagram-vibe',
      layoutStyle:
        docItem.layoutStyle && VALID_LAYOUT_STYLES.has(docItem.layoutStyle)
          ? docItem.layoutStyle
          : fallback?.layoutStyle || 'classic_list',
      sampleName: docItem.sampleName || fallback?.sampleName || docItem.titleAr || docItem.id,
      sampleTagline: docItem.sampleTagline ?? fallback?.sampleTagline ?? '',
      sampleBio: docItem.sampleBio ?? fallback?.sampleBio ?? '',
      sampleAvatar: docItem.sampleAvatar || fallback?.sampleAvatar || '',
      sampleCover: docItem.sampleCover || fallback?.sampleCover || '',
      specialBadge: docItem.specialBadge ?? fallback?.specialBadge,
      quickActions:
        Array.isArray(docItem.quickActions) && docItem.quickActions.length > 0
          ? docItem.quickActions
          : fallback?.quickActions || [],
      sampleLinks:
        Array.isArray(docItem.sampleLinks) && docItem.sampleLinks.length > 0
          ? docItem.sampleLinks
          : fallback?.sampleLinks || [],
      stats: docItem.stats ?? fallback?.stats,
      featuredItems: docItem.featuredItems ?? fallback?.featuredItems,
      meta: docItem.meta ?? fallback?.meta,
    };
    mergedMap.set(docItem.id, merged);
  });

  return Array.from(mergedMap.values())
    .filter((t) => includeUnpublished || t.isPublished !== false)
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

/**
 * Converts a niche template into a full TenantProfile for `/site/:slug` live preview.
 */
export function buildTenantProfileFromTemplate(template: IndustryActivityTemplate): TenantProfile {
  const slug = sanitizeSlug(template.id, 'preview') || 'preview';
  const socialRowSet = new Set<PlatformKey>();
  (template.sampleLinks || []).forEach((lnk) => {
    if (lnk.platformKey && lnk.platformKey !== 'custom') {
      socialRowSet.add(lnk.platformKey);
    }
  });

  const services: ServiceItem[] = (template.featuredItems || []).map((item) => ({
    id: item.id,
    title: item.title,
    description: item.subtitle,
    price: 0,
    currency: 'TRY',
    priceLabel: item.price || '',
    imageUrl: sanitizeMediaUrl(item.imageUrl, 'image'),
    actionUrl: item.actionUrl || '#',
    actionLabel: item.actionLabel || 'عرض',
    badge: item.badge,
    isActive: true,
  }));

  return {
    ...INITIAL_TENANT_PROFILE,
    id: `tpl_${template.id}`,
    ownerEmail: '',
    slug,
    displayName: template.sampleName || template.titleAr,
    tagline: template.sampleTagline || template.titleEn,
    bio: template.sampleBio || template.descriptionAr,
    avatarUrl: sanitizeMediaUrl(template.sampleAvatar, 'image') || INITIAL_TENANT_PROFILE.avatarUrl,
    coverUrl: sanitizeMediaUrl(template.sampleCover, 'image') || INITIAL_TENANT_PROFILE.coverUrl,
    templateId: template.id,
    businessActivity: template.id as BusinessActivity,
    layoutStyle: template.layoutStyle || 'classic_list',
    themeId: template.themeId || 'instagram-vibe',
    customTheme: {
      accentColor: template.accentColor || '#db2777',
      ...(template.meta?.bgCustom ? { background: template.meta.bgCustom } : {}),
      ...(template.meta?.cardCustom ? { cardBg: template.meta.cardCustom } : {}),
      ...(template.meta?.textCustom ? { textColor: template.meta.textCustom } : {}),
    },
    fontFamily: template.meta?.fontVariant,
    isVerified: true,
    plan: template.isFree ? 'free' : 'business',
    hideBranding: false,
    links: (template.sampleLinks || []).map((l) => ({ ...l })),
    services,
    socialRow: Array.from(socialRowSet).slice(0, 5),
    contactInfo: {
      ...INITIAL_TENANT_PROFILE.contactInfo,
      company: template.sampleName || template.titleAr,
      jobTitle: template.sampleTagline || template.titleEn,
      website: `https://linko.alaareklam.com/site/${slug}`,
    },
    totalViews: 1240,
    totalClicks: 480,
  };
}
