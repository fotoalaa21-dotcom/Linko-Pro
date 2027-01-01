import { User } from 'firebase/auth';
import {
  Timestamp,
  Unsubscribe,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  getPublicFirestoreRestBase,
  handleFirestoreError,
  isPermissionDeniedError,
  MASTER_ADMIN_EMAIL,
  OperationType,
} from './config';
import {
  FontFamilyOption,
  LayoutStyle,
  LinkItem,
  NfcCardStyle,
  NfcTapMode,
  PlanType,
  PlatformKey,
  ServiceItem,
  TemplateCategory,
  TenantProfile,
} from '../types';
import { INITIAL_TENANT_PROFILE } from '../data/mockData';
import {
  ALL_LAYOUT_STYLES,
  INDUSTRY_ACTIVITY_TEMPLATES,
  IndustryActivityTemplate,
} from '../data/industryTemplates';
import { sanitizeHref, sanitizeMediaUrl, sanitizeSlug } from '../utils/urlSecurity';
import { formatBrandDisplayName } from '../utils/brandName';
import { AVATAR_MAX_DATA_URL_LEN, COVER_MAX_DATA_URL_LEN } from '../utils/mediaCompression';
import { notifyMainSiteRenewal } from '../utils/mainSiteSync';
import {
  ALLOWED_TRAFFIC_SOURCES,
  detectTrafficSource,
  detectVisitorCountryCode,
  getTodayDateKey,
  sanitizeCountryCode,
  TrafficSourceKey,
} from '../utils/analyticsGeo';
import {
  formatIstanbulDate,
  hasRecentAnalyticsSession,
  isLikelyBotVisitor,
  markAnalyticsSession,
  stripBidiMarks,
} from '../utils/uxStandards';

export const MEDIA_AVATAR_SENTINEL = 'media://avatar';
export const MEDIA_COVER_SENTINEL = 'media://cover';

export type SaasPlanId = 'trial' | 'starter' | 'pro' | 'enterprise';
export type TenantStatus = 'trial' | 'active' | 'suspended' | 'expired';
export type PaymentMethodId = 'alaa_reklam_store' | 'master_direct';
export type CustomDomainStatus = 'none' | 'pending' | 'active';
export type InquiryType = 'message' | 'order' | 'review';
export type InquiryStatus = 'new' | 'read' | 'replied' | 'archived';

export interface PlatformPlanConfig {
  id: 'starter' | 'pro' | 'enterprise';
  nameAr: string;
  nameEn: string;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  descriptionAr: string;
  descriptionEn: string;
  badgeAr: string;
  popular: boolean;
  featuresAr: string[];
  featuresEn: string[];
}

export type FeatureFlagKey =
  | 'customerInbox'
  | 'nfcStudio'
  | 'qrStudio'
  | 'analytics'
  | 'customDomain'
  | 'hideBranding'
  | 'nicheWidgets';

export const FEATURE_FLAG_KEYS: readonly FeatureFlagKey[] = [
  'customerInbox',
  'nfcStudio',
  'qrStudio',
  'analytics',
  'customDomain',
  'hideBranding',
  'nicheWidgets',
];

export type TenantFeatureFlags = Record<FeatureFlagKey, boolean>;
export type PlanFeatureFlagsConfig = Record<SaasPlanId, TenantFeatureFlags>;

export interface ServiceLimitsConfig {
  trial: number;
  starter: number;
  pro: number;
  enterprise: number;
}

export interface PlatformSettingsDoc {
  siteName: string;
  trialDays: number;
  announcement: string;
  plans: PlatformPlanConfig[];
  enableServicesGlobal?: boolean;
  serviceLimits?: ServiceLimitsConfig;
  planFeatureFlags?: PlanFeatureFlagsConfig;
  tryExchangeRate?: number;
  cloudinaryCloudName?: string;
  cloudinaryUploadPreset?: string;
  cloudinaryBaseFolder?: string;
  brandLogoUrl?: string;
  brandIconUrl?: string;
  updatedAt?: Timestamp;
  updatedBy: string;
}

export interface TenantDoc {
  id: string;
  ownerUid: string;
  ownerEmail: string;
  slug: string;
  displayName: string;
  plan: SaasPlanId;
  status: TenantStatus;
  isVerified: boolean;
  trialStartedAt: Timestamp;
  expiresAt: Timestamp;
  billingNotes: string;
  viewsCount: number;
  clicksCount: number;
  customDomain?: string;
  customDomainStatus?: CustomDomainStatus;
  featureOverrides?: Partial<TenantFeatureFlags>;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface NfcCardDoc {
  cardId: string;
  batchLabel: string;
  isActivated: boolean;
  linkedSlug: string;
  ownerUid: string;
  tenantId: string;
  notes: string;
  activatedAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const ALLOWED_LAYOUT_STYLES: readonly LayoutStyle[] = ALL_LAYOUT_STYLES.map((l) => l.id);

export interface PublicProfileDoc {
  tenantId: string;
  ownerUid: string;
  slug: string;
  displayName: string;
  tagline: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  themeId: string;
  accentColor: string;
  layoutStyle: LayoutStyle;
  businessActivity: string;
  templateId?: string;
  isVerified: boolean;
  contactPhone: string;
  contactEmail: string;
  contactWhatsapp: string;
  contactAddress: string;
  contactCompany: string;
  contactJobTitle: string;
  contactWebsite: string;
  enableVCard: boolean;
  enableWebShare: boolean;
  showServices?: boolean;
  enableBooking?: boolean;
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
  customDomainStatus?: CustomDomainStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PlatformTemplateDoc {
  id: string;
  category: TemplateCategory;
  isPublished: boolean;
  order: number;
  isFree: boolean;
  titleAr: string;
  titleEn: string;
  badgeAr: string;
  badgeEn: string;
  descriptionAr: string;
  descriptionEn: string;
  icon: string;
  accentColor: string;
  themeId: string;
  layoutStyle: LayoutStyle;
  sampleName: string;
  sampleTagline: string;
  sampleBio: string;
  sampleAvatar: string;
  sampleCover: string;
  specialBadge?: string;
  quickActions: IndustryActivityTemplate['quickActions'];
  sampleLinks: LinkItem[];
  stats?: IndustryActivityTemplate['stats'];
  featuredItems?: IndustryActivityTemplate['featuredItems'];
  meta?: IndustryActivityTemplate['meta'];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface BioLinkDoc {
  id: string;
  title: string;
  url: string;
  platformKey: PlatformKey;
  iconName: string;
  color: string;
  badge: string;
  order: number;
  isActive: boolean;
  isPinned: boolean;
  clicks: number;
}

export interface BioServiceDoc {
  id: string;
  title: string;
  description: string;
  priceLabel: string;
  actionUrl: string;
  actionLabel: string;
  order: number;
  isActive: boolean;
}

export interface ProfileStatsDoc {
  viewsCount: number;
  clicksCount: number;
  inquiriesCount?: number;
  vcardCount?: number;
  nfcTapsCount?: number;
  updatedAt?: Timestamp;
}

export interface ProfileInquiryDoc {
  id: string;
  inquiryType: InquiryType;
  senderName: string;
  senderContact: string;
  message: string;
  rating: number;
  status: InquiryStatus;
  ownerNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CustomDomainMappingDoc {
  domain: string;
  slug: string;
  tenantId: string;
  isActive: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProfileMediaDoc {
  avatarData: string;
  coverData: string;
  updatedAt?: Timestamp;
}

export interface RenewalRequestDoc {
  id: string;
  tenantId: string;
  ownerUid: string;
  ownerEmail: string;
  slug: string;
  requestedPlan: 'starter' | 'pro' | 'enterprise';
  paymentMethod: PaymentMethodId;
  note: string;
  requestStatus: 'pending' | 'approved' | 'rejected';
  adminReply: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TenantBillingProfileDoc {
  isCorporate: boolean;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  country: string;
  city: string;
  district: string;
  addressLine: string;
  companyName: string;
  taxOffice: string;
  taxNumber: string;
  updatedAt?: Timestamp;
}

export interface DomainRequestDoc {
  id: string;
  tenantId: string;
  ownerUid: string;
  ownerEmail: string;
  slug: string;
  domain: string;
  requestStatus: 'pending' | 'approved' | 'rejected';
  adminReply: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AuditLogDoc {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetTenantId: string;
  targetSlug: string;
  category: 'billing' | 'security' | 'moderation' | 'system';
  details: string;
  createdAt?: Timestamp;
}

export type InvoiceType = 'subscription' | 'nfc_batch' | 'custom_domain' | 'other';
export type InvoicePlanId = SaasPlanId | 'custom';
export type InvoiceStatus = 'paid' | 'pending' | 'cancelled';
export type InvoicePaymentMethod = 'alaa_reklam_store' | 'master_direct' | 'cash' | 'bank_transfer';

export interface InvoiceDoc {
  invoiceId: string;
  tenantId: string;
  ownerUid: string;
  ownerEmail: string;
  slug: string;
  displayName: string;
  invoiceType: InvoiceType;
  plan: InvoicePlanId;
  amount: number;
  currency: string;
  status: InvoiceStatus;
  paymentMethod: InvoicePaymentMethod;
  referenceNote: string;
  paidAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export const DEFAULT_SERVICE_LIMITS: ServiceLimitsConfig = {
  trial: 3,
  starter: 30,
  pro: 30,
  enterprise: 30,
};

export const DEFAULT_PLAN_FEATURE_FLAGS: PlanFeatureFlagsConfig = {
  trial: {
    customerInbox: true,
    nfcStudio: true,
    qrStudio: true,
    analytics: true,
    customDomain: false,
    hideBranding: false,
    nicheWidgets: true,
  },
  starter: {
    customerInbox: true,
    nfcStudio: true,
    qrStudio: true,
    analytics: true,
    customDomain: false,
    hideBranding: false,
    nicheWidgets: true,
  },
  pro: {
    customerInbox: true,
    nfcStudio: true,
    qrStudio: true,
    analytics: true,
    customDomain: true,
    hideBranding: true,
    nicheWidgets: true,
  },
  enterprise: {
    customerInbox: true,
    nfcStudio: true,
    qrStudio: true,
    analytics: true,
    customDomain: true,
    hideBranding: true,
    nicheWidgets: true,
  },
};

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingsDoc = {
  siteName: 'Linko Pro',
  trialDays: 7,
  announcement: '',
  enableServicesGlobal: true,
  serviceLimits: DEFAULT_SERVICE_LIMITS,
  planFeatureFlags: DEFAULT_PLAN_FEATURE_FLAGS,
  tryExchangeRate: 36,
  cloudinaryCloudName: '',
  cloudinaryUploadPreset: '',
  cloudinaryBaseFolder: 'linkin-pro',
  updatedBy: 'fotoalaa21@gmail.com',
  plans: [
    {
      id: 'starter',
      nameAr: 'الباقة الأساسية (Starter)',
      nameEn: 'Starter Plan',
      priceMonthly: 19,
      priceAnnual: 15,
      currency: 'USD',
      descriptionAr: 'مثالية للأفراد وصناع المحتوى لبناء بطاقة رقمية وروابط ذكية.',
      descriptionEn: 'Ideal for individuals and creators launching a smart bio card.',
      badgeAr: 'تجربة 7 أيام مجاناً',
      popular: false,
      featuresAr: [
        'صفحة روابط ذكية وبطاقة vCard فورية',
        'رابط مخصص linko.alaareklam.com/@slug',
        'كود QR قابل للتحميل والطباعة',
        'تخصيص الألوان والقوالب الأساسية',
      ],
      featuresEn: [
        'Smart Bio page + 1-tap vCard contact card',
        'Custom linko.alaareklam.com/@slug address',
        'Downloadable printable QR code',
        'Core themes & color customization',
      ],
    },
    {
      id: 'pro',
      nameAr: 'الباقة الاحترافية (PRO)',
      nameEn: 'PRO Plan',
      priceMonthly: 39,
      priceAnnual: 29,
      currency: 'USD',
      descriptionAr: 'للأعمال والمحترفين والعيادات والوكالات مع جميع القوالب الفاخرة.',
      descriptionEn: 'Built for businesses, clinics, and agencies with full customization.',
      badgeAr: 'الأكثر طلباً',
      popular: true,
      featuresAr: [
        'كل مميزات Starter + روابط وخدمات غير محدودة',
        'فتح جميع القوالب الفاخرة وتخطيط Bento Grid',
        'شارة التوثيق الرسمية وأولوية الدعم داخل المنصة',
        'استوديو QR متقدم بصيغة SVG وPNG عالية الدقة',
      ],
      featuresEn: [
        'Everything in Starter + unlimited links & services',
        'All luxury themes & Bento Grid layouts',
        'Verified badge & priority in-platform support',
        'Advanced high-res SVG & PNG QR studio',
      ],
    },
    {
      id: 'enterprise',
      nameAr: 'باقة الشركات والوكالات (Enterprise)',
      nameEn: 'Enterprise Plan',
      priceMonthly: 99,
      priceAnnual: 79,
      currency: 'USD',
      descriptionAr: 'للشركات متعددة الفروع والوكالات التي تدير عدة صفحات وفرق عمل.',
      descriptionEn: 'For multi-branch companies and agencies managing client pages.',
      badgeAr: 'للشركات',
      popular: false,
      featuresAr: [
        'أولوية تخصيص وإعداد الصفحات للفرق',
        'ربط نطاق مخصص ودعم فني مخصص عبر المنصة',
        'حماية متقدمة وعزل بيانات كامل لكل فرع',
        'تقارير أداء شاملة وتحديثات مستمرة',
      ],
      featuresEn: [
        'Priority workspace onboarding for teams',
        'Custom domain readiness & dedicated platform support',
        'Strict multi-tenant data isolation',
        'Full performance tracking & continuous updates',
      ],
    },
  ],
};

// Validation Synchronicity helpers matching firebase-blueprint.json verbatim
const clampStr = (val: string | undefined | null, maxLen: number): string =>
  stripBidiMarks(val || '').trim().slice(0, maxLen);

const makeSafeDocId = (prefix: string): string => {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
};

export function isTenantSubscriptionActive(tenant: TenantDoc | null): boolean {
  if (!tenant) return false;
  if (tenant.status !== 'active' && tenant.status !== 'trial') return false;
  const expiresMs = tenant.expiresAt?.toMillis?.() ?? 0;
  return expiresMs > Date.now();
}

export function getDaysRemaining(tenant: TenantDoc | null): number {
  if (!tenant || !tenant.expiresAt) return 0;
  const diff = tenant.expiresAt.toMillis() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

/**
 * Convert any Arabic-Indic (٠-٩) or Extended Arabic-Indic (۰-۹) digits to Latin 0-9.
 */
export function toLatinDigits(input: string): string {
  return (input || '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * Normalize a free-form priceLabel (e.g. "25 $", "$25", "150 SAR") into Latin digits
 * with currency placed after the number when applicable.
 */
export function normalizePriceLabel(raw: string): string {
  const latin = toLatinDigits(raw).trim();
  if (!latin) return '';
  const prefixMatch = latin.match(/^([^\d\s.,]+)\s*(\d+(?:[.,]\d+)?)$/);
  if (prefixMatch) {
    return `${prefixMatch[2].replace(',', '.')} ${prefixMatch[1]}`.slice(0, 40);
  }
  const suffixMatch = latin.match(/^(\d+(?:[.,]\d+)?)\s*([^\d\s]+.*)$/);
  if (suffixMatch) {
    return `${suffixMatch[1].replace(',', '.')} ${suffixMatch[2].trim()}`.slice(0, 40);
  }
  return latin.slice(0, 40);
}

export function parseServicePriceLabel(priceLabel: string): { price: number; currency: string } {
  const normalized = normalizePriceLabel(priceLabel);
  if (!normalized) return { price: 0, currency: '$' };
  const match = normalized.match(/(\d+(?:\.\d+)?)/);
  if (!match) return { price: 0, currency: normalized };
  const price = Number(match[1]) || 0;
  const currency = normalized.replace(match[1], '').trim() || '$';
  return { price, currency };
}

export function mapBioServiceToServiceItem(s: BioServiceDoc): ServiceItem {
  const normalizedPriceLabel = normalizePriceLabel(s.priceLabel || '');
  const { price, currency } = parseServicePriceLabel(normalizedPriceLabel);
  return {
    id: s.id,
    title: s.title,
    description: s.description || '',
    price,
    currency,
    priceLabel: normalizedPriceLabel,
    actionUrl: s.actionUrl || '',
    actionLabel: s.actionLabel || '',
    isActive: Boolean(s.isActive),
  };
}

export function formatTimestampDate(ts?: Timestamp, lang: 'ar' | 'en' | 'tr' = 'ar'): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  return formatIstanbulDate(ts, lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function sanitizeFeatureFlagOverrides(
  raw?: Partial<Record<string, unknown>> | null
): Partial<TenantFeatureFlags> {
  if (!raw || typeof raw !== 'object') return {};
  const clean: Partial<TenantFeatureFlags> = {};
  FEATURE_FLAG_KEYS.forEach((key) => {
    if (typeof raw[key] === 'boolean') {
      clean[key] = raw[key] as boolean;
    }
  });
  return clean;
}

export function sanitizePlanFeatureFlags(
  raw?: Partial<Record<SaasPlanId, Partial<TenantFeatureFlags>>> | null
): PlanFeatureFlagsConfig {
  const buildPlanFlags = (plan: SaasPlanId): TenantFeatureFlags => {
    const base = DEFAULT_PLAN_FEATURE_FLAGS[plan];
    const incoming = raw?.[plan];
    return {
      customerInbox: typeof incoming?.customerInbox === 'boolean' ? incoming.customerInbox : base.customerInbox,
      nfcStudio: typeof incoming?.nfcStudio === 'boolean' ? incoming.nfcStudio : base.nfcStudio,
      qrStudio: typeof incoming?.qrStudio === 'boolean' ? incoming.qrStudio : base.qrStudio,
      analytics: typeof incoming?.analytics === 'boolean' ? incoming.analytics : base.analytics,
      customDomain: typeof incoming?.customDomain === 'boolean' ? incoming.customDomain : base.customDomain,
      hideBranding: typeof incoming?.hideBranding === 'boolean' ? incoming.hideBranding : base.hideBranding,
      nicheWidgets: typeof incoming?.nicheWidgets === 'boolean' ? incoming.nicheWidgets : base.nicheWidgets,
    };
  };

  return {
    trial: buildPlanFlags('trial'),
    starter: buildPlanFlags('starter'),
    pro: buildPlanFlags('pro'),
    enterprise: buildPlanFlags('enterprise'),
  };
}

export function resolveTenantFeatureFlags(
  plan: SaasPlanId | PlanType | undefined,
  settings?: PlatformSettingsDoc | null,
  overrides?: Partial<TenantFeatureFlags> | null,
  isMasterBypass = false
): TenantFeatureFlags {
  if (isMasterBypass) {
    return {
      customerInbox: true,
      nfcStudio: true,
      qrStudio: true,
      analytics: true,
      customDomain: true,
      hideBranding: true,
      nicheWidgets: true,
    };
  }
  const normalizedPlan: SaasPlanId =
    plan === 'starter' || plan === 'pro' || plan === 'enterprise' || plan === 'trial'
      ? plan
      : plan === 'business'
        ? 'enterprise'
        : 'trial';

  const matrix = sanitizePlanFeatureFlags(settings?.planFeatureFlags);
  const planDefaults = matrix[normalizedPlan];
  const cleanOverrides = sanitizeFeatureFlagOverrides(overrides);

  return {
    ...planDefaults,
    ...cleanOverrides,
  };
}

// ============================================================================
// PLATFORM SETTINGS
// ============================================================================
const sanitizeCloudinaryKey = (val: string | undefined | null, maxLen: number): string =>
  (val || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);

const sanitizeCloudinaryPath = (val: string | undefined | null): string => {
  const cleaned = (val || 'linkin-pro')
    .trim()
    .replace(/[^a-zA-Z0-9_/-]/g, '')
    .replace(/\/+/g, '/')
    .replace(/^\/|\/$/g, '');
  return cleaned.slice(0, 120) || 'linkin-pro';
};

const sanitizeExchangeRate = (raw: number | undefined | null): number => {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 1 || num > 500) return 36;
  return Math.round(num * 100) / 100;
};

const sanitizeBrandAsset = (val: string | undefined | null, maxLen: number): string => {
  const raw = (val || '').trim();
  if (!raw || raw.length > maxLen) return '';
  if (raw.startsWith('https://') && !/\s/.test(raw)) return raw;
  const prefix = raw.split(',')[0];
  if (
    prefix === 'data:image/jpeg;base64' ||
    prefix === 'data:image/jpg;base64' ||
    prefix === 'data:image/png;base64' ||
    prefix === 'data:image/webp;base64'
  ) {
    return raw;
  }
  return '';
};

const memoryClientCache = new Map<string, { at: number; value: unknown }>();
const CACHE_KEY_PLATFORM_SETTINGS = 'linkinpro_cache_platform_settings_v2';
const CACHE_KEY_PLATFORM_TEMPLATES = 'linkinpro_cache_platform_templates_v1';
const CACHE_KEY_DOMAIN_PREFIX = 'linkinpro_cache_domain_v1_';
const CACHE_KEY_CARD_PREFIX = 'linkinpro_cache_card_v1_';

function readClientCache<T>(key: string, ttlMs: number): T | null {
  const now = Date.now();
  const mem = memoryClientCache.get(key);
  if (mem && now - mem.at < ttlMs) {
    return mem.value as T;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { at?: number; value?: T };
      if (typeof parsed?.at === 'number' && now - parsed.at < ttlMs && parsed.value !== undefined) {
        memoryClientCache.set(key, { at: parsed.at, value: parsed.value });
        return parsed.value;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

const MAX_CLIENT_MEMORY_CACHE_ENTRIES = 100;

function writeClientCache<T>(key: string, value: T): void {
  const entry = { at: Date.now(), value };
  if (memoryClientCache.size >= MAX_CLIENT_MEMORY_CACHE_ENTRIES && !memoryClientCache.has(key)) {
    const oldestKey = memoryClientCache.keys().next().value;
    if (oldestKey !== undefined) {
      memoryClientCache.delete(oldestKey);
    }
  }
  memoryClientCache.set(key, entry);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(key, JSON.stringify(entry));
    }
  } catch {
    // Ignore quota/storage access errors
  }
}

function clearClientCache(key: string): void {
  memoryClientCache.delete(key);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
}

export async function fetchPlatformSettings(): Promise<PlatformSettingsDoc> {
  const cached = readClientCache<PlatformSettingsDoc>(CACHE_KEY_PLATFORM_SETTINGS, 5 * 60_000);
  if (cached) return cached;
  try {
    const snap = await getDoc(doc(db, 'platform_settings', 'global'));
    if (!snap.exists()) return DEFAULT_PLATFORM_SETTINGS;
    const data = snap.data() as Partial<PlatformSettingsDoc>;
    const resolved: PlatformSettingsDoc = {
      ...DEFAULT_PLATFORM_SETTINGS,
      ...data,
      siteName: formatBrandDisplayName(data.siteName, DEFAULT_PLATFORM_SETTINGS.siteName),
      enableServicesGlobal: data.enableServicesGlobal !== false,
      serviceLimits: {
        ...DEFAULT_SERVICE_LIMITS,
        ...(data.serviceLimits || {}),
      },
      planFeatureFlags: sanitizePlanFeatureFlags(data.planFeatureFlags),
      tryExchangeRate: sanitizeExchangeRate(data.tryExchangeRate),
      cloudinaryCloudName: sanitizeCloudinaryKey(data.cloudinaryCloudName, 80),
      cloudinaryUploadPreset: sanitizeCloudinaryKey(data.cloudinaryUploadPreset, 80),
      cloudinaryBaseFolder: sanitizeCloudinaryPath(data.cloudinaryBaseFolder),
      brandLogoUrl: sanitizeBrandAsset(data.brandLogoUrl, 70000),
      brandIconUrl: sanitizeBrandAsset(data.brandIconUrl, 45000),
      plans:
        Array.isArray(data.plans) && data.plans.length > 0
          ? data.plans
          : DEFAULT_PLATFORM_SETTINGS.plans,
    };
    writeClientCache(CACHE_KEY_PLATFORM_SETTINGS, resolved);
    return resolved;
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}

export async function savePlatformSettings(
  actor: User,
  settings: Omit<PlatformSettingsDoc, 'updatedAt' | 'updatedBy'>
): Promise<void> {
  const path = 'platform_settings/global';
  const clampLimit = (val: number | undefined, fallback: number) =>
    Math.min(30, Math.max(0, Math.round(Number.isFinite(val) ? Number(val) : fallback)));

  const cleanLimits: ServiceLimitsConfig = {
    trial: clampLimit(settings.serviceLimits?.trial, DEFAULT_SERVICE_LIMITS.trial),
    starter: clampLimit(settings.serviceLimits?.starter, DEFAULT_SERVICE_LIMITS.starter),
    pro: clampLimit(settings.serviceLimits?.pro, DEFAULT_SERVICE_LIMITS.pro),
    enterprise: clampLimit(settings.serviceLimits?.enterprise, DEFAULT_SERVICE_LIMITS.enterprise),
  };
  const enableServicesGlobal = settings.enableServicesGlobal !== false;
  const cleanFeatureFlags = sanitizePlanFeatureFlags(settings.planFeatureFlags);
  const tryExchangeRate = sanitizeExchangeRate(settings.tryExchangeRate);
  const cloudinaryCloudName = sanitizeCloudinaryKey(settings.cloudinaryCloudName, 80);
  const cloudinaryUploadPreset = sanitizeCloudinaryKey(settings.cloudinaryUploadPreset, 80);
  const cloudinaryBaseFolder = sanitizeCloudinaryPath(settings.cloudinaryBaseFolder);
  const brandLogoUrl = sanitizeBrandAsset(settings.brandLogoUrl, 70000);
  const brandIconUrl = sanitizeBrandAsset(settings.brandIconUrl, 45000);

  try {
    await setDoc(doc(db, 'platform_settings', 'global'), {
      siteName: clampStr(formatBrandDisplayName(settings.siteName, 'Linko Pro'), 80),
      trialDays: Math.min(60, Math.max(1, Math.round(settings.trialDays || 7))),
      announcement: clampStr(settings.announcement, 300),
      plans: settings.plans.slice(0, 6),
      enableServicesGlobal,
      serviceLimits: cleanLimits,
      planFeatureFlags: cleanFeatureFlags,
      tryExchangeRate,
      cloudinaryCloudName,
      cloudinaryUploadPreset,
      cloudinaryBaseFolder,
      brandLogoUrl,
      brandIconUrl,
      updatedAt: serverTimestamp(),
      updatedBy: clampStr(actor.email, 160),
    });
    clearClientCache(CACHE_KEY_PLATFORM_SETTINGS);

    await appendAuditLog(actor, {
      action: 'تحديث إعدادات المنصة والباقات والميزات',
      targetTenantId: 'global',
      targetSlug: 'platform_settings',
      category: 'system',
      details: `Trial days: ${settings.trialDays}, TRY rate: ${tryExchangeRate}, Cloudinary: ${cloudinaryCloudName ? 'configured' : 'unset'}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// SLUG CHECK & SELF-SERVICE 7-DAY FREE TRIAL PROVISIONING
// ============================================================================
export async function checkSlugAvailable(rawSlug: string): Promise<{ available: boolean; cleanSlug: string }> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3 || cleanSlug.length > 48) {
    return { available: false, cleanSlug };
  }
  try {
    const snap = await getDoc(doc(db, 'public_profiles', cleanSlug));
    return { available: !snap.exists(), cleanSlug };
  } catch (error) {
    // If permission-denied on get, the doc already exists (expired/suspended tenant owns it)
    if (isPermissionDeniedError(error)) {
      return { available: false, cleanSlug };
    }
    return { available: false, cleanSlug };
  }
}

export async function createTrialTenant(
  user: User,
  input: {
    displayName: string;
    slug: string;
    contactPhone?: string;
    tagline?: string;
    themeId?: string;
    accentColor?: string;
    layoutStyle?: LayoutStyle;
    businessActivity?: string;
    avatarUrl?: string;
    coverUrl?: string;
    fontFamily?: FontFamilyOption;
    nfcMode?: NfcTapMode;
    nfcCardStyle?: NfcCardStyle;
    starterLinks?: Array<{
      title: string;
      url: string;
      platformKey?: PlatformKey;
      iconName?: string;
      color?: string;
    }>;
  }
): Promise<{ tenant: TenantDoc; profile: PublicProfileDoc }> {
  const cleanSlug = sanitizeSlug(input.slug, '');
  if (!cleanSlug || cleanSlug.length < 3) {
    throw new Error('INVALID_SLUG');
  }
  const cleanName = clampStr(input.displayName, 80);
  if (!cleanName) {
    throw new Error('INVALID_NAME');
  }

  const availability = await checkSlugAvailable(cleanSlug);
  if (!availability.available) {
    throw new Error('SLUG_TAKEN');
  }

  const tenantId = user.uid;
  const settings = await fetchPlatformSettings().catch(() => DEFAULT_PLATFORM_SETTINGS);
  const trialDays = Math.min(60, Math.max(1, Math.round(Number(settings.trialDays) || 7)));
  const expiresAtTs = Timestamp.fromMillis(Date.now() + trialDays * 24 * 60 * 60 * 1000);
  const userEmail = clampStr(user.email, 160);

  const safeLayout: LayoutStyle = ALLOWED_LAYOUT_STYLES.includes(input.layoutStyle as LayoutStyle)
    ? (input.layoutStyle as LayoutStyle)
    : 'classic_list';

  const validatedAvatar = sanitizeMediaUrl(input.avatarUrl || '', 'image');
  const validatedCover = sanitizeMediaUrl(input.coverUrl || '', 'image');
  const isUploadedAvatar =
    validatedAvatar.startsWith('data:image/') && validatedAvatar.length <= AVATAR_MAX_DATA_URL_LEN;
  const isUploadedCover =
    validatedCover.startsWith('data:image/') && validatedCover.length <= COVER_MAX_DATA_URL_LEN;

  const safeAvatarField = isUploadedAvatar
    ? MEDIA_AVATAR_SENTINEL
    : validatedAvatar.startsWith('http')
      ? clampStr(validatedAvatar, 600)
      : '';
  const safeCoverField = isUploadedCover
    ? MEDIA_COVER_SENTINEL
    : validatedCover.startsWith('http')
      ? clampStr(validatedCover, 600)
      : '';

  const tenantPayload = {
    ownerUid: user.uid,
    ownerEmail: userEmail,
    slug: cleanSlug,
    displayName: cleanName,
    plan: 'trial' as SaasPlanId,
    status: 'trial' as TenantStatus,
    isVerified: false,
    trialStartedAt: serverTimestamp(),
    expiresAt: expiresAtTs,
    billingNotes: '',
    viewsCount: 0,
    clicksCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const profilePayload = {
    tenantId,
    ownerUid: user.uid,
    slug: cleanSlug,
    displayName: cleanName,
    tagline: clampStr(input.tagline || 'صفحة روابط ذكية وبطاقة NFC رقمية', 140),
    bio: clampStr('مرحباً بك في صفحتي الرسمية. تواصل معي مباشرة عبر الروابط أدناه.', 500),
    avatarUrl: safeAvatarField,
    coverUrl: safeCoverField,
    themeId: clampStr(input.themeId || 'instagram-vibe', 60),
    accentColor: clampStr(input.accentColor || '#e1306c', 24),
    layoutStyle: safeLayout,
    businessActivity: clampStr(input.businessActivity || 'agency', 40),
    templateId: clampStr(input.businessActivity || 'agency', 64),
    isVerified: false,
    contactPhone: clampStr(input.contactPhone, 40),
    contactEmail: '',
    contactWhatsapp: clampStr(input.contactPhone, 40),
    contactAddress: '',
    contactCompany: cleanName.slice(0, 100),
    contactJobTitle: '',
    contactWebsite: '',
    enableVCard: true,
    enableWebShare: true,
    showServices: false,
    enableBooking: false,
    fontFamily: clampStr(input.fontFamily || 'cairo', 24) as FontFamilyOption,
    nfcMode: clampStr(input.nfcMode || 'bio_page', 24) as NfcTapMode,
    nfcCardStyle: clampStr(input.nfcCardStyle || 'obsidian_gold', 24) as NfcCardStyle,
    hideBranding: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'tenants', tenantId), tenantPayload);
    batch.set(doc(db, 'public_profiles', cleanSlug), profilePayload);
    if (isUploadedAvatar || isUploadedCover) {
      batch.set(doc(db, 'public_profiles', cleanSlug, 'media', 'assets'), {
        avatarData: isUploadedAvatar ? validatedAvatar : '',
        coverData: isUploadedCover ? validatedCover : '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tenants/${tenantId}`);
  }

  // Initialize live analytics summary doc after parent batch commits
  try {
    await setDoc(doc(db, 'public_profiles', cleanSlug, 'stats', 'summary'), {
      viewsCount: 0,
      clicksCount: 0,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking: will auto-initialize on first visit
  }

  // Save wizard starter links (if provided) or phone quick link
  const initialLinks = (input.starterLinks || []).slice(0, 15);
  if (initialLinks.length > 0) {
    for (let i = 0; i < initialLinks.length; i += 1) {
      const item = initialLinks[i];
      const safeUrl = clampStr(sanitizeHref(item.url, true) || '', 500);
      if (!safeUrl || safeUrl === '#') continue;
      try {
        const linkId = makeSafeDocId('lnk');
        await setDoc(doc(db, 'public_profiles', cleanSlug, 'links', linkId), {
          title: clampStr(item.title || 'رابط مباشر', 100),
          url: safeUrl,
          platformKey: clampStr(item.platformKey || 'custom', 32),
          iconName: clampStr(item.iconName || 'Link', 40),
          color: clampStr(item.color || '#e1306c', 24),
          badge: '',
          order: i,
          isActive: true,
          isPinned: i === 0,
          clicks: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking starter link
      }
    }
  } else {
    const phoneDigits = (input.contactPhone || '').replace(/[^0-9]/g, '');
    if (phoneDigits.length >= 7) {
      try {
        const linkId = makeSafeDocId('lnk');
        await setDoc(doc(db, 'public_profiles', cleanSlug, 'links', linkId), {
          title: 'تواصل عبر واتساب',
          url: `https://wa.me/${phoneDigits}`,
          platformKey: 'whatsapp',
          iconName: 'MessageCircle',
          color: '#25D366',
          badge: '',
          order: 0,
          isActive: true,
          isPinned: false,
          clicks: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking starter link
      }
    }
  }

  const fetchedTenant = await fetchMyTenant(user.uid);
  const fetchedProfileSnap = await getDoc(doc(db, 'public_profiles', cleanSlug));
  return {
    tenant: fetchedTenant!,
    profile: fetchedProfileSnap.data() as PublicProfileDoc,
  };
}

// ============================================================================
// TENANT WORKSPACE & PUBLIC PROFILE READS / WRITES
// ============================================================================
export async function fetchMyTenant(uid: string): Promise<TenantDoc | null> {
  const path = `tenants/${uid}`;
  try {
    const directSnap = await getDoc(doc(db, 'tenants', uid));
    if (directSnap.exists()) {
      return { id: directSnap.id, ...(directSnap.data() as Omit<TenantDoc, 'id'>) };
    }
    const q = query(collection(db, 'tenants'), where('ownerUid', '==', uid), limit(1));
    const listSnap = await getDocs(q);
    if (!listSnap.empty) {
      const first = listSnap.docs[0];
      return { id: first.id, ...(first.data() as Omit<TenantDoc, 'id'>) };
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchTenantById(tenantId: string): Promise<TenantDoc | null> {
  const path = `tenants/${tenantId}`;
  try {
    const snap = await getDoc(doc(db, 'tenants', tenantId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<TenantDoc, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export type PublicProfileLoadResult =
  | {
      state: 'ok';
      profile: PublicProfileDoc;
      links: BioLinkDoc[];
      services: BioServiceDoc[];
      stats: ProfileStatsDoc;
    }
  | { state: 'not_found' }
  | { state: 'paused' }
  | { state: 'error'; debugCode?: string };

interface FirestoreRestValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FirestoreRestValue[] };
  mapValue?: { fields?: Record<string, FirestoreRestValue> };
}

function decodeFirestoreRestValue(val: FirestoreRestValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue ?? '';
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue ?? 0);
  if ('doubleValue' in val) return Number(val.doubleValue ?? 0);
  if ('timestampValue' in val && val.timestampValue) {
    const parsed = new Date(val.timestampValue);
    return Number.isNaN(parsed.getTime()) ? undefined : Timestamp.fromDate(parsed);
  }
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue?.values || []).map((item) => decodeFirestoreRestValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const key of Object.keys(fields)) {
      out[key] = decodeFirestoreRestValue(fields[key]);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreRestFields(
  fields?: Record<string, FirestoreRestValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const key of Object.keys(fields)) {
    out[key] = decodeFirestoreRestValue(fields[key]);
  }
  return out;
}

function withPromiseTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('firestore-timeout')), timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function readPreloadedPublicProfile(expectedSlug: string): PublicProfileLoadResult | null {
  if (typeof document === 'undefined') return null;
  const cleanExpected = sanitizeSlug(expectedSlug, '');
  if (!cleanExpected) return null;
  try {
    const el = document.getElementById('__linkinpro_public_data__');
    if (!el || !el.textContent) return null;
    const parsed = JSON.parse(el.textContent) as {
      state?: string;
      slug?: string;
      profile?: PublicProfileDoc;
      links?: BioLinkDoc[];
      services?: BioServiceDoc[];
      stats?: ProfileStatsDoc;
    };
    if (!parsed || typeof parsed !== 'object') return null;
    const payloadSlug = sanitizeSlug(parsed.slug || parsed.profile?.slug || '', '');
    if (payloadSlug !== cleanExpected) return null;
    if (parsed.state === 'not_found') return { state: 'not_found' };
    if (parsed.state === 'paused') return { state: 'paused' };
    if (parsed.state === 'ok' && parsed.profile?.slug) {
      return {
        state: 'ok',
        profile: {
          ...parsed.profile,
          avatarUrl:
            parsed.profile.avatarUrl === MEDIA_AVATAR_SENTINEL ? '' : parsed.profile.avatarUrl,
          coverUrl:
            parsed.profile.coverUrl === MEDIA_COVER_SENTINEL ? '' : parsed.profile.coverUrl,
        },
        links: Array.isArray(parsed.links) ? parsed.links : [],
        services: Array.isArray(parsed.services) ? parsed.services : [],
        stats: parsed.stats || { viewsCount: 0, clicksCount: 0 },
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 7000
): Promise<{ ok: boolean; status: number; isJson: boolean; data: T | null; errTag?: string }> {
  let controller: AbortController | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    if (typeof AbortController !== 'undefined') {
      controller = new AbortController();
      timer = setTimeout(() => controller?.abort(), timeoutMs);
    }
  } catch {
    controller = null;
  }
  try {
    const res = await fetch(url, controller ? { ...init, signal: controller.signal } : init);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const isJson = contentType.includes('application/json');
    if (!isJson) {
      return { ok: res.ok, status: res.status, isJson: false, data: null, errTag: `ct_${res.status}` };
    }
    const data = (await res.json()) as T;
    return { ok: res.ok, status: res.status, isJson: true, data };
  } catch (err) {
    const name = (err as { name?: string })?.name || '';
    return {
      ok: false,
      status: 0,
      isJson: false,
      data: null,
      errTag: name === 'AbortError' ? 'timeout' : 'net',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Same-origin server proxy backed by unauthenticated Firestore REST.
 * Works reliably inside mobile simulator iframes, Safari, and strict proxies
 * where third-party origins or Firestore Web SDK long-polling channels hang.
 */
async function fetchPublicProfileViaSameOriginApi(
  cleanSlug: string
): Promise<PublicProfileLoadResult> {
  if (typeof window === 'undefined') {
    return { state: 'error', debugCode: 'api:nowin' };
  }
  const result = await fetchJsonWithTimeout<PublicProfileLoadResult>(
    `/api/public/profile/${encodeURIComponent(cleanSlug)}`,
    { method: 'GET', cache: 'default', headers: { Accept: 'application/json' } },
    8000
  );
  // Only trust 404/403 when returned as JSON by our API (ignore HTML proxy / missing-route responses).
  if (!result.isJson || !result.data) {
    return { state: 'error', debugCode: `api:${result.errTag || result.status}` };
  }
  if (result.status === 404 || result.data.state === 'not_found') {
    return { state: 'not_found' };
  }
  if (result.status === 403 || result.data.state === 'paused') {
    return { state: 'paused' };
  }
  if (!result.ok) {
    return { state: 'error', debugCode: `api:${result.status}` };
  }
  const data = result.data;
  if (data.state === 'ok' && data.profile?.slug) {
    return {
      state: 'ok',
      profile: {
        ...data.profile,
        avatarUrl:
          data.profile.avatarUrl === MEDIA_AVATAR_SENTINEL
            ? ''
            : data.profile.avatarUrl,
        coverUrl:
          data.profile.coverUrl === MEDIA_COVER_SENTINEL
            ? ''
            : data.profile.coverUrl,
      },
      links: Array.isArray(data.links) ? data.links : [],
      services: Array.isArray(data.services) ? data.services : [],
      stats: data.stats || { viewsCount: 0, clicksCount: 0 },
    };
  }
  return { state: 'error', debugCode: 'api:bad' };
}

/**
 * Read-only REST loader for public bio pages.
 * Uses credentials: 'omit' so extension/mobile-simulator iframes never depend on cookies,
 * IndexedDB, or Firestore WebChannel streams. Security rules are strictly enforced (403 -> paused).
 */
async function fetchPublicProfileViaRest(
  cleanSlug: string,
  includeOwnerData = false
): Promise<PublicProfileLoadResult> {
  const restBase = getPublicFirestoreRestBase();
  const safeSlug = encodeURIComponent(cleanSlug);
  const profileUrl = `${restBase}/public_profiles/${safeSlug}`;
  const runQueryUrl = `${profileUrl}:runQuery`;

  try {
    const profileResp = await fetchJsonWithTimeout<{ fields?: Record<string, FirestoreRestValue> }>(
      profileUrl,
      { method: 'GET', cache: includeOwnerData ? 'no-store' : 'default', credentials: 'omit' },
      7000
    );
    if (profileResp.status === 404 && profileResp.isJson) return { state: 'not_found' };
    if (profileResp.status === 403 && profileResp.isJson) return { state: 'paused' };
    if (!profileResp.ok || !profileResp.data) {
      return { state: 'error', debugCode: `rest:${profileResp.errTag || profileResp.status}` };
    }

    const rawProfile = decodeFirestoreRestFields(profileResp.data.fields) as unknown as PublicProfileDoc;
    if (!rawProfile || !rawProfile.slug) {
      return { state: 'not_found' };
    }

    const needsMediaHydration =
      rawProfile.avatarUrl === MEDIA_AVATAR_SENTINEL || rawProfile.coverUrl === MEDIA_COVER_SENTINEL;

    const [linksResp, servicesResp, statsResp, mediaResp] = await Promise.all([
      fetchJsonWithTimeout<
        Array<{ document?: { name?: string; fields?: Record<string, FirestoreRestValue> } }>
      >(
        runQueryUrl,
        {
          method: 'POST',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'links' }], limit: 50 } }),
        },
        4500
      ),
      includeOwnerData
        ? fetchJsonWithTimeout<
            Array<{ document?: { name?: string; fields?: Record<string, FirestoreRestValue> } }>
          >(
            runQueryUrl,
            {
              method: 'POST',
              credentials: 'omit',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'services' }], limit: 30 } }),
            },
            4500
          )
        : Promise.resolve(null),
      includeOwnerData
        ? fetchJsonWithTimeout<{ fields?: Record<string, FirestoreRestValue> }>(
            `${profileUrl}/stats/summary`,
            { method: 'GET', cache: 'no-store', credentials: 'omit' },
            3500
          )
        : Promise.resolve(null),
      needsMediaHydration
        ? fetchJsonWithTimeout<{ fields?: Record<string, FirestoreRestValue> }>(
            `${profileUrl}/media/assets`,
            { method: 'GET', cache: 'default', credentials: 'omit' },
            3500
          )
        : Promise.resolve(null),
    ]);

    const profile: PublicProfileDoc = { ...rawProfile };
    if (!includeOwnerData) {
      delete (profile as unknown as Record<string, unknown>).ownerUid;
      delete (profile as unknown as Record<string, unknown>).tenantId;
    }
    if (needsMediaHydration && mediaResp?.ok && mediaResp.data) {
      const mediaData = decodeFirestoreRestFields(mediaResp.data.fields) as Partial<ProfileMediaDoc>;
      if (profile.avatarUrl === MEDIA_AVATAR_SENTINEL) {
        profile.avatarUrl = sanitizeMediaUrl(mediaData.avatarData || '', 'image');
      }
      if (profile.coverUrl === MEDIA_COVER_SENTINEL) {
        profile.coverUrl = sanitizeMediaUrl(mediaData.coverData || '', 'image');
      }
    }

    let links: BioLinkDoc[] = [];
    if (linksResp.ok && Array.isArray(linksResp.data)) {
      links = linksResp.data
        .filter((row) => Boolean(row.document?.fields))
        .map((row) => {
          const id = (row.document?.name || '').split('/').pop() || makeSafeDocId('lnk');
          const fields = decodeFirestoreRestFields(row.document?.fields) as Omit<BioLinkDoc, 'id'>;
          if (!includeOwnerData) {
            delete (fields as unknown as Record<string, unknown>).clicks;
          }
          return { id, ...fields };
        })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }

    let services: BioServiceDoc[] = [];
    if (includeOwnerData && servicesResp?.ok && Array.isArray(servicesResp.data)) {
      services = servicesResp.data
        .filter((row) => Boolean(row.document?.fields))
        .map((row) => {
          const id = (row.document?.name || '').split('/').pop() || makeSafeDocId('srv');
          return { id, ...(decodeFirestoreRestFields(row.document?.fields) as Omit<BioServiceDoc, 'id'>) };
        })
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }

    const statsData: Partial<ProfileStatsDoc> | null =
      includeOwnerData && statsResp?.ok && statsResp.data
        ? (decodeFirestoreRestFields(statsResp.data.fields) as Partial<ProfileStatsDoc>)
        : null;

    const sumLinkClicks = includeOwnerData
      ? links.reduce((acc, l) => acc + (Number(l.clicks) || 0), 0)
      : 0;
    const stats: ProfileStatsDoc = {
      viewsCount: Number(statsData?.viewsCount) || 0,
      clicksCount: Math.max(Number(statsData?.clicksCount) || 0, sumLinkClicks),
      inquiriesCount: Number(statsData?.inquiriesCount) || 0,
      vcardCount: Number(statsData?.vcardCount) || 0,
      nfcTapsCount: Number(statsData?.nfcTapsCount) || 0,
      updatedAt: statsData?.updatedAt,
    };

    return { state: 'ok', profile, links, services, stats };
  } catch {
    return { state: 'error' };
  }
}

export async function fetchPublicProfileWithContent(
  rawSlug: string,
  options?: { includeOwnerData?: boolean }
): Promise<PublicProfileLoadResult> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) {
    return { state: 'not_found' };
  }
  const includeOwnerData = Boolean(options?.includeOwnerData);

  // Sequential single-path loading to avoid doubling Firestore reads per visitor.
  // Public visitors try the 60s cached same-origin API first and fall back to REST only on error.
  let fastResult: PublicProfileLoadResult;
  if (!includeOwnerData) {
    const apiResult = await fetchPublicProfileViaSameOriginApi(cleanSlug);
    if (apiResult.state !== 'error') {
      return apiResult;
    }
    fastResult = await fetchPublicProfileViaRest(cleanSlug, false);
  } else {
    fastResult = await fetchPublicProfileViaRest(cleanSlug, true);
  }

  if (fastResult.state === 'ok' || fastResult.state === 'not_found') {
    return fastResult;
  }

  // If the page is paused (403) or HTTP failed, allow a signed-in owner / Master Admin one fast SDK check.
  if (!auth.currentUser) {
    return fastResult;
  }

  try {
    const profileSnap = await withPromiseTimeout(
      getDoc(doc(db, 'public_profiles', cleanSlug)),
      3000
    );
    if (!profileSnap.exists()) {
      return fastResult.state === 'paused' ? { state: 'paused' } : { state: 'not_found' };
    }
    const rawProfile = profileSnap.data() as PublicProfileDoc;
    const needsMediaHydration =
      rawProfile.avatarUrl === MEDIA_AVATAR_SENTINEL || rawProfile.coverUrl === MEDIA_COVER_SENTINEL;

    const [linksSnap, servicesSnap, statsSnap, mediaSnap] = await Promise.all([
      withPromiseTimeout(
        getDocs(query(collection(db, 'public_profiles', cleanSlug, 'links'), limit(50))),
        3000
      ).catch(() => null),
      withPromiseTimeout(
        getDocs(query(collection(db, 'public_profiles', cleanSlug, 'services'), limit(30))),
        3000
      ).catch(() => null),
      withPromiseTimeout(
        getDoc(doc(db, 'public_profiles', cleanSlug, 'stats', 'summary')),
        2500
      ).catch(() => null),
      needsMediaHydration
        ? withPromiseTimeout(
            getDoc(doc(db, 'public_profiles', cleanSlug, 'media', 'assets')),
            2500
          ).catch(() => null)
        : Promise.resolve(null),
    ]);

    const profile: PublicProfileDoc = { ...rawProfile };
    if (needsMediaHydration) {
      const mediaData = mediaSnap && mediaSnap.exists() ? (mediaSnap.data() as Partial<ProfileMediaDoc>) : null;
      if (profile.avatarUrl === MEDIA_AVATAR_SENTINEL) {
        profile.avatarUrl = sanitizeMediaUrl(mediaData?.avatarData || '', 'image');
      }
      if (profile.coverUrl === MEDIA_COVER_SENTINEL) {
        profile.coverUrl = sanitizeMediaUrl(mediaData?.coverData || '', 'image');
      }
    }

    const links: BioLinkDoc[] = linksSnap
      ? linksSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<BioLinkDoc, 'id'>) }))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : [];

    const services: BioServiceDoc[] = servicesSnap
      ? servicesSnap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<BioServiceDoc, 'id'>) }))
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      : [];

    const statsData = statsSnap && statsSnap.exists() ? (statsSnap.data() as Partial<ProfileStatsDoc>) : null;
    const sumLinkClicks = links.reduce((acc, l) => acc + (Number(l.clicks) || 0), 0);
    const stats: ProfileStatsDoc = {
      viewsCount: Number(statsData?.viewsCount) || 0,
      clicksCount: Math.max(Number(statsData?.clicksCount) || 0, sumLinkClicks),
      inquiriesCount: Number(statsData?.inquiriesCount) || 0,
      vcardCount: Number(statsData?.vcardCount) || 0,
      nfcTapsCount: Number(statsData?.nfcTapsCount) || 0,
      updatedAt: statsData?.updatedAt,
    };

    return { state: 'ok', profile, links, services, stats };
  } catch (error) {
    if (isPermissionDeniedError(error) || fastResult.state === 'paused') {
      return { state: 'paused' };
    }
    return { state: 'error' };
  }
}

// ============================================================================
// CUSTOM DOMAIN RESOLUTION & CUSTOMER INQUIRIES
// ============================================================================
export function normalizeDomainInput(raw: string): string {
  const cleaned = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.+$/, '');
  if (!cleaned || cleaned.length < 3 || cleaned.length > 120) return '';
  if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(cleaned)) return '';
  return cleaned;
}

export async function resolveSlugFromCustomDomain(rawHostname: string): Promise<string | null> {
  const cleanHost = normalizeDomainInput(rawHostname);
  if (!cleanHost) return null;
  if (
    cleanHost === 'localhost' ||
    cleanHost.endsWith('.localhost') ||
    cleanHost === 'linko.alaareklam.com' ||
    cleanHost.endsWith('.alaareklam.com') ||
    cleanHost.endsWith('.run.app') ||
    cleanHost.endsWith('.web.app') ||
    cleanHost.endsWith('.firebaseapp.com')
  ) {
    return null;
  }
  const cacheKey = `${CACHE_KEY_DOMAIN_PREFIX}${cleanHost}`;
  const cached = readClientCache<string>(cacheKey, 10 * 60_000);
  if (cached !== null) return cached || null;
  try {
    const snap = await withPromiseTimeout(getDoc(doc(db, 'custom_domains', cleanHost)), 3000);
    if (!snap.exists()) {
      writeClientCache(cacheKey, '');
      return null;
    }
    const data = snap.data() as CustomDomainMappingDoc;
    if (!data.isActive || !data.slug) {
      writeClientCache(cacheKey, '');
      return null;
    }
    const resolved = sanitizeSlug(data.slug, '') || '';
    writeClientCache(cacheKey, resolved);
    return resolved || null;
  } catch {
    return null;
  }
}

export async function submitPublicInquiry(
  rawSlug: string,
  input: {
    inquiryType: InquiryType;
    senderName: string;
    senderContact: string;
    message: string;
    rating?: number;
  }
): Promise<string> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) {
    throw new Error('INVALID_SLUG');
  }

  const senderName = clampStr(input.senderName, 80);
  const message = clampStr(input.message, 800);
  if (!senderName || !message) {
    throw new Error('INQUIRY_FIELDS_REQUIRED');
  }
  const senderContact = clampStr(input.senderContact, 120);
  const inquiryType: InquiryType =
    input.inquiryType === 'order' || input.inquiryType === 'review' ? input.inquiryType : 'message';
  const rawRating = Math.round(Number(input.rating) || 0);
  const rating = inquiryType === 'review' ? Math.min(5, Math.max(1, rawRating || 5)) : Math.min(5, Math.max(0, rawRating));

  const inquiryId = makeSafeDocId('inq');
  const path = `public_profiles/${cleanSlug}/inquiries/${inquiryId}`;

  try {
    await setDoc(doc(db, 'public_profiles', cleanSlug, 'inquiries', inquiryId), {
      inquiryType,
      senderName,
      senderContact,
      message,
      rating,
      status: 'new',
      ownerNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Increment live stats inquiriesCount non-blockingly
  const statsRef = doc(db, 'public_profiles', cleanSlug, 'stats', 'summary');
  try {
    await updateDoc(statsRef, {
      inquiriesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    try {
      await setDoc(statsRef, {
        viewsCount: 0,
        clicksCount: 0,
        inquiriesCount: 1,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking
    }
  }

  return inquiryId;
}

export async function fetchProfileInquiries(rawSlug: string): Promise<ProfileInquiryDoc[]> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) return [];
  const path = `public_profiles/${cleanSlug}/inquiries`;
  try {
    const q = query(collection(db, 'public_profiles', cleanSlug, 'inquiries'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<ProfileInquiryDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    if (isPermissionDeniedError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeProfileInquiries(
  rawSlug: string,
  onUpdate: (items: ProfileInquiryDoc[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) {
    onUpdate([]);
    return () => {};
  }
  const q = query(collection(db, 'public_profiles', cleanSlug, 'inquiries'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<ProfileInquiryDoc, 'id'>) }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onUpdate(items);
    },
    (err) => {
      if (isPermissionDeniedError(err)) {
        onUpdate([]);
      } else {
        onError?.(err);
      }
    }
  );
}

export async function updateProfileInquiryStatus(
  rawSlug: string,
  inquiryId: string,
  patch: { status: InquiryStatus; ownerNote?: string }
): Promise<void> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  const safeId = (inquiryId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanSlug || !safeId) throw new Error('INVALID_INQUIRY_ID');
  const path = `public_profiles/${cleanSlug}/inquiries/${safeId}`;
  try {
    await updateDoc(doc(db, 'public_profiles', cleanSlug, 'inquiries', safeId), {
      status: patch.status,
      ownerNote: clampStr(patch.ownerNote, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProfileInquiry(rawSlug: string, inquiryId: string): Promise<void> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  const safeId = (inquiryId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanSlug || !safeId) throw new Error('INVALID_INQUIRY_ID');
  const path = `public_profiles/${cleanSlug}/inquiries/${safeId}`;
  try {
    await deleteDoc(doc(db, 'public_profiles', cleanSlug, 'inquiries', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface PlatformStatsSummary {
  totalViews: number;
  totalClicks: number;
  totalInquiries: number;
  byTenantId: Record<string, { viewsCount: number; clicksCount: number; inquiriesCount: number }>;
}

export async function fetchPlatformStatsSummary(tenants: TenantDoc[]): Promise<PlatformStatsSummary> {
  const byTenantId: Record<string, { viewsCount: number; clicksCount: number; inquiriesCount: number }> = {};
  let totalViews = 0;
  let totalClicks = 0;
  let totalInquiries = 0;

  await Promise.all(
    tenants.slice(0, 60).map(async (t) => {
      try {
        const snap = await getDoc(doc(db, 'public_profiles', t.slug, 'stats', 'summary'));
        const data = snap.exists() ? (snap.data() as Partial<ProfileStatsDoc>) : null;
        const viewsCount = Math.max(Number(data?.viewsCount) || 0, Number(t.viewsCount) || 0);
        const clicksCount = Math.max(Number(data?.clicksCount) || 0, Number(t.clicksCount) || 0);
        const inquiriesCount = Number(data?.inquiriesCount) || 0;
        byTenantId[t.id] = { viewsCount, clicksCount, inquiriesCount };
        totalViews += viewsCount;
        totalClicks += clicksCount;
        totalInquiries += inquiriesCount;
      } catch {
        const viewsCount = Number(t.viewsCount) || 0;
        const clicksCount = Number(t.clicksCount) || 0;
        byTenantId[t.id] = { viewsCount, clicksCount, inquiriesCount: 0 };
        totalViews += viewsCount;
        totalClicks += clicksCount;
      }
    })
  );

  return { totalViews, totalClicks, totalInquiries, byTenantId };
}

/**
 * Records a real public page view once per browser session for the given slug.
 * Never throws so the public bio experience remains fast and uninterrupted.
 */
export interface DailyAnalyticsPoint {
  date: string; // YYYY-MM-DD
  views: number;
  clicks: number;
  vcard: number;
  nfc: number;
}

export interface SourceAnalyticsItem {
  key: TrafficSourceKey;
  views: number;
}

export interface CountryAnalyticsItem {
  code: string;
  views: number;
}

export interface ProfileAnalyticsBreakdown {
  daily: DailyAnalyticsPoint[];
  sources: SourceAnalyticsItem[];
  countries: CountryAnalyticsItem[];
  hasBreakdownAccess: boolean;
}

async function incrementDailyAnalyticsMetric(
  cleanSlug: string,
  field: 'views' | 'clicks' | 'vcard' | 'nfc'
): Promise<void> {
  const dateKey = getTodayDateKey();
  const dailyRef = doc(db, 'public_profiles', cleanSlug, 'analytics_daily', dateKey);
  try {
    await updateDoc(dailyRef, {
      [field]: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'not-found') {
      try {
        await setDoc(dailyRef, {
          date: dateKey,
          views: field === 'views' ? 1 : 0,
          clicks: field === 'clicks' ? 1 : 0,
          vcard: field === 'vcard' ? 1 : 0,
          nfc: field === 'nfc' ? 1 : 0,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking (e.g. rules not yet deployed or race condition)
      }
    }
  }
}

async function incrementSourceAnalyticsView(
  cleanSlug: string,
  rawSource: TrafficSourceKey
): Promise<void> {
  const sourceKey: TrafficSourceKey = (ALLOWED_TRAFFIC_SOURCES as readonly string[]).includes(rawSource)
    ? rawSource
    : 'other';
  const sourceRef = doc(db, 'public_profiles', cleanSlug, 'analytics_sources', sourceKey);
  try {
    await updateDoc(sourceRef, {
      views: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'not-found') {
      try {
        await setDoc(sourceRef, {
          key: sourceKey,
          views: 1,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking
      }
    }
  }
}

async function incrementCountryAnalyticsView(
  cleanSlug: string,
  rawCountryCode: string
): Promise<void> {
  const countryCode = sanitizeCountryCode(rawCountryCode);
  const countryRef = doc(db, 'public_profiles', cleanSlug, 'analytics_countries', countryCode);
  try {
    await updateDoc(countryRef, {
      views: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'not-found') {
      try {
        await setDoc(countryRef, {
          code: countryCode,
          views: 1,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking
      }
    }
  }
}

/**
 * Fetches real daily time-series, traffic sources, and geographic visitor stats
 * for a profile owner or Master Admin. Never throws on missing rules/empty data.
 */
export async function fetchProfileAnalyticsBreakdown(
  rawSlug: string
): Promise<ProfileAnalyticsBreakdown> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) {
    return { daily: [], sources: [], countries: [], hasBreakdownAccess: true };
  }

  let hasBreakdownAccess = true;

  const [dailySnap, sourcesSnap, countriesSnap] = await Promise.all([
    getDocs(query(collection(db, 'public_profiles', cleanSlug, 'analytics_daily'), limit(45))).catch(
      (err) => {
        if (isPermissionDeniedError(err)) hasBreakdownAccess = false;
        return null;
      }
    ),
    getDocs(query(collection(db, 'public_profiles', cleanSlug, 'analytics_sources'), limit(20))).catch(
      (err) => {
        if (isPermissionDeniedError(err)) hasBreakdownAccess = false;
        return null;
      }
    ),
    getDocs(query(collection(db, 'public_profiles', cleanSlug, 'analytics_countries'), limit(40))).catch(
      (err) => {
        if (isPermissionDeniedError(err)) hasBreakdownAccess = false;
        return null;
      }
    ),
  ]);

  const daily: DailyAnalyticsPoint[] = [];
  if (dailySnap) {
    dailySnap.forEach((docSnap) => {
      const data = docSnap.data();
      const date = typeof data.date === 'string' && data.date ? data.date : docSnap.id;
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        daily.push({
          date,
          views: Number(data.views) || 0,
          clicks: Number(data.clicks) || 0,
          vcard: Number(data.vcard) || 0,
          nfc: Number(data.nfc) || 0,
        });
      }
    });
    daily.sort((a, b) => a.date.localeCompare(b.date));
  }

  const sources: SourceAnalyticsItem[] = [];
  if (sourcesSnap) {
    sourcesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const rawKey = typeof data.key === 'string' ? data.key : docSnap.id;
      const key: TrafficSourceKey = (ALLOWED_TRAFFIC_SOURCES as readonly string[]).includes(rawKey)
        ? (rawKey as TrafficSourceKey)
        : 'other';
      const views = Number(data.views) || 0;
      if (views > 0) {
        sources.push({ key, views });
      }
    });
    sources.sort((a, b) => b.views - a.views);
  }

  const countries: CountryAnalyticsItem[] = [];
  if (countriesSnap) {
    countriesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      const code = sanitizeCountryCode(typeof data.code === 'string' ? data.code : docSnap.id);
      const views = Number(data.views) || 0;
      if (views > 0) {
        countries.push({ code, views });
      }
    });
    countries.sort((a, b) => b.views - a.views);
  }

  return { daily, sources, countries, hasBreakdownAccess };
}

export async function trackPublicProfileView(rawSlug: string): Promise<void> {
  if (isLikelyBotVisitor()) return;
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) return;

  if (hasRecentAnalyticsSession('view', cleanSlug)) {
    return;
  }

  const statsRef = doc(db, 'public_profiles', cleanSlug, 'stats', 'summary');
  try {
    await updateDoc(statsRef, {
      viewsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'not-found') {
      try {
        await setDoc(statsRef, {
          viewsCount: 1,
          clicksCount: 0,
          updatedAt: serverTimestamp(),
        });
      } catch {
        return;
      }
    } else {
      return;
    }
  }

  markAnalyticsSession('view', cleanSlug);

  // Record real daily views, traffic source, and geographic country in parallel (non-blocking)
  const trafficSource = detectTrafficSource();
  void Promise.allSettled([
    incrementDailyAnalyticsMetric(cleanSlug, 'views'),
    incrementSourceAnalyticsView(cleanSlug, trafficSource),
    detectVisitorCountryCode().then((countryCode) =>
      incrementCountryAnalyticsView(cleanSlug, countryCode)
    ),
  ]);
}

/**
 * Records a real click on an active public bio link, atomically incrementing
 * both the individual link's clicks counter and the profile's aggregate clicksCount,
 * plus the daily clicks bucket.
 */
export async function trackPublicLinkClick(rawSlug: string, linkId: string): Promise<void> {
  if (isLikelyBotVisitor()) return;
  const cleanSlug = sanitizeSlug(rawSlug, '');
  const safeLinkId = (linkId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanSlug || cleanSlug.length < 3 || !safeLinkId) return;

  const linkRef = doc(db, 'public_profiles', cleanSlug, 'links', safeLinkId);
  const statsRef = doc(db, 'public_profiles', cleanSlug, 'stats', 'summary');

  try {
    const batch = writeBatch(db);
    batch.update(linkRef, {
      clicks: increment(1),
      updatedAt: serverTimestamp(),
    });
    batch.update(statsRef, {
      clicksCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch {
    // Fallback if stats/summary hasn't been initialized yet for an older profile
    try {
      await updateDoc(linkRef, {
        clicks: increment(1),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking
    }
    try {
      await setDoc(statsRef, {
        viewsCount: 0,
        clicksCount: 1,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking
    }
  }

  void incrementDailyAnalyticsMetric(cleanSlug, 'clicks');
}

/**
 * Records a vCard contact download (strictly +1 atomic increment).
 * Never throws so contact saving always succeeds immediately.
 */
export async function trackPublicVCardDownload(rawSlug: string): Promise<void> {
  if (isLikelyBotVisitor()) return;
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) return;
  const statsRef = doc(db, 'public_profiles', cleanSlug, 'stats', 'summary');
  try {
    await updateDoc(statsRef, {
      vcardCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'not-found') {
      try {
        await setDoc(statsRef, {
          viewsCount: 0,
          clicksCount: 0,
          vcardCount: 1,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Non-blocking (e.g. rules not yet deployed)
      }
    }
  }

  void incrementDailyAnalyticsMetric(cleanSlug, 'vcard');
}

/**
 * Records an NFC card tap arrival once per browser session for the given slug.
 * Never throws so the public bio experience stays instant.
 */
export async function trackPublicNfcTap(rawSlug: string): Promise<void> {
  if (isLikelyBotVisitor()) return;
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) return;
  if (hasRecentAnalyticsSession('nfc', cleanSlug)) {
    return;
  }

  const statsRef = doc(db, 'public_profiles', cleanSlug, 'stats', 'summary');
  try {
    await updateDoc(statsRef, {
      nfcTapsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'not-found') {
      try {
        await setDoc(statsRef, {
          viewsCount: 0,
          clicksCount: 0,
          nfcTapsCount: 1,
          updatedAt: serverTimestamp(),
        });
      } catch {
        return;
      }
    } else {
      return;
    }
  }

  markAnalyticsSession('nfc', cleanSlug);

  void incrementDailyAnalyticsMetric(cleanSlug, 'nfc');
}

export async function saveWorkspaceProfileAndLinks(
  tenantDoc: TenantDoc,
  nextProfile: TenantProfile,
  existingLinkIds: string[]
): Promise<void> {
  const slug = tenantDoc.slug;
  const profilePath = `public_profiles/${slug}`;

  // Handle both external HTTPS image URLs (stored directly on public_profiles/{slug})
  // and compressed device-uploaded images (stored safely in public_profiles/{slug}/media/assets).
  const validatedAvatar = sanitizeMediaUrl(nextProfile.avatarUrl, 'image');
  const validatedCover = sanitizeMediaUrl(nextProfile.coverUrl, 'image');

  const isUploadedAvatar =
    validatedAvatar.startsWith('data:image/') && validatedAvatar.length <= AVATAR_MAX_DATA_URL_LEN;
  const isUploadedCover =
    validatedCover.startsWith('data:image/') && validatedCover.length <= COVER_MAX_DATA_URL_LEN;

  const safeAvatarField = isUploadedAvatar
    ? MEDIA_AVATAR_SENTINEL
    : validatedAvatar.startsWith('http')
      ? clampStr(validatedAvatar, 600)
      : '';

  const safeCoverField = isUploadedCover
    ? MEDIA_COVER_SENTINEL
    : validatedCover.startsWith('http')
      ? clampStr(validatedCover, 600)
      : '';

  const layoutStyle: LayoutStyle = ALLOWED_LAYOUT_STYLES.includes(nextProfile.layoutStyle as LayoutStyle)
    ? (nextProfile.layoutStyle as LayoutStyle)
    : 'classic_list';

  try {
    const batch = writeBatch(db);
    const cleanDisplayName = clampStr(nextProfile.displayName || tenantDoc.displayName, 80);

    batch.update(doc(db, 'public_profiles', slug), {
      displayName: cleanDisplayName,
      tagline: clampStr(nextProfile.tagline, 140),
      bio: clampStr(nextProfile.bio, 500),
      avatarUrl: safeAvatarField,
      coverUrl: safeCoverField,
      themeId: clampStr(nextProfile.themeId || 'instagram-vibe', 60),
      accentColor: clampStr(nextProfile.customTheme?.accentColor || '#e1306c', 24),
      layoutStyle,
      businessActivity: clampStr(nextProfile.businessActivity || 'agency', 40),
      templateId: clampStr(nextProfile.templateId || nextProfile.businessActivity || '', 64),
      contactPhone: clampStr(nextProfile.contactInfo.phone, 40),
      contactEmail: clampStr(nextProfile.contactInfo.email, 160),
      contactWhatsapp: clampStr(nextProfile.contactInfo.whatsapp, 40),
      contactAddress: clampStr(nextProfile.contactInfo.address, 160),
      contactCompany: clampStr(nextProfile.contactInfo.company, 100),
      contactJobTitle: clampStr(nextProfile.contactInfo.jobTitle, 100),
      contactWebsite: clampStr(nextProfile.contactInfo.website, 300),
      enableVCard: Boolean(nextProfile.enableVCard),
      enableWebShare: Boolean(nextProfile.enableWebShare),
      showServices: Boolean(nextProfile.showServices),
      enableBooking: Boolean(nextProfile.enableBooking),
      fontFamily: clampStr(nextProfile.fontFamily || 'cairo', 24),
      nfcMode: clampStr(nextProfile.nfcMode || 'bio_page', 24),
      nfcCardStyle: clampStr(nextProfile.nfcCardStyle || 'obsidian_gold', 24),
      hideBranding: Boolean(nextProfile.hideBranding),
      enablePageSearch: Boolean(nextProfile.enablePageSearch),
      showDesktopQr: Boolean(nextProfile.showDesktopQr),
      faviconUrl:
        typeof nextProfile.faviconUrl === 'string' &&
        (nextProfile.faviconUrl === '' ||
          (nextProfile.faviconUrl.startsWith('http') && nextProfile.faviconUrl.length <= 600) ||
          (nextProfile.faviconUrl.startsWith('data:image/') && nextProfile.faviconUrl.length <= 16000))
          ? nextProfile.faviconUrl
          : '',
      enablePwaInstall: Boolean(nextProfile.enablePwaInstall),
      publicDefaultLang:
        nextProfile.publicDefaultLang === 'en' || nextProfile.publicDefaultLang === 'tr'
          ? nextProfile.publicDefaultLang
          : 'ar',
      publicAdditionalLangs: Array.isArray(nextProfile.publicAdditionalLangs)
        ? nextProfile.publicAdditionalLangs
            .filter((code): code is 'ar' | 'en' | 'tr' => code === 'ar' || code === 'en' || code === 'tr')
            .slice(0, 3)
        : [],
      showPublicLangSwitcher: Boolean(nextProfile.showPublicLangSwitcher),
      updatedAt: serverTimestamp(),
    });

    if (isUploadedAvatar || isUploadedCover) {
      batch.set(doc(db, 'public_profiles', slug, 'media', 'assets'), {
        avatarData: isUploadedAvatar ? validatedAvatar : '',
        coverData: isUploadedCover ? validatedCover : '',
        updatedAt: serverTimestamp(),
      });
    }

    if (cleanDisplayName !== tenantDoc.displayName) {
      batch.update(doc(db, 'tenants', tenantDoc.id), {
        displayName: cleanDisplayName,
        updatedAt: serverTimestamp(),
      });
    }

    const nextIds = new Set<string>();
    const existingSet = new Set(existingLinkIds);

    nextProfile.links.slice(0, 50).forEach((link, idx) => {
      const safeId = link.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || makeSafeDocId('lnk');
      nextIds.add(safeId);
      const ref = doc(db, 'public_profiles', slug, 'links', safeId);
      const safeUrl = clampStr(sanitizeHref(link.url) || 'https://linko.alaareklam.com', 500);
      const safeTitle = clampStr(link.title || 'رابط جديد', 100);

      if (existingSet.has(safeId)) {
        batch.update(ref, {
          title: safeTitle,
          url: safeUrl,
          platformKey: clampStr(link.platformKey || 'custom', 32),
          iconName: clampStr(link.iconName || 'Link', 40),
          color: clampStr(link.color || '#e1306c', 24),
          badge: clampStr(link.badge, 40),
          order: idx,
          isActive: Boolean(link.isActive),
          isPinned: Boolean(link.isPinned),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          title: safeTitle,
          url: safeUrl,
          platformKey: clampStr(link.platformKey || 'custom', 32),
          iconName: clampStr(link.iconName || 'Link', 40),
          color: clampStr(link.color || '#e1306c', 24),
          badge: clampStr(link.badge, 40),
          order: idx,
          isActive: Boolean(link.isActive),
          isPinned: Boolean(link.isPinned),
          clicks: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    existingLinkIds.forEach((oldId) => {
      if (!nextIds.has(oldId)) {
        batch.delete(doc(db, 'public_profiles', slug, 'links', oldId));
      }
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

// ============================================================================
// IN-PLATFORM RENEWAL & UPGRADE REQUESTS (ZERO WHATSAPP)
// ============================================================================
export async function createRenewalRequest(
  tenant: TenantDoc,
  input: {
    requestedPlan: 'starter' | 'pro' | 'enterprise';
    paymentMethod: PaymentMethodId;
    note: string;
    billingCycle?: 'monthly' | 'yearly';
    amount?: number;
  }
): Promise<void> {
  const reqId = makeSafeDocId('req');
  const path = `renewal_requests/${reqId}`;
  try {
    await setDoc(doc(db, 'renewal_requests', reqId), {
      tenantId: tenant.id,
      ownerUid: tenant.ownerUid,
      ownerEmail: clampStr(tenant.ownerEmail, 160),
      slug: tenant.slug,
      requestedPlan: input.requestedPlan,
      paymentMethod: input.paymentMethod,
      note: clampStr(input.note, 500),
      requestStatus: 'pending',
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    // Notify Main Site asynchronously via POST /api/v1/saas/renew-subscription (HTTP 202 pending approval; never auto-activates)
    void notifyMainSiteRenewal({
      restaurantId: tenant.id,
      tenantId: tenant.id,
      plan: input.billingCycle === 'yearly' ? 'yearly' : 'monthly',
      paymentReference: reqId,
      amount:
        typeof input.amount === 'number' && Number.isFinite(input.amount) && input.amount >= 0
          ? input.amount
          : 0,
      email: clampStr(tenant.ownerEmail, 160),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyRenewalRequests(uid: string): Promise<RenewalRequestDoc[]> {
  const path = 'renewal_requests';
  try {
    const q = query(collection(db, 'renewal_requests'), where('ownerUid', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RenewalRequestDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTenantBillingProfile(
  tenantId: string
): Promise<TenantBillingProfileDoc | null> {
  const safeTenantId = (tenantId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeTenantId) return null;
  const path = `tenants/${safeTenantId}/private/billing_profile`;
  try {
    const snap = await getDoc(doc(db, 'tenants', safeTenantId, 'private', 'billing_profile'));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<TenantBillingProfileDoc>;
    return {
      isCorporate: Boolean(data.isCorporate),
      firstName: clampStr(data.firstName || '', 80),
      lastName: clampStr(data.lastName || '', 80),
      phone: clampStr(data.phone || '', 40),
      email: clampStr(data.email || '', 160),
      country: clampStr(data.country || 'TR', 80),
      city: clampStr(data.city || '', 80),
      district: clampStr(data.district || '', 80),
      addressLine: clampStr(data.addressLine || '', 300),
      companyName: clampStr(data.companyName || '', 140),
      taxOffice: clampStr(data.taxOffice || '', 120),
      taxNumber: clampStr(data.taxNumber || '', 60),
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    if (isPermissionDeniedError(error)) return null;
    throw error;
  }
}

export async function saveTenantBillingProfile(
  tenantId: string,
  profile: Omit<TenantBillingProfileDoc, 'updatedAt'>
): Promise<void> {
  const safeTenantId = (tenantId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!safeTenantId) throw new Error('INVALID_TENANT_ID');
  const path = `tenants/${safeTenantId}/private/billing_profile`;
  try {
    await setDoc(doc(db, 'tenants', safeTenantId, 'private', 'billing_profile'), {
      isCorporate: Boolean(profile.isCorporate),
      firstName: clampStr(profile.firstName, 80),
      lastName: clampStr(profile.lastName, 80),
      phone: clampStr(profile.phone, 40),
      email: clampStr(profile.email, 160),
      country: clampStr(profile.country, 80),
      city: clampStr(profile.city, 80),
      district: clampStr(profile.district, 80),
      addressLine: clampStr(profile.addressLine, 300),
      companyName: clampStr(profile.companyName, 140),
      taxOffice: clampStr(profile.taxOffice, 120),
      taxNumber: clampStr(profile.taxNumber, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createDomainBindingRequest(
  tenant: TenantDoc,
  rawDomain: string
): Promise<string> {
  const cleanDomain = normalizeDomainInput(rawDomain);
  if (!cleanDomain) throw new Error('INVALID_DOMAIN');
  const reqId = makeSafeDocId('dom');
  const path = `domain_requests/${reqId}`;
  try {
    await setDoc(doc(db, 'domain_requests', reqId), {
      tenantId: tenant.id,
      ownerUid: tenant.ownerUid,
      ownerEmail: clampStr(tenant.ownerEmail, 160),
      slug: tenant.slug,
      domain: cleanDomain,
      requestStatus: 'pending',
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reqId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMyDomainRequests(uid: string): Promise<DomainRequestDoc[]> {
  const path = 'domain_requests';
  try {
    const q = query(collection(db, 'domain_requests'), where('ownerUid', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DomainRequestDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    if (isPermissionDeniedError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllDomainRequestsAsMaster(): Promise<DomainRequestDoc[]> {
  const path = 'domain_requests';
  try {
    const snap = await getDocs(query(collection(db, 'domain_requests'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<DomainRequestDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function processDomainRequestAsMaster(
  actor: User,
  reqDoc: DomainRequestDoc,
  tenant: TenantDoc | undefined,
  decision: 'approved' | 'rejected',
  adminReply: string
): Promise<void> {
  const path = `domain_requests/${reqDoc.id}`;
  try {
    if (decision === 'approved' && tenant) {
      await setTenantCustomDomainAsMaster(actor, tenant, reqDoc.domain, 'active');
    }
    await updateDoc(doc(db, 'domain_requests', reqDoc.id), {
      requestStatus: decision,
      adminReply: clampStr(adminReply, 500),
      updatedAt: serverTimestamp(),
    });
    await appendAuditLog(actor, {
      action:
        decision === 'approved'
          ? `الموافقة على ربط الدومين (${reqDoc.domain}) لـ @${reqDoc.slug}`
          : `رفض طلب ربط الدومين (${reqDoc.domain}) لـ @${reqDoc.slug}`,
      targetTenantId: reqDoc.tenantId,
      targetSlug: reqDoc.slug,
      category: 'system',
      details: clampStr(`Domain: ${reqDoc.domain} | Status: ${decision} | Reply: ${adminReply}`, 500),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitAccountDeletionRequest(input: {
  tenantId: string;
  slug: string;
  reason: string;
}): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.email) {
    throw new Error('AUTH_REQUIRED');
  }
  const safeTenantId = (input.tenantId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const cleanSlug = sanitizeSlug(input.slug, '');
  if (!safeTenantId || !cleanSlug) {
    throw new Error('INVALID_TENANT');
  }
  const reqId = makeSafeDocId('del');
  const path = `deletion_requests/${reqId}`;
  try {
    await setDoc(doc(db, 'deletion_requests', reqId), {
      tenantId: safeTenantId,
      ownerUid: currentUser.uid,
      ownerEmail: clampStr(currentUser.email, 160),
      slug: cleanSlug,
      reason: clampStr(stripBidiMarks(input.reason || 'Unspecified'), 200) || 'Unspecified',
      requestStatus: 'pending',
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reqId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitPublicContentReport(input: {
  slug: string;
  reason: 'spam' | 'impersonation' | 'inappropriate';
  details: string;
}): Promise<string> {
  const cleanSlug = sanitizeSlug(input.slug, '');
  if (!cleanSlug) throw new Error('INVALID_SLUG');
  const safeReason: 'spam' | 'impersonation' | 'inappropriate' =
    input.reason === 'impersonation' || input.reason === 'inappropriate' ? input.reason : 'spam';
  const reportId = makeSafeDocId('rpt');
  const path = `content_reports/${reportId}`;
  try {
    await setDoc(doc(db, 'content_reports', reportId), {
      slug: cleanSlug,
      reason: safeReason,
      details: clampStr(stripBidiMarks(input.details || ''), 500),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================================
// MASTER ADMIN OPERATIONS (fotoalaa21@gmail.com ONLY)
// ============================================================================
export async function appendAuditLog(
  actor: User,
  entry: {
    action: string;
    targetTenantId: string;
    targetSlug: string;
    category: 'billing' | 'security' | 'moderation' | 'system';
    details: string;
  }
): Promise<void> {
  const logId = makeSafeDocId('log');
  try {
    await setDoc(doc(db, 'audit_logs', logId), {
      actorUid: actor.uid,
      actorEmail: clampStr(actor.email, 160),
      action: clampStr(entry.action, 120),
      targetTenantId: clampStr(entry.targetTenantId, 128),
      targetSlug: clampStr(entry.targetSlug, 60),
      category: entry.category,
      details: clampStr(entry.details, 500),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging should not crash the primary Master Admin mutation
  }
}

export async function fetchAllTenants(): Promise<TenantDoc[]> {
  const path = 'tenants';
  try {
    const snap = await getDocs(query(collection(db, 'tenants'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<TenantDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllRenewalRequests(): Promise<RenewalRequestDoc[]> {
  const path = 'renewal_requests';
  try {
    const snap = await getDocs(query(collection(db, 'renewal_requests'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<RenewalRequestDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAuditLogs(): Promise<AuditLogDoc[]> {
  const path = 'audit_logs';
  try {
    const snap = await getDocs(query(collection(db, 'audit_logs'), limit(100)));
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AuditLogDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setTenantCustomDomainAsMaster(
  actor: User,
  tenant: TenantDoc,
  rawDomain: string,
  status: CustomDomainStatus
): Promise<void> {
  const cleanDomain = rawDomain.trim() ? normalizeDomainInput(rawDomain) : '';
  if (rawDomain.trim() && !cleanDomain) {
    throw new Error('INVALID_DOMAIN');
  }
  const effectiveStatus: CustomDomainStatus = !cleanDomain || status === 'none' ? 'none' : status;
  const oldDomain = tenant.customDomain ? normalizeDomainInput(tenant.customDomain) : '';
  const path = cleanDomain ? `custom_domains/${cleanDomain}` : `tenants/${tenant.id}`;

  try {
    if (cleanDomain && effectiveStatus !== 'none') {
      const existingDomainSnap = await getDoc(doc(db, 'custom_domains', cleanDomain));
      if (existingDomainSnap.exists()) {
        const existingData = existingDomainSnap.data() as CustomDomainMappingDoc;
        if (existingData.tenantId && existingData.tenantId !== tenant.id) {
          throw new Error('DOMAIN_TAKEN');
        }
      }
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'tenants', tenant.id), {
      customDomain: cleanDomain,
      customDomainStatus: effectiveStatus,
      updatedAt: serverTimestamp(),
    });

    const profileRef = doc(db, 'public_profiles', tenant.slug);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      batch.update(profileRef, {
        customDomain: cleanDomain,
        customDomainStatus: effectiveStatus,
        updatedAt: serverTimestamp(),
      });
    }

    if (oldDomain && (oldDomain !== cleanDomain || effectiveStatus === 'none')) {
      batch.delete(doc(db, 'custom_domains', oldDomain));
    }

    if (cleanDomain && effectiveStatus !== 'none') {
      const mappingRef = doc(db, 'custom_domains', cleanDomain);
      const mappingSnap = await getDoc(mappingRef);
      if (mappingSnap.exists()) {
        batch.update(mappingRef, {
          slug: tenant.slug,
          tenantId: tenant.id,
          isActive: effectiveStatus === 'active',
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(mappingRef, {
          domain: cleanDomain,
          slug: tenant.slug,
          tenantId: tenant.id,
          isActive: effectiveStatus === 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();

    await appendAuditLog(actor, {
      action:
        cleanDomain && effectiveStatus !== 'none'
          ? `ربط/تحديث النطاق المخصص (${cleanDomain}) للمشترك (@${tenant.slug})`
          : `إزالة النطاق المخصص للمشترك (@${tenant.slug})`,
      targetTenantId: tenant.id,
      targetSlug: tenant.slug,
      category: 'system',
      details: `Domain: ${cleanDomain || 'none'} | Status: ${effectiveStatus}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateTenantAsMaster(
  actor: User,
  tenant: TenantDoc,
  patch: {
    displayName?: string;
    plan?: SaasPlanId;
    status?: TenantStatus;
    isVerified?: boolean;
    expiresAt?: Date;
    billingNotes?: string;
    featureOverrides?: Partial<TenantFeatureFlags>;
  }
): Promise<void> {
  const path = `tenants/${tenant.id}`;
  try {
    const batch = writeBatch(db);
    const tenantUpdate: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (patch.displayName !== undefined) tenantUpdate.displayName = clampStr(patch.displayName, 80);
    if (patch.plan !== undefined) tenantUpdate.plan = patch.plan;
    if (patch.status !== undefined) tenantUpdate.status = patch.status;
    if (patch.isVerified !== undefined) tenantUpdate.isVerified = patch.isVerified;
    if (patch.expiresAt !== undefined) tenantUpdate.expiresAt = Timestamp.fromDate(patch.expiresAt);
    if (patch.billingNotes !== undefined) tenantUpdate.billingNotes = clampStr(patch.billingNotes, 500);
    if (patch.featureOverrides !== undefined) {
      tenantUpdate.featureOverrides = sanitizeFeatureFlagOverrides(patch.featureOverrides);
    }

    batch.update(doc(db, 'tenants', tenant.id), tenantUpdate);

    // Sync displayName / isVerified onto public_profiles/{slug} if profile exists
    if (patch.displayName !== undefined || patch.isVerified !== undefined) {
      const profileRef = doc(db, 'public_profiles', tenant.slug);
      const profileSnap = await getDoc(profileRef);
      if (profileSnap.exists()) {
        const profilePatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.displayName !== undefined) profilePatch.displayName = clampStr(patch.displayName, 80);
        if (patch.isVerified !== undefined) profilePatch.isVerified = patch.isVerified;
        batch.update(profileRef, profilePatch);
      }
    }

    await batch.commit();

    await appendAuditLog(actor, {
      action: `تحديث اشتراك/حالة المستأجر (@${tenant.slug})`,
      targetTenantId: tenant.id,
      targetSlug: tenant.slug,
      category: 'billing',
      details: `Plan: ${patch.plan ?? tenant.plan} | Status: ${patch.status ?? tenant.status} | Verified: ${patch.isVerified ?? tenant.isVerified}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTenantAsMaster(
  actor: User,
  input: {
    displayName: string;
    slug: string;
    ownerEmail: string;
    ownerUid?: string;
    plan: SaasPlanId;
    status: TenantStatus;
    durationDays: number;
    isVerified: boolean;
    billingNotes?: string;
    profileOverrides?: {
      tagline?: string;
      bio?: string;
      avatarUrl?: string;
      coverUrl?: string;
      themeId?: string;
      accentColor?: string;
      layoutStyle?: LayoutStyle;
      businessActivity?: string;
      templateId?: string;
      contactPhone?: string;
      contactWhatsapp?: string;
      contactCompany?: string;
      contactJobTitle?: string;
      showServices?: boolean;
      fontFamily?: FontFamilyOption;
      nfcCardStyle?: NfcCardStyle;
    };
  }
): Promise<{ tenantId: string; slug: string; ownerEmail: string }> {
  const cleanSlug = sanitizeSlug(input.slug, '');
  if (!cleanSlug || cleanSlug.length < 3) throw new Error('INVALID_SLUG');

  const availability = await checkSlugAvailable(cleanSlug);
  if (!availability.available) throw new Error('SLUG_TAKEN');

  const tenantId = makeSafeDocId('ten');
  const cleanName = clampStr(input.displayName, 80);
  const rawEmail = clampStr(input.ownerEmail || '', 160).trim().toLowerCase();
  const safeClientEmail =
    rawEmail && rawEmail !== MASTER_ADMIN_EMAIL.toLowerCase()
      ? rawEmail
      : `${cleanSlug}@clients.linko.alaareklam.com`;
  const rawUid = (input.ownerUid || `client_${cleanSlug}`).replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeClientUid = clampStr(rawUid !== actor.uid ? rawUid : `client_${cleanSlug}_${tenantId.slice(-4)}`, 120);
  const ov = input.profileOverrides || {};
  const expiresAtTs = Timestamp.fromMillis(
    Date.now() + Math.max(1, input.durationDays) * 24 * 60 * 60 * 1000
  );

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'tenants', tenantId), {
      ownerUid: safeClientUid,
      ownerEmail: safeClientEmail,
      slug: cleanSlug,
      displayName: cleanName,
      plan: input.plan,
      status: input.status,
      isVerified: input.isVerified,
      trialStartedAt: serverTimestamp(),
      expiresAt: expiresAtTs,
      billingNotes: clampStr(input.billingNotes, 500),
      viewsCount: 0,
      clicksCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'public_profiles', cleanSlug), {
      tenantId,
      ownerUid: safeClientUid,
      slug: cleanSlug,
      displayName: cleanName,
      tagline: clampStr(ov.tagline || 'صفحة روابط ذكية مُدارة عبر Linko Pro', 140),
      bio: clampStr(ov.bio || '', 500),
      avatarUrl: clampStr(sanitizeMediaUrl(ov.avatarUrl || '', 'image'), 600),
      coverUrl: clampStr(sanitizeMediaUrl(ov.coverUrl || '', 'image'), 600),
      themeId: clampStr(ov.themeId || 'instagram-vibe', 60),
      accentColor: clampStr(ov.accentColor || '#e1306c', 24),
      layoutStyle: ALLOWED_LAYOUT_STYLES.includes((ov.layoutStyle || 'classic_list') as LayoutStyle)
        ? (ov.layoutStyle as LayoutStyle)
        : 'classic_list',
      businessActivity: clampStr(ov.businessActivity || 'agency', 40),
      templateId: clampStr(ov.templateId || ov.businessActivity || 'agency', 64),
      isVerified: input.isVerified,
      contactPhone: clampStr(ov.contactPhone || '', 40),
      contactEmail: safeClientEmail,
      contactWhatsapp: clampStr(ov.contactWhatsapp || '', 40),
      contactAddress: '',
      contactCompany: clampStr(ov.contactCompany || cleanName, 100),
      contactJobTitle: clampStr(ov.contactJobTitle || '', 100),
      contactWebsite: '',
      enableVCard: true,
      enableWebShare: true,
      showServices: Boolean(ov.showServices),
      enableBooking: false,
      fontFamily: clampStr(ov.fontFamily || 'cairo', 24),
      nfcMode: 'bio_page',
      nfcCardStyle: clampStr(ov.nfcCardStyle || 'obsidian_gold', 24),
      hideBranding: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    try {
      await setDoc(doc(db, 'public_profiles', cleanSlug, 'stats', 'summary'), {
        viewsCount: 0,
        clicksCount: 0,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking
    }

    await appendAuditLog(actor, {
      action: `إنشاء حساب عميل جديد (@${cleanSlug})`,
      targetTenantId: tenantId,
      targetSlug: cleanSlug,
      category: 'moderation',
      details: `Client: ${safeClientEmail} | Plan: ${input.plan} | Status: ${input.status} | Days: ${input.durationDays}`,
    });

    return { tenantId, slug: cleanSlug, ownerEmail: safeClientEmail };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tenants/${tenantId}`);
  }
}

export async function seedStarterContentForSlug(rawSlug: string): Promise<void> {
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanSlug || cleanSlug.length < 3) return;

  const starterAvatar = sanitizeMediaUrl('/assets/templates/specialty-coffee.webp', 'image');
  const starterCover = sanitizeMediaUrl('/assets/templates/specialty-coffee.webp', 'image');

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'public_profiles', cleanSlug), {
      avatarUrl: clampStr(starterAvatar, 600),
      coverUrl: clampStr(starterCover, 600),
      templateId: 'specialty_coffee',
      businessActivity: 'specialty_coffee',
      themeId: 'restaurant-style',
      layoutStyle: 'arch_hero',
      bio: 'حساب مشترك تجريبي جاهز يضم روابط ذكية، بطاقة تواصل vCard، ورمز QR وبطاقة NFC.',
      showServices: false,
      enableBooking: false,
      updatedAt: serverTimestamp(),
    });

    const starterLinks: Array<{
      id: string;
      title: string;
      url: string;
      platformKey: string;
      iconName: string;
      color: string;
      badge: string;
      order: number;
      isPinned: boolean;
    }> = [
      {
        id: makeSafeDocId('lnk'),
        title: 'تواصل واتساب مباشر (حساب عميل)',
        url: 'https://wa.me/905000000000',
        platformKey: 'whatsapp',
        iconName: 'MessageCircle',
        color: '#25D366',
        badge: 'رد فوري',
        order: 0,
        isPinned: true,
      },
      {
        id: makeSafeDocId('lnk'),
        title: 'حساب إنستغرام الرسمي',
        url: 'https://instagram.com',
        platformKey: 'instagram',
        iconName: 'Instagram',
        color: '#E4405F',
        badge: '',
        order: 1,
        isPinned: false,
      },
      {
        id: makeSafeDocId('lnk'),
        title: 'موقعنا على خرائط Google',
        url: 'https://maps.google.com',
        platformKey: 'map',
        iconName: 'MapPin',
        color: '#ea4335',
        badge: '',
        order: 2,
        isPinned: false,
      },
      {
        id: makeSafeDocId('lnk'),
        title: 'الموقع الإلكتروني الرسمي',
        url: 'https://linko.alaareklam.com',
        platformKey: 'custom',
        iconName: 'Globe',
        color: '#ec4899',
        badge: '',
        order: 3,
        isPinned: false,
      },
    ];

    starterLinks.forEach((lnk) => {
      batch.set(doc(db, 'public_profiles', cleanSlug, 'links', lnk.id), {
        title: clampStr(lnk.title, 100),
        url: clampStr(sanitizeHref(lnk.url, true) || 'https://linko.alaareklam.com', 500),
        platformKey: lnk.platformKey,
        iconName: lnk.iconName,
        color: lnk.color,
        badge: lnk.badge,
        order: lnk.order,
        isActive: true,
        isPinned: lnk.isPinned,
        clicks: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch {
    // Non-blocking enrichment
  }
}

export async function createPreseededDemoTenantAsMaster(
  actor: User
): Promise<{ tenant: TenantDoc; slug: string }> {
  const randomSuffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5) || 'demo1';
  const cleanSlug = `client_${randomSuffix}`;
  const displayName = 'حساب عميل تجريبي | Demo Client';

  await createTenantAsMaster(actor, {
    displayName,
    slug: cleanSlug,
    ownerEmail: `${cleanSlug}@clients.linko.alaareklam.com`,
    ownerUid: `client_${cleanSlug}`,
    plan: 'pro',
    status: 'trial',
    durationDays: 14,
    isVerified: true,
    billingNotes: 'Isolated client sample created by Master Admin',
  });

  await seedStarterContentForSlug(cleanSlug);

  const q = query(collection(db, 'tenants'), where('slug', '==', cleanSlug), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) {
    throw new Error('DEMO_TENANT_NOT_FOUND_AFTER_CREATE');
  }
  const d = snap.docs[0];
  return {
    tenant: { id: d.id, ...(d.data() as Omit<TenantDoc, 'id'>) },
    slug: cleanSlug,
  };
}

export async function createMultipleSampleClientsAsMaster(
  actor: User
): Promise<Array<{ tenant: TenantDoc; slug: string; nicheLabelAr: string; nicheLabelEn: string }>> {
  const presets: Array<{
    baseSlug: string;
    displayName: string;
    emailPrefix: string;
    emailDomain: string;
    plan: SaasPlanId;
    status: TenantStatus;
    durationDays: number;
    isVerified: boolean;
    nicheLabelAr: string;
    nicheLabelEn: string;
    tagline: string;
    bio: string;
    avatarUrl: string;
    coverUrl: string;
    themeId: string;
    accentColor: string;
    layoutStyle: LayoutStyle;
    businessActivity: string;
    fontFamily: FontFamilyOption;
    nfcCardStyle: NfcCardStyle;
    phone: string;
    jobTitle: string;
    links: Array<{ title: string; url: string; platformKey: string; iconName: string; color: string; badge?: string }>;
  }> = [
    {
      baseSlug: 'almizan_law',
      displayName: 'مكتب الميزان للمحاماة | Al-Mizan Law',
      emailPrefix: 'counsel',
      emailDomain: 'almizan-law.example',
      plan: 'pro',
      status: 'active',
      durationDays: 180,
      isVerified: true,
      nicheLabelAr: 'محاماة واستشارات',
      nicheLabelEn: 'Law & Legal Counsel',
      tagline: 'محاماة شركات، عقود تجارية، وتمثيل قانوني معتمد',
      bio: 'خبرة تتجاوز 14 عاماً في القضايا التجارية وتأسيس الشركات والاستشارات العقارية بسرية تامة.',
      avatarUrl: '/assets/templates/law-office.webp',
      coverUrl: '/assets/templates/law-office.webp',
      themeId: 'elegant-business',
      accentColor: '#b45309',
      layoutStyle: 'serif_editorial',
      businessActivity: 'law_consulting',
      fontFamily: 'cairo',
      nfcCardStyle: 'obsidian_gold',
      phone: '+905551112233',
      jobTitle: 'محامٍ ومستشار قانوني',
      links: [
        { title: 'حجز استشارة قانونية عبر واتساب', url: 'https://wa.me/905551112233', platformKey: 'whatsapp', iconName: 'MessageCircle', color: '#25D366', badge: 'استشارة' },
        { title: 'جدولة جلسة مكتبية أو أونلاين', url: 'https://calendly.com', platformKey: 'calendly', iconName: 'Calendar', color: '#b45309', badge: 'مواعيد' },
        { title: 'الملف المهني على LinkedIn', url: 'https://linkedin.com', platformKey: 'linkedin', iconName: 'Linkedin', color: '#0A66C2' },
        { title: 'موقع المكتب على خرائط Google', url: 'https://maps.google.com/?q=Levent+Istanbul', platformKey: 'map', iconName: 'MapPin', color: '#ea4335' },
      ],
    },
    {
      baseSlug: 'smileline_dental',
      displayName: 'عيادة سمايل لاين | SmileLine Dental',
      emailPrefix: 'booking',
      emailDomain: 'smileline-dental.example',
      plan: 'enterprise',
      status: 'active',
      durationDays: 365,
      isVerified: true,
      nicheLabelAr: 'عيادة أسنان',
      nicheLabelEn: 'Cosmetic Dental',
      tagline: 'ابتسامة هوليوود • زراعة وتقويم شفاف 3D',
      bio: 'فريق طبي متخصص بتقنيات التصميم الرقمي للابتسامة لضمان أدق النتائج التجميلية دون ألم.',
      avatarUrl: '/assets/templates/dental-clinic.webp',
      coverUrl: '/assets/templates/dental-clinic.webp',
      themeId: 'medical-clinic',
      accentColor: '#0f766e',
      layoutStyle: 'minimal_clean',
      businessActivity: 'dental_cosmetic',
      fontFamily: 'tajawal',
      nfcCardStyle: 'pearl_minimal',
      phone: '+905552223344',
      jobTitle: 'إدارة الحجوزات الطبية',
      links: [
        { title: 'حجز موعد فوري عبر واتساب العيادة', url: 'https://wa.me/905552223344', platformKey: 'whatsapp', iconName: 'MessageCircle', color: '#25D366', badge: '24/7' },
        { title: 'نتائج الابتسامة على إنستغرام', url: 'https://instagram.com', platformKey: 'instagram', iconName: 'Instagram', color: '#E4405F' },
        { title: 'موقع العيادة في شيشلي على الخريطة', url: 'https://maps.google.com/?q=Sisli+Istanbul', platformKey: 'map', iconName: 'MapPin', color: '#ea4335' },
        { title: 'الاتصال الهاتفي بقسم الاستقبال', url: 'tel:+905552223344', platformKey: 'phone', iconName: 'Phone', color: '#0f766e' },
      ],
    },
    {
      baseSlug: 'sumra_coffee',
      displayName: 'محمصة ومقهى سُمرة | Sumra Roasters',
      emailPrefix: 'orders',
      emailDomain: 'sumra-coffee.example',
      plan: 'starter',
      status: 'active',
      durationDays: 90,
      isVerified: true,
      nicheLabelAr: 'مقهى مختص',
      nicheLabelEn: 'Specialty Coffee',
      tagline: 'قهوة مختصة محمّصة يومياً • تقطير يدوي ومخبوزات',
      bio: 'نختار أجود محاصيل البن ونحمّصها أسبوعياً لنقدم لك كوباً متوازناً طازجاً كل صباح.',
      avatarUrl: '/assets/templates/specialty-coffee.webp',
      coverUrl: '/assets/templates/specialty-coffee.webp',
      themeId: 'restaurant-style',
      accentColor: '#92400e',
      layoutStyle: 'arch_hero',
      businessActivity: 'specialty_coffee',
      fontFamily: 'cairo',
      nfcCardStyle: 'brushed_titanium',
      phone: '+905554445566',
      jobTitle: 'الطلبات والتوصيل السريع',
      links: [
        { title: 'المنيو الرقمي للمشروبات والمخبوزات', url: 'https://linko.alaareklam.com', platformKey: 'custom', iconName: 'Globe', color: '#92400e', badge: 'QR Menu' },
        { title: 'اطلب توصيل سريع عبر واتساب', url: 'https://wa.me/905554445566', platformKey: 'whatsapp', iconName: 'MessageCircle', color: '#25D366' },
        { title: 'أجواء المقهى على إنستغرام', url: 'https://instagram.com', platformKey: 'instagram', iconName: 'Instagram', color: '#E4405F' },
        { title: 'موقع الفرع الرئيسي على الخريطة', url: 'https://maps.google.com/?q=Moda+Kadikoy+Istanbul', platformKey: 'map', iconName: 'MapPin', color: '#ea4335' },
      ],
    },
    {
      baseSlug: 'royal_motors',
      displayName: 'رويال موتورز VIP | Royal Motors',
      emailPrefix: 'vip',
      emailDomain: 'royal-motors.example',
      plan: 'pro',
      status: 'trial',
      durationDays: 14,
      isVerified: true,
      nicheLabelAr: 'معرض سيارات VIP',
      nicheLabelEn: 'Luxury Cars VIP',
      tagline: 'بيع وتأجير السيارات الفارهة مع توصيل للمطار',
      bio: 'أسطول متجدد من أحدث السيارات الفارهة والرياضية مع تسليم فوري داخل إسطنبول والمطارات.',
      avatarUrl: '/assets/templates/luxury-cars.webp',
      coverUrl: '/assets/templates/luxury-cars.webp',
      themeId: 'black-premium',
      accentColor: '#f59e0b',
      layoutStyle: 'full_cover_hero',
      businessActivity: 'car_showroom',
      fontFamily: 'cairo',
      nfcCardStyle: 'obsidian_gold',
      phone: '+905553334455',
      jobTitle: 'مبيعات وتأجير VIP',
      links: [
        { title: 'حجز فوري للسيارات عبر واتساب', url: 'https://wa.me/905553334455', platformKey: 'whatsapp', iconName: 'MessageCircle', color: '#25D366', badge: 'حجز فوري' },
        { title: 'أحدث السيارات الواصلة على إنستغرام', url: 'https://instagram.com', platformKey: 'instagram', iconName: 'Instagram', color: '#E4405F' },
        { title: 'جولات فيديو للأسطول على TikTok', url: 'https://tiktok.com', platformKey: 'tiktok', iconName: 'Video', color: '#111827' },
        { title: 'اتصال مباشر بصالة العرض', url: 'tel:+905553334455', platformKey: 'phone', iconName: 'Phone', color: '#f59e0b' },
      ],
    },
    {
      baseSlug: 'athar_oud',
      displayName: 'دار أثر للعطور والعود | Athar Oud',
      emailPrefix: 'shop',
      emailDomain: 'athar-oud.example',
      plan: 'pro',
      status: 'active',
      durationDays: 30,
      isVerified: true,
      nicheLabelAr: 'عطور وعود فاخر',
      nicheLabelEn: 'Luxury Oud Boutique',
      tagline: 'عطور نيش، دهن عود معتّق، وتغليف هدايا ملكي',
      bio: 'تركيبات عطرية فرنسية وشرقية ثابتة تدوم طويلاً مع شحن سريع وتغليف هدايا فاخر.',
      avatarUrl: '/assets/templates/perfume-oud.webp',
      coverUrl: '/assets/templates/perfume-oud.webp',
      themeId: 'luxury-gold',
      accentColor: '#d97706',
      layoutStyle: 'glass_cards',
      businessActivity: 'perfume_boutique',
      fontFamily: 'cairo',
      nfcCardStyle: 'royal_gradient',
      phone: '+905556667788',
      jobTitle: 'بوتيك العطور والهدايا',
      links: [
        { title: 'تصفح مجموعة العطور في المتجر', url: 'https://linko.alaareklam.com', platformKey: 'store', iconName: 'ShoppingBag', color: '#d97706', badge: 'الأكثر مبيعاً' },
        { title: 'طلب فوري وتغليف هدايا عبر واتساب', url: 'https://wa.me/905556667788', platformKey: 'whatsapp', iconName: 'MessageCircle', color: '#25D366' },
        { title: 'تغطيات دهن العود على سناب شات', url: 'https://snapchat.com', platformKey: 'snapchat', iconName: 'Ghost', color: '#ca8a04' },
        { title: 'موقع بوتيك نيشانتاشي على الخريطة', url: 'https://maps.google.com/?q=Nisantasi+Istanbul', platformKey: 'map', iconName: 'MapPin', color: '#ea4335' },
      ],
    },
  ];

  const created: Array<{ tenant: TenantDoc; slug: string; nicheLabelAr: string; nicheLabelEn: string }> = [];
  const runSuffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 3) || '99';

  for (const preset of presets) {
    let targetSlug = preset.baseSlug;
    const check = await checkSlugAvailable(targetSlug);
    if (!check.available) {
      targetSlug = `${preset.baseSlug}_${runSuffix}`;
    }
    const clientEmail = `${preset.emailPrefix}+${targetSlug}@${preset.emailDomain}`;
    const res = await createTenantAsMaster(actor, {
      displayName: preset.displayName,
      slug: targetSlug,
      ownerEmail: clientEmail,
      ownerUid: `client_${targetSlug}`,
      plan: preset.plan,
      status: preset.status,
      durationDays: preset.durationDays,
      isVerified: preset.isVerified,
      billingNotes: `Sample client account (${preset.nicheLabelEn}) — isolated from Master Admin`,
      profileOverrides: {
        tagline: preset.tagline,
        bio: preset.bio,
        avatarUrl: preset.avatarUrl,
        coverUrl: preset.coverUrl,
        themeId: preset.themeId,
        accentColor: preset.accentColor,
        layoutStyle: preset.layoutStyle,
        businessActivity: preset.businessActivity,
        templateId: preset.businessActivity,
        contactPhone: preset.phone,
        contactWhatsapp: preset.phone,
        contactCompany: preset.displayName,
        contactJobTitle: preset.jobTitle,
        showServices: false,
        fontFamily: preset.fontFamily,
        nfcCardStyle: preset.nfcCardStyle,
      },
    });

    try {
      const batch = writeBatch(db);
      preset.links.forEach((lnk, idx) => {
        const lid = makeSafeDocId('lnk');
        batch.set(doc(db, 'public_profiles', res.slug, 'links', lid), {
          title: clampStr(lnk.title, 100),
          url: clampStr(sanitizeHref(lnk.url, true) || 'https://linko.alaareklam.com', 500),
          platformKey: clampStr(lnk.platformKey, 32),
          iconName: clampStr(lnk.iconName, 40),
          color: clampStr(lnk.color, 24),
          badge: clampStr(lnk.badge || '', 40),
          order: idx,
          isActive: true,
          isPinned: idx === 0,
          clicks: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch {
      // Non-blocking starter enrichment
    }

    const fetched = await fetchTenantById(res.tenantId);
    if (fetched) {
      created.push({
        tenant: fetched,
        slug: res.slug,
        nicheLabelAr: preset.nicheLabelAr,
        nicheLabelEn: preset.nicheLabelEn,
      });
    }
  }

  return created;
}

export async function detachMasterOwnedClientsAsMaster(
  actor: User,
  allTenants: TenantDoc[]
): Promise<number> {
  const masterLower = MASTER_ADMIN_EMAIL.toLowerCase();
  const affected = allTenants.filter(
    (t) => t.ownerUid === actor.uid || (t.ownerEmail || '').trim().toLowerCase() === masterLower
  );
  if (affected.length === 0) return 0;

  for (const t of affected) {
    const newUid = clampStr(`client_${t.slug}_${t.id.slice(-4)}`.replace(/[^a-zA-Z0-9_-]/g, '_'), 120);
    const newEmail = clampStr(`${t.slug}@clients.linko.alaareklam.com`, 160);
    const batch = writeBatch(db);
    batch.update(doc(db, 'tenants', t.id), {
      ownerUid: newUid,
      ownerEmail: newEmail,
      updatedAt: serverTimestamp(),
    });
    const profileSnap = await getDoc(doc(db, 'public_profiles', t.slug));
    if (profileSnap.exists()) {
      batch.update(doc(db, 'public_profiles', t.slug), {
        ownerUid: newUid,
        contactEmail: newEmail,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  }

  await appendAuditLog(actor, {
    action: `فصل ${affected.length} حساب عميل عن حساب الماستر`,
    targetTenantId: affected[0]?.id || 'batch',
    targetSlug: affected.map((x) => x.slug).join(',').slice(0, 56),
    category: 'security',
    details: `Detached ${affected.length} client records from Master Admin email/uid`,
  });

  return affected.length;
}

export async function deleteTenantAsMaster(actor: User, tenant: TenantDoc): Promise<void> {
  const path = `tenants/${tenant.id}`;
  try {
    // Delete subcollection links, services, and inquiries first (bounded)
    const [linksSnap, servicesSnap, inquiriesSnap] = await Promise.all([
      getDocs(query(collection(db, 'public_profiles', tenant.slug, 'links'), limit(50))),
      getDocs(query(collection(db, 'public_profiles', tenant.slug, 'services'), limit(30))),
      getDocs(query(collection(db, 'public_profiles', tenant.slug, 'inquiries'), limit(100))),
    ]);
    for (const d of linksSnap.docs) {
      await deleteDoc(d.ref);
    }
    for (const d of servicesSnap.docs) {
      await deleteDoc(d.ref);
    }
    for (const d of inquiriesSnap.docs) {
      await deleteDoc(d.ref);
    }
    const batch = writeBatch(db);
    if (tenant.customDomain) {
      const cleanOld = normalizeDomainInput(tenant.customDomain);
      if (cleanOld) {
        batch.delete(doc(db, 'custom_domains', cleanOld));
      }
    }
    batch.delete(doc(db, 'public_profiles', tenant.slug, 'stats', 'summary'));
    batch.delete(doc(db, 'public_profiles', tenant.slug, 'media', 'assets'));
    batch.delete(doc(db, 'tenants', tenant.id));
    batch.delete(doc(db, 'public_profiles', tenant.slug));
    await batch.commit();

    await appendAuditLog(actor, {
      action: `حذف مشترك نهائياً (@${tenant.slug})`,
      targetTenantId: tenant.id,
      targetSlug: tenant.slug,
      category: 'moderation',
      details: `Deleted tenant ${tenant.displayName} (${tenant.ownerEmail})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function processRenewalRequestAsMaster(
  actor: User,
  reqDoc: RenewalRequestDoc,
  decision: 'approved' | 'rejected',
  adminReply: string,
  durationDays = 30
): Promise<void> {
  const path = `renewal_requests/${reqDoc.id}`;
  try {
    await updateDoc(doc(db, 'renewal_requests', reqDoc.id), {
      requestStatus: decision,
      adminReply: clampStr(adminReply, 500),
      updatedAt: serverTimestamp(),
    });

    if (decision === 'approved') {
      const expiresDate = new Date(Date.now() + Math.max(1, durationDays) * 24 * 60 * 60 * 1000);
      await updateDoc(doc(db, 'tenants', reqDoc.tenantId), {
        plan: reqDoc.requestedPlan,
        status: 'active',
        expiresAt: Timestamp.fromDate(expiresDate),
        updatedAt: serverTimestamp(),
      });
    }

    await appendAuditLog(actor, {
      action:
        decision === 'approved'
          ? `اعتماد طلب ترقية/تجديد (@${reqDoc.slug})`
          : `رفض طلب ترقية/تجديد (@${reqDoc.slug})`,
      targetTenantId: reqDoc.tenantId,
      targetSlug: reqDoc.slug,
      category: 'billing',
      details: `Requested: ${reqDoc.requestedPlan} | Decision: ${decision} | Days: ${durationDays}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// MAPPER: FIRESTORE DOCS -> UI TenantProfile
// ============================================================================
export function mapFirestoreToTenantProfile(
  profile: PublicProfileDoc,
  links: BioLinkDoc[],
  tenant?: TenantDoc | null,
  stats?: ProfileStatsDoc | null,
  services?: BioServiceDoc[]
): TenantProfile {
  const mappedPlan: 'free' | 'pro' | 'business' =
    tenant?.plan === 'enterprise'
      ? 'business'
      : tenant?.plan === 'pro'
      ? 'pro'
      : 'free';

  const mappedLinks: LinkItem[] = links.map((l) => ({
    id: l.id,
    title: l.title,
    url: l.url,
    platformKey: (l.platformKey || 'custom') as PlatformKey,
    iconName: l.iconName || 'Link',
    color: l.color || '#e1306c',
    badge: l.badge || undefined,
    isActive: l.isActive,
    isPinned: l.isPinned,
    clicks: l.clicks || 0,
  }));

  const mappedServices: ServiceItem[] = (services || []).map(mapBioServiceToServiceItem);
  const sumLinkClicks = mappedLinks.reduce((acc, l) => acc + (l.clicks || 0), 0);

  return {
    ...INITIAL_TENANT_PROFILE,
    id: profile.tenantId,
    ownerEmail: tenant?.ownerEmail || profile.contactEmail || '',
    slug: profile.slug,
    displayName: profile.displayName,
    tagline: profile.tagline,
    bio: profile.bio,
    avatarUrl: profile.avatarUrl || INITIAL_TENANT_PROFILE.avatarUrl,
    coverUrl: profile.coverUrl || INITIAL_TENANT_PROFILE.coverUrl,
    themeId: profile.themeId || 'instagram-vibe',
    layoutStyle: ALLOWED_LAYOUT_STYLES.includes(profile.layoutStyle as LayoutStyle)
      ? (profile.layoutStyle as LayoutStyle)
      : 'classic_list',
    templateId: profile.templateId || profile.businessActivity || '',
    businessActivity: (profile.businessActivity as TenantProfile['businessActivity']) || 'agency',
    isVerified: Boolean(tenant ? tenant.isVerified : profile.isVerified),
    plan: mappedPlan,
    customTheme: profile.accentColor ? { accentColor: profile.accentColor } : undefined,
    contactInfo: {
      phone: profile.contactPhone || '',
      email: profile.contactEmail || '',
      whatsapp: profile.contactWhatsapp || '',
      address: profile.contactAddress || '',
      company: profile.contactCompany || '',
      jobTitle: profile.contactJobTitle || '',
      website: profile.contactWebsite || '',
    },
    links: mappedLinks,
    services: mappedServices,
    bookings: [],
    bookingRequests: [],
    showServices: Boolean(profile.showServices),
    enableBooking: Boolean(profile.enableBooking),
    enableVCard: profile.enableVCard,
    enableWebShare: profile.enableWebShare,
    enableCalendar: false,
    fontFamily: (profile.fontFamily as FontFamilyOption) || 'cairo',
    nfcMode: (profile.nfcMode as NfcTapMode) || 'bio_page',
    nfcCardStyle: (profile.nfcCardStyle as NfcCardStyle) || 'obsidian_gold',
    hideBranding: Boolean(profile.hideBranding),
    enablePageSearch: profile.enablePageSearch,
    showDesktopQr: profile.showDesktopQr,
    faviconUrl: profile.faviconUrl,
    enablePwaInstall: profile.enablePwaInstall,
    publicDefaultLang: profile.publicDefaultLang,
    publicAdditionalLangs: profile.publicAdditionalLangs,
    showPublicLangSwitcher: profile.showPublicLangSwitcher,
    customDomain: tenant?.customDomain || profile.customDomain || '',
    customDomainStatus: tenant?.customDomainStatus || profile.customDomainStatus || 'none',
    totalViews: stats ? stats.viewsCount : tenant?.viewsCount || 0,
    totalClicks: stats ? Math.max(stats.clicksCount, sumLinkClicks) : Math.max(tenant?.clicksCount || 0, sumLinkClicks),
    inquiriesCount: stats?.inquiriesCount ?? 0,
    vcardCount: stats?.vcardCount ?? 0,
    nfcTapsCount: stats?.nfcTapsCount ?? 0,
    createdAt: tenant?.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
  };
}

// ============================================================================
// DYNAMIC NICHE TEMPLATES (platform_templates/{templateId})
// ============================================================================
function sanitizeTemplateId(raw: string): string {
  return (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
}

function normalizeTemplatePayload(
  input: IndustryActivityTemplate,
  orderFallback: number
): Omit<PlatformTemplateDoc, 'createdAt' | 'updatedAt'> {
  const safeId = sanitizeTemplateId(input.id);
  if (!safeId || safeId.length < 2) {
    throw new Error('INVALID_TEMPLATE_ID');
  }

  const allowedCategories: TemplateCategory[] = ['business', 'creative', 'lifestyle', 'events_faith', 'tech'];
  const category: TemplateCategory = allowedCategories.includes(input.category as TemplateCategory)
    ? (input.category as TemplateCategory)
    : 'business';

  const layoutStyle: LayoutStyle = ALLOWED_LAYOUT_STYLES.includes(input.layoutStyle)
    ? input.layoutStyle
    : 'classic_list';

  const safeLinks: LinkItem[] = (input.sampleLinks || []).slice(0, 10).map((lnk, idx) => {
    const safeUrl = sanitizeHref(lnk.url, true);
    return {
      id: (lnk.id || `lnk_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || `lnk_${idx + 1}`,
      platformKey: (lnk.platformKey || 'custom') as PlatformKey,
      title: clampStr(lnk.title || 'رابط', 100),
      url: clampStr(safeUrl && safeUrl !== '#' ? safeUrl : 'https://linko.alaareklam.com', 500),
      iconName: clampStr(lnk.iconName || 'Link', 40),
      color: clampStr(lnk.color || '#db2777', 24),
      ...(lnk.badge ? { badge: clampStr(lnk.badge, 40) } : {}),
      isActive: lnk.isActive !== false,
      ...(lnk.isPinned ? { isPinned: true } : {}),
      clicks: Math.max(0, Math.round(Number(lnk.clicks) || 0)),
    };
  });

  const safeQuickActions = (input.quickActions || []).slice(0, 4).map((qa) => {
    const safeUrl = sanitizeHref(qa.url, true);
    return {
      labelAr: clampStr(qa.labelAr, 80),
      labelEn: clampStr(qa.labelEn, 80),
      icon: clampStr(qa.icon || 'whatsapp', 32),
      color: clampStr(qa.color || '#25D366', 24),
      url: clampStr(safeUrl && safeUrl !== '#' ? safeUrl : 'https://linko.alaareklam.com', 500),
    };
  });

  const safeAvatar = clampStr(sanitizeMediaUrl(input.sampleAvatar, 'image'), 600);
  const safeCover = clampStr(sanitizeMediaUrl(input.sampleCover, 'image'), 600);

  return {
    id: safeId,
    category,
    isPublished: input.isPublished !== false,
    order: Math.min(500, Math.max(0, Math.round(Number(input.order ?? orderFallback) || 0))),
    isFree: Boolean(input.isFree),
    titleAr: clampStr(input.titleAr || safeId, 100),
    titleEn: clampStr(input.titleEn || safeId, 100),
    badgeAr: clampStr(input.badgeAr || '', 60),
    badgeEn: clampStr(input.badgeEn || '', 60),
    descriptionAr: clampStr(input.descriptionAr || '', 400),
    descriptionEn: clampStr(input.descriptionEn || '', 400),
    icon: clampStr(input.icon || 'Sparkles', 40),
    accentColor: clampStr(input.accentColor || '#db2777', 24),
    themeId: clampStr(input.themeId || 'instagram-vibe', 60),
    layoutStyle,
    sampleName: clampStr(input.sampleName || input.titleAr, 80),
    sampleTagline: clampStr(input.sampleTagline || '', 140),
    sampleBio: clampStr(input.sampleBio || '', 500),
    sampleAvatar: safeAvatar,
    sampleCover: safeCover,
    specialBadge: clampStr(input.specialBadge || '', 80),
    quickActions: safeQuickActions,
    sampleLinks: safeLinks,
    ...(input.stats ? { stats: input.stats.slice(0, 4) } : {}),
    ...(input.featuredItems ? { featuredItems: input.featuredItems.slice(0, 4) } : {}),
    ...(input.meta ? { meta: input.meta } : {}),
  };
}

export function mergePlatformTemplates(
  firestoreDocs: PlatformTemplateDoc[],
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

  firestoreDocs.forEach((docItem, idx) => {
    const fallback = mergedMap.get(docItem.id);
    const merged: IndustryActivityTemplate = {
      ...(fallback || {}),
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
      layoutStyle: ALLOWED_LAYOUT_STYLES.includes(docItem.layoutStyle)
        ? docItem.layoutStyle
        : fallback?.layoutStyle || 'classic_list',
      sampleName: docItem.sampleName || fallback?.sampleName || docItem.titleAr,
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

export async function fetchPublishedPlatformTemplates(): Promise<IndustryActivityTemplate[]> {
  const cached = readClientCache<IndustryActivityTemplate[]>(CACHE_KEY_PLATFORM_TEMPLATES, 5 * 60_000);
  if (cached) return cached;
  try {
    const q = query(collection(db, 'platform_templates'), where('isPublished', '==', true), limit(60));
    const snap = await getDocs(q);
    const docs = snap.docs.map((d) => ({
      ...(d.data() as Omit<PlatformTemplateDoc, 'id'>),
      id: d.id,
    })) as PlatformTemplateDoc[];
    const merged = mergePlatformTemplates(docs, false);
    writeClientCache(CACHE_KEY_PLATFORM_TEMPLATES, merged);
    return merged;
  } catch {
    return mergePlatformTemplates([], false);
  }
}

export async function fetchAllPlatformTemplatesForMaster(): Promise<{
  templates: IndustryActivityTemplate[];
  persistedIds: Set<string>;
}> {
  const path = 'platform_templates';
  try {
    const snap = await getDocs(query(collection(db, 'platform_templates'), limit(100)));
    const persistedIds = new Set<string>(snap.docs.map((d) => d.id));
    const docs = snap.docs.map((d) => ({
      ...(d.data() as Omit<PlatformTemplateDoc, 'id'>),
      id: d.id,
    })) as PlatformTemplateDoc[];
    return {
      templates: mergePlatformTemplates(docs, true),
      persistedIds,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePlatformTemplateAsMaster(
  actor: User,
  template: IndustryActivityTemplate,
  isExistingInFirestore: boolean
): Promise<PlatformTemplateDoc> {
  const cleanPayload = normalizeTemplatePayload(template, template.order ?? 99);
  const path = `platform_templates/${cleanPayload.id}`;
  const docRef = doc(db, 'platform_templates', cleanPayload.id);

  try {
    if (isExistingInFirestore) {
      await updateDoc(docRef, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    clearClientCache(CACHE_KEY_PLATFORM_TEMPLATES);

    await appendAuditLog(actor, {
      action: isExistingInFirestore
        ? `تعديل قالب نمط (${cleanPayload.id})`
        : `إضافة قالب نمط جديد (${cleanPayload.id})`,
      targetTenantId: 'global',
      targetSlug: cleanPayload.id,
      category: 'system',
      details: `${cleanPayload.titleEn} | Layout: ${cleanPayload.layoutStyle} | Published: ${cleanPayload.isPublished}`,
    });

    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, isExistingInFirestore ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function togglePublishPlatformTemplateAsMaster(
  actor: User,
  template: IndustryActivityTemplate,
  nextPublished: boolean,
  isExistingInFirestore: boolean
): Promise<void> {
  const safeId = sanitizeTemplateId(template.id);
  const path = `platform_templates/${safeId}`;
  try {
    if (isExistingInFirestore) {
      await updateDoc(doc(db, 'platform_templates', safeId), {
        isPublished: nextPublished,
        updatedAt: serverTimestamp(),
      });
    } else {
      const cleanPayload = normalizeTemplatePayload(
        { ...template, isPublished: nextPublished },
        template.order ?? 99
      );
      await setDoc(doc(db, 'platform_templates', safeId), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    clearClientCache(CACHE_KEY_PLATFORM_TEMPLATES);

    await appendAuditLog(actor, {
      action: nextPublished ? `نشر قالب نمط (${safeId})` : `إخفاء قالب نمط (${safeId})`,
      targetTenantId: 'global',
      targetSlug: safeId,
      category: 'system',
      details: `Published: ${nextPublished}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderPlatformTemplatesAsMaster(
  actor: User,
  orderedTemplates: IndustryActivityTemplate[],
  persistedIds: Set<string>
): Promise<void> {
  const path = 'platform_templates';
  try {
    const chunkSize = 20;
    for (let i = 0; i < orderedTemplates.length; i += chunkSize) {
      const batch = writeBatch(db);
      const slice = orderedTemplates.slice(i, i + chunkSize);
      slice.forEach((tpl, offset) => {
        const orderVal = i + offset + 1;
        const safeId = sanitizeTemplateId(tpl.id);
        if (!safeId) return;
        const ref = doc(db, 'platform_templates', safeId);
        if (persistedIds.has(safeId)) {
          batch.update(ref, { order: orderVal, updatedAt: serverTimestamp() });
        } else {
          const cleanPayload = normalizeTemplatePayload({ ...tpl, order: orderVal }, orderVal);
          batch.set(ref, {
            ...cleanPayload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
      await batch.commit();
    }
    clearClientCache(CACHE_KEY_PLATFORM_TEMPLATES);

    await appendAuditLog(actor, {
      action: 'إعادة ترتيب قوالب الأنماط',
      targetTenantId: 'global',
      targetSlug: 'platform_templates',
      category: 'system',
      details: `Reordered ${orderedTemplates.length} niche templates`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlatformTemplateAsMaster(
  actor: User,
  templateId: string
): Promise<void> {
  const safeId = sanitizeTemplateId(templateId);
  if (!safeId) throw new Error('INVALID_TEMPLATE_ID');
  const path = `platform_templates/${safeId}`;
  try {
    await deleteDoc(doc(db, 'platform_templates', safeId));
    clearClientCache(CACHE_KEY_PLATFORM_TEMPLATES);
    await appendAuditLog(actor, {
      action: `حذف قالب نمط (${safeId})`,
      targetTenantId: 'global',
      targetSlug: safeId,
      category: 'system',
      details: `Deleted template ${safeId} from platform_templates`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultTemplatesAsMaster(
  actor: User,
  persistedIds: Set<string>
): Promise<number> {
  const missing = INDUSTRY_ACTIVITY_TEMPLATES.filter((t) => !persistedIds.has(t.id));
  if (missing.length === 0) return 0;

  const path = 'platform_templates';
  try {
    const chunkSize = 20;
    for (let i = 0; i < missing.length; i += chunkSize) {
      const batch = writeBatch(db);
      missing.slice(i, i + chunkSize).forEach((tpl, idx) => {
        const cleanPayload = normalizeTemplatePayload(tpl, tpl.order ?? i + idx + 1);
        batch.set(doc(db, 'platform_templates', cleanPayload.id), {
          ...cleanPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    await appendAuditLog(actor, {
      action: 'مزامنة القوالب الافتراضية في Firestore',
      targetTenantId: 'global',
      targetSlug: 'platform_templates',
      category: 'system',
      details: `Seeded ${missing.length} default templates`,
    });
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function applyDesignToTenantAsMaster(
  actor: User,
  tenant: TenantDoc,
  options: {
    templateId: string;
    themeId: string;
    accentColor: string;
    layoutStyle: LayoutStyle;
    fontFamily: FontFamilyOption;
    displayName?: string;
    tagline?: string;
    bio?: string;
    avatarUrl?: string;
    coverUrl?: string;
    appendLinks?: LinkItem[];
  }
): Promise<{ addedLinksCount: number }> {
  const cleanSlug = sanitizeSlug(tenant.slug, '');
  if (!cleanSlug) throw new Error('INVALID_SLUG');

  const safeLayout: LayoutStyle = ALLOWED_LAYOUT_STYLES.includes(options.layoutStyle)
    ? options.layoutStyle
    : 'classic_list';
  const safeTemplateId = sanitizeTemplateId(options.templateId) || 'custom';
  const profileRef = doc(db, 'public_profiles', cleanSlug);

  const profilePatch: Record<string, unknown> = {
    templateId: clampStr(safeTemplateId, 64),
    themeId: clampStr(options.themeId || 'instagram-vibe', 60),
    accentColor: clampStr(options.accentColor || '#db2777', 24),
    layoutStyle: safeLayout,
    fontFamily: clampStr(options.fontFamily || 'cairo', 24),
    updatedAt: serverTimestamp(),
  };

  const nextDisplayName = clampStr(options.displayName, 80);
  if (nextDisplayName) {
    profilePatch.displayName = nextDisplayName;
  }
  if (typeof options.tagline === 'string' && options.tagline.trim()) {
    profilePatch.tagline = clampStr(options.tagline, 140);
  }
  if (typeof options.bio === 'string' && options.bio.trim()) {
    profilePatch.bio = clampStr(options.bio, 500);
  }
  if (typeof options.avatarUrl === 'string' && options.avatarUrl.trim()) {
    const safeAv = sanitizeMediaUrl(options.avatarUrl, 'image');
    if (safeAv) profilePatch.avatarUrl = clampStr(safeAv, 600);
  }
  if (typeof options.coverUrl === 'string' && options.coverUrl.trim()) {
    const safeCov = sanitizeMediaUrl(options.coverUrl, 'image');
    if (safeCov) profilePatch.coverUrl = clampStr(safeCov, 600);
  }

  try {
    await updateDoc(profileRef, profilePatch);

    if (nextDisplayName && nextDisplayName !== tenant.displayName) {
      await updateDoc(doc(db, 'tenants', tenant.id), {
        displayName: nextDisplayName,
        updatedAt: serverTimestamp(),
      });
    }

    let addedLinksCount = 0;
    if (Array.isArray(options.appendLinks) && options.appendLinks.length > 0) {
      const existingLinksSnap = await getDocs(
        query(collection(db, 'public_profiles', cleanSlug, 'links'), limit(50))
      );
      const existingCount = existingLinksSnap.size;
      const room = Math.max(0, 50 - existingCount);
      const toAdd = options.appendLinks.slice(0, room);
      if (toAdd.length > 0) {
        const batch = writeBatch(db);
        toAdd.forEach((lnk, idx) => {
          const safeUrl = sanitizeHref(lnk.url, true);
          if (!safeUrl || safeUrl === '#') return;
          const linkId = makeSafeDocId('lnk');
          batch.set(doc(db, 'public_profiles', cleanSlug, 'links', linkId), {
            title: clampStr(lnk.title || 'رابط', 100),
            url: clampStr(safeUrl, 500),
            platformKey: clampStr(lnk.platformKey || 'custom', 32),
            iconName: clampStr(lnk.iconName || 'Link', 40),
            color: clampStr(lnk.color || options.accentColor || '#db2777', 24),
            badge: clampStr(lnk.badge || '', 40),
            order: existingCount + idx,
            isActive: lnk.isActive !== false,
            isPinned: Boolean(lnk.isPinned),
            clicks: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          addedLinksCount += 1;
        });
        if (addedLinksCount > 0) {
          await batch.commit();
        }
      }
    }

    await appendAuditLog(actor, {
      action: `تطبيق تصميم مستورد على حساب (@${cleanSlug})`,
      targetTenantId: tenant.id,
      targetSlug: cleanSlug,
      category: 'system',
      details: `Template: ${safeTemplateId} | Layout: ${safeLayout} | AddedLinks: ${addedLinksCount}`,
    });

    return { addedLinksCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `public_profiles/${cleanSlug}`);
  }
}

// ============================================================================
// NFC BATCH CARDS & TAP-TO-ACTIVATE (/c/:cardId)
// ============================================================================
export function sanitizeNfcCardId(rawCardId: string): string {
  return (rawCardId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 64);
}

function generateCardCodeSuffix(length = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return result;
}

export async function fetchNfcCardById(rawCardId: string): Promise<NfcCardDoc | null> {
  const cleanId = sanitizeNfcCardId(rawCardId);
  if (!cleanId) return null;
  const cacheKey = `${CACHE_KEY_CARD_PREFIX}${cleanId}`;
  const cached = readClientCache<NfcCardDoc>(cacheKey, 2 * 60_000);
  if (cached && cached.isActivated) return cached;
  try {
    const res = await fetch(`/api/public/cards/${encodeURIComponent(cleanId)}`);
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      cardId?: string;
      isActivated?: boolean;
      linkedSlug?: string;
    } | null;
    if (!data?.ok) return null;
    const card: NfcCardDoc = {
      cardId: data.cardId || cleanId,
      batchLabel: '',
      isActivated: Boolean(data.isActivated),
      linkedSlug: data.linkedSlug || '',
      ownerUid: '',
      tenantId: '',
      notes: '',
    };
    if (card.isActivated) {
      writeClientCache(cacheKey, card);
    }
    return card;
  } catch {
    return null;
  }
}

export async function fetchAllNfcCardsAsMaster(): Promise<NfcCardDoc[]> {
  const path = 'cards';
  try {
    const snap = await getDocs(query(collection(db, 'cards'), limit(200)));
    return snap.docs
      .map((d) => {
        const data = d.data() as Partial<NfcCardDoc>;
        return {
          cardId: data.cardId || d.id,
          batchLabel: data.batchLabel || '',
          isActivated: Boolean(data.isActivated),
          linkedSlug: data.linkedSlug || '',
          ownerUid: data.ownerUid || '',
          tenantId: data.tenantId || '',
          notes: data.notes || '',
          activatedAt: data.activatedAt,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      })
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNfcCardBatchAsMaster(
  actor: User,
  input: {
    count: number;
    prefix?: string;
    batchLabel?: string;
    notes?: string;
  }
): Promise<NfcCardDoc[]> {
  const count = Math.min(50, Math.max(1, Math.round(input.count || 1)));
  const cleanPrefix = (input.prefix || 'NFC')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 12) || 'NFC';
  const batchLabel = clampStr(input.batchLabel || `Batch ${new Date().toISOString().slice(0, 10)}`, 80);
  const notes = clampStr(input.notes || '', 200);

  const created: NfcCardDoc[] = [];
  const usedIds = new Set<string>();
  const batch = writeBatch(db);

  for (let i = 0; i < count; i++) {
    let candidateId = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = sanitizeNfcCardId(`${cleanPrefix}-${generateCardCodeSuffix(6)}`);
      if (candidate && !usedIds.has(candidate)) {
        candidateId = candidate;
        break;
      }
    }
    if (!candidateId) {
      candidateId = sanitizeNfcCardId(`${cleanPrefix}-${Date.now().toString(36).toUpperCase()}${i}`);
    }
    usedIds.add(candidateId);

    const payload: Record<string, unknown> = {
      cardId: candidateId,
      batchLabel,
      isActivated: false,
      linkedSlug: '',
      ownerUid: '',
      tenantId: '',
      notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'cards', candidateId), payload);
    created.push({
      cardId: candidateId,
      batchLabel,
      isActivated: false,
      linkedSlug: '',
      ownerUid: '',
      tenantId: '',
      notes,
    });
  }

  try {
    await batch.commit();
    await appendAuditLog(actor, {
      action: `توليد دفعة كروت NFC (${count} كرت)`,
      targetTenantId: 'global',
      targetSlug: batchLabel,
      category: 'system',
      details: `Prefix: ${cleanPrefix} | Batch: ${batchLabel} | Count: ${count}`,
    });
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'cards');
  }
}

export async function claimNfcCardForOwner(
  user: User,
  rawCardId: string,
  rawSlug: string,
  activationCode?: string
): Promise<void> {
  const cleanCardId = sanitizeNfcCardId(rawCardId);
  const cleanSlug = sanitizeSlug(rawSlug, '');
  if (!cleanCardId || !cleanSlug || cleanSlug.length < 3) {
    throw new Error('INVALID_CARD_OR_SLUG');
  }
  const idToken = await user.getIdToken();
  const res = await fetch('/api/cards/activate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      cardId: cleanCardId,
      slug: cleanSlug,
      ...(activationCode ? { activationCode: clampStr(activationCode, 64) } : {}),
    }),
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !data?.ok) {
    const errMsg = data?.error || `HTTP_${res.status}`;
    throw new Error(errMsg);
  }
  clearClientCache(`${CACHE_KEY_CARD_PREFIX}${cleanCardId}`);
}

export async function updateNfcCardAsMaster(
  actor: User,
  rawCardId: string,
  patch: {
    isActivated?: boolean;
    linkedSlug?: string;
    ownerUid?: string;
    tenantId?: string;
    batchLabel?: string;
    notes?: string;
  }
): Promise<void> {
  const cleanCardId = sanitizeNfcCardId(rawCardId);
  if (!cleanCardId) throw new Error('INVALID_CARD_ID');
  const path = `cards/${cleanCardId}`;
  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.isActivated !== undefined) {
    updatePayload.isActivated = Boolean(patch.isActivated);
    if (!patch.isActivated) {
      updatePayload.linkedSlug = '';
      updatePayload.ownerUid = '';
      updatePayload.tenantId = '';
    }
  }
  if (patch.linkedSlug !== undefined) updatePayload.linkedSlug = sanitizeSlug(patch.linkedSlug, '');
  if (patch.ownerUid !== undefined) updatePayload.ownerUid = clampStr(patch.ownerUid, 128);
  if (patch.tenantId !== undefined) updatePayload.tenantId = clampStr(patch.tenantId, 128);
  if (patch.batchLabel !== undefined) updatePayload.batchLabel = clampStr(patch.batchLabel, 80);
  if (patch.notes !== undefined) updatePayload.notes = clampStr(patch.notes, 200);

  try {
    await updateDoc(doc(db, 'cards', cleanCardId), updatePayload);
    await appendAuditLog(actor, {
      action: patch.isActivated === false ? `إعادة ضبط كرت NFC (${cleanCardId})` : `تحديث كرت NFC (${cleanCardId})`,
      targetTenantId: patch.tenantId || 'global',
      targetSlug: patch.linkedSlug || cleanCardId,
      category: 'system',
      details: `Activated: ${String(patch.isActivated ?? 'unchanged')} | LinkedSlug: ${patch.linkedSlug || ''}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNfcCardAsMaster(actor: User, rawCardId: string): Promise<void> {
  const cleanCardId = sanitizeNfcCardId(rawCardId);
  if (!cleanCardId) throw new Error('INVALID_CARD_ID');
  const path = `cards/${cleanCardId}`;
  try {
    await deleteDoc(doc(db, 'cards', cleanCardId));
    await appendAuditLog(actor, {
      action: `حذف كرت NFC (${cleanCardId})`,
      targetTenantId: 'global',
      targetSlug: cleanCardId,
      category: 'system',
      details: `Deleted NFC card ${cleanCardId}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// FINANCE & INVOICES (/invoices/{invoiceId})
// ============================================================================
export async function fetchAllInvoicesAsMaster(): Promise<InvoiceDoc[]> {
  const path = 'invoices';
  try {
    const snap = await getDocs(query(collection(db, 'invoices'), limit(200)));
    return snap.docs
      .map((d) => {
        const data = d.data() as Partial<InvoiceDoc>;
        return {
          invoiceId: data.invoiceId || d.id,
          tenantId: data.tenantId || '',
          ownerUid: data.ownerUid || '',
          ownerEmail: data.ownerEmail || '',
          slug: data.slug || '',
          displayName: data.displayName || '',
          invoiceType: (data.invoiceType as InvoiceType) || 'subscription',
          plan: (data.plan as InvoicePlanId) || 'pro',
          amount: Number(data.amount) || 0,
          currency: data.currency || 'USD',
          status: (data.status as InvoiceStatus) || 'pending',
          paymentMethod: (data.paymentMethod as InvoicePaymentMethod) || 'master_direct',
          referenceNote: data.referenceNote || '',
          paidAt: data.paidAt,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      })
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createInvoiceAsMaster(
  actor: User,
  input: {
    tenant: TenantDoc;
    invoiceType: InvoiceType;
    plan: InvoicePlanId;
    amount: number;
    currency: string;
    status: InvoiceStatus;
    paymentMethod: InvoicePaymentMethod;
    referenceNote: string;
  }
): Promise<string> {
  const invoiceId = makeSafeDocId('INV').slice(0, 64);
  const path = `invoices/${invoiceId}`;
  const cleanAmount = Math.min(1000000, Math.max(0, Number(input.amount) || 0));
  const cleanCurrency = clampStr(toLatinDigits(input.currency || 'USD').toUpperCase(), 10) || 'USD';

  const payload: Record<string, unknown> = {
    invoiceId,
    tenantId: input.tenant.id,
    ownerUid: clampStr(input.tenant.ownerUid, 128),
    ownerEmail: clampStr(input.tenant.ownerEmail, 160),
    slug: input.tenant.slug,
    displayName: clampStr(input.tenant.displayName || input.tenant.slug, 80),
    invoiceType: input.invoiceType,
    plan: input.plan,
    amount: cleanAmount,
    currency: cleanCurrency,
    status: input.status,
    paymentMethod: input.paymentMethod,
    referenceNote: clampStr(input.referenceNote, 400),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.status === 'paid') {
    payload.paidAt = serverTimestamp();
  }

  try {
    await setDoc(doc(db, 'invoices', invoiceId), payload);
    await appendAuditLog(actor, {
      action: `إصدار فاتورة (${invoiceId}) لـ @${input.tenant.slug}`,
      targetTenantId: input.tenant.id,
      targetSlug: input.tenant.slug,
      category: 'billing',
      details: `Type: ${input.invoiceType} | Plan: ${input.plan} | Amount: ${cleanAmount} ${cleanCurrency} | Status: ${input.status}`,
    });
    return invoiceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInvoiceAsMaster(
  actor: User,
  invoice: InvoiceDoc,
  patch: {
    status?: InvoiceStatus;
    amount?: number;
    currency?: string;
    paymentMethod?: InvoicePaymentMethod;
    referenceNote?: string;
  }
): Promise<void> {
  const safeId = (invoice.invoiceId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!safeId) throw new Error('INVALID_INVOICE_ID');
  const path = `invoices/${safeId}`;

  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.status !== undefined) {
    updatePayload.status = patch.status;
    if (patch.status === 'paid') {
      updatePayload.paidAt = serverTimestamp();
    }
  }
  if (patch.amount !== undefined) {
    updatePayload.amount = Math.min(1000000, Math.max(0, Number(patch.amount) || 0));
  }
  if (patch.currency !== undefined) {
    updatePayload.currency = clampStr(toLatinDigits(patch.currency || 'USD').toUpperCase(), 10) || 'USD';
  }
  if (patch.paymentMethod !== undefined) {
    updatePayload.paymentMethod = patch.paymentMethod;
  }
  if (patch.referenceNote !== undefined) {
    updatePayload.referenceNote = clampStr(patch.referenceNote, 400);
  }

  try {
    await updateDoc(doc(db, 'invoices', safeId), updatePayload);
    await appendAuditLog(actor, {
      action: `تحديث الفاتورة (${safeId})`,
      targetTenantId: invoice.tenantId,
      targetSlug: invoice.slug,
      category: 'billing',
      details: `Status: ${patch.status ?? invoice.status} | Amount: ${patch.amount ?? invoice.amount} ${patch.currency ?? invoice.currency}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInvoiceAsMaster(actor: User, invoice: InvoiceDoc): Promise<void> {
  const safeId = (invoice.invoiceId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (!safeId) throw new Error('INVALID_INVOICE_ID');
  const path = `invoices/${safeId}`;
  try {
    await deleteDoc(doc(db, 'invoices', safeId));
    await appendAuditLog(actor, {
      action: `حذف الفاتورة (${safeId})`,
      targetTenantId: invoice.tenantId,
      targetSlug: invoice.slug,
      category: 'billing',
      details: `Deleted invoice ${safeId} (${invoice.amount} ${invoice.currency})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// SAFE BACKUP RESTORE (SETTINGS & TEMPLATES)
// ============================================================================
export async function restorePlatformBackupAsMaster(
  actor: User,
  payload: {
    platformSettings?: Partial<PlatformSettingsDoc> | null;
    platformTemplates?: IndustryActivityTemplate[];
  },
  persistedTemplateIds: Set<string>
): Promise<{ restoredSettings: boolean; restoredTemplatesCount: number }> {
  let restoredSettings = false;
  let restoredTemplatesCount = 0;

  if (payload.platformSettings && typeof payload.platformSettings === 'object') {
    const incoming = payload.platformSettings;
    await savePlatformSettings(actor, {
      siteName: clampStr(incoming.siteName || DEFAULT_PLATFORM_SETTINGS.siteName, 80),
      trialDays: Math.min(60, Math.max(1, Math.round(Number(incoming.trialDays) || 7))),
      announcement: clampStr(incoming.announcement || '', 300),
      plans:
        Array.isArray(incoming.plans) && incoming.plans.length > 0
          ? incoming.plans.slice(0, 6)
          : DEFAULT_PLATFORM_SETTINGS.plans,
      enableServicesGlobal: incoming.enableServicesGlobal !== false,
      serviceLimits: {
        ...DEFAULT_SERVICE_LIMITS,
        ...(incoming.serviceLimits || {}),
      },
      planFeatureFlags: sanitizePlanFeatureFlags(incoming.planFeatureFlags),
      tryExchangeRate: sanitizeExchangeRate(incoming.tryExchangeRate),
      cloudinaryCloudName: sanitizeCloudinaryKey(incoming.cloudinaryCloudName, 80),
      cloudinaryUploadPreset: sanitizeCloudinaryKey(incoming.cloudinaryUploadPreset, 80),
      cloudinaryBaseFolder: sanitizeCloudinaryPath(incoming.cloudinaryBaseFolder),
    });
    restoredSettings = true;
  }

  if (Array.isArray(payload.platformTemplates) && payload.platformTemplates.length > 0) {
    const safeList = payload.platformTemplates.slice(0, 60);
    const chunkSize = 20;
    for (let i = 0; i < safeList.length; i += chunkSize) {
      const batch = writeBatch(db);
      let hasOps = false;
      safeList.slice(i, i + chunkSize).forEach((tpl, offset) => {
        try {
          const cleanPayload = normalizeTemplatePayload(tpl, tpl.order ?? i + offset + 1);
          const ref = doc(db, 'platform_templates', cleanPayload.id);
          if (persistedTemplateIds.has(cleanPayload.id)) {
            batch.update(ref, { ...cleanPayload, updatedAt: serverTimestamp() });
          } else {
            batch.set(ref, { ...cleanPayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
          }
          hasOps = true;
          restoredTemplatesCount += 1;
        } catch {
          // Skip invalid template entry
        }
      });
      if (hasOps) {
        await batch.commit();
      }
    }
  }

  await appendAuditLog(actor, {
    action: 'استعادة نسخة احتياطية لإعدادات وقوالب المنصة',
    targetTenantId: 'global',
    targetSlug: 'backup_restore',
    category: 'system',
    details: `RestoredSettings: ${restoredSettings} | RestoredTemplates: ${restoredTemplatesCount}`,
  });

  return { restoredSettings, restoredTemplatesCount };
}

