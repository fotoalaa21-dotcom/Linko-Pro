import { getIstanbulDateKey } from './uxStandards';

export type TrafficSourceKey =
  | 'direct'
  | 'instagram'
  | 'whatsapp'
  | 'tiktok'
  | 'facebook'
  | 'youtube'
  | 'snapchat'
  | 'twitter'
  | 'linkedin'
  | 'telegram'
  | 'google'
  | 'qr'
  | 'nfc'
  | 'other';

export const ALLOWED_TRAFFIC_SOURCES: readonly TrafficSourceKey[] = [
  'direct',
  'instagram',
  'whatsapp',
  'tiktok',
  'facebook',
  'youtube',
  'snapchat',
  'twitter',
  'linkedin',
  'telegram',
  'google',
  'qr',
  'nfc',
  'other',
] as const;

export const TRAFFIC_SOURCE_META: Record<
  TrafficSourceKey,
  { labelAr: string; labelEn: string; color: string }
> = {
  direct: { labelAr: 'دخول مباشر (الرابط)', labelEn: 'Direct Link', color: '#0f172a' },
  instagram: { labelAr: 'إنستغرام', labelEn: 'Instagram', color: '#E1306C' },
  whatsapp: { labelAr: 'واتساب', labelEn: 'WhatsApp', color: '#25D366' },
  tiktok: { labelAr: 'تيك توك', labelEn: 'TikTok', color: '#111827' },
  facebook: { labelAr: 'فيسبوك', labelEn: 'Facebook', color: '#1877F2' },
  youtube: { labelAr: 'يوتيوب', labelEn: 'YouTube', color: '#FF0000' },
  snapchat: { labelAr: 'سناب شات', labelEn: 'Snapchat', color: '#ca8a04' },
  twitter: { labelAr: 'إكس (تويتر)', labelEn: 'X / Twitter', color: '#0284c7' },
  linkedin: { labelAr: 'لينكدإن', labelEn: 'LinkedIn', color: '#0A66C2' },
  telegram: { labelAr: 'تيليجرام', labelEn: 'Telegram', color: '#26A5E4' },
  google: { labelAr: 'بحث Google', labelEn: 'Google Search', color: '#ea4335' },
  qr: { labelAr: 'مسح رمز QR', labelEn: 'QR Code Scan', color: '#7c3aed' },
  nfc: { labelAr: 'لمسة بطاقة NFC', labelEn: 'NFC Card Tap', color: '#f59e0b' },
  other: { labelAr: 'مواقع أخرى', labelEn: 'Other Referrers', color: '#64748b' },
};

export interface CountryDisplayMeta {
  code: string;
  nameAr: string;
  nameEn: string;
  flag: string;
}

const COUNTRY_CATALOG: Record<string, { nameAr: string; nameEn: string; flag: string }> = {
  TR: { nameAr: 'تركيا', nameEn: 'Turkey', flag: '🇹🇷' },
  SA: { nameAr: 'السعودية', nameEn: 'Saudi Arabia', flag: '🇸🇦' },
  AE: { nameAr: 'الإمارات', nameEn: 'UAE', flag: '🇦🇪' },
  KW: { nameAr: 'الكويت', nameEn: 'Kuwait', flag: '🇰🇼' },
  QA: { nameAr: 'قطر', nameEn: 'Qatar', flag: '🇶🇦' },
  BH: { nameAr: 'البحرين', nameEn: 'Bahrain', flag: '🇧🇭' },
  OM: { nameAr: 'عُمان', nameEn: 'Oman', flag: '🇴🇲' },
  JO: { nameAr: 'الأردن', nameEn: 'Jordan', flag: '🇯🇴' },
  EG: { nameAr: 'مصر', nameEn: 'Egypt', flag: '🇪🇬' },
  IQ: { nameAr: 'العراق', nameEn: 'Iraq', flag: '🇮🇶' },
  SY: { nameAr: 'سوريا', nameEn: 'Syria', flag: '🇸🇾' },
  LB: { nameAr: 'لبنان', nameEn: 'Lebanon', flag: '🇱🇧' },
  PS: { nameAr: 'فلسطين', nameEn: 'Palestine', flag: '🇵🇸' },
  MA: { nameAr: 'المغرب', nameEn: 'Morocco', flag: '🇲🇦' },
  DZ: { nameAr: 'الجزائر', nameEn: 'Algeria', flag: '🇩🇿' },
  TN: { nameAr: 'تونس', nameEn: 'Tunisia', flag: '🇹🇳' },
  LY: { nameAr: 'ليبيا', nameEn: 'Libya', flag: '🇱🇾' },
  YE: { nameAr: 'اليمن', nameEn: 'Yemen', flag: '🇾🇪' },
  SD: { nameAr: 'السودان', nameEn: 'Sudan', flag: '🇸🇩' },
  DE: { nameAr: 'ألمانيا', nameEn: 'Germany', flag: '🇩🇪' },
  GB: { nameAr: 'المملكة المتحدة', nameEn: 'United Kingdom', flag: '🇬🇧' },
  FR: { nameAr: 'فرنسا', nameEn: 'France', flag: '🇫🇷' },
  NL: { nameAr: 'هولندا', nameEn: 'Netherlands', flag: '🇳🇱' },
  SE: { nameAr: 'السويد', nameEn: 'Sweden', flag: '🇸🇪' },
  ES: { nameAr: 'إسبانيا', nameEn: 'Spain', flag: '🇪🇸' },
  IT: { nameAr: 'إيطاليا', nameEn: 'Italy', flag: '🇮🇹' },
  AT: { nameAr: 'النمسا', nameEn: 'Austria', flag: '🇦🇹' },
  CH: { nameAr: 'سويسرا', nameEn: 'Switzerland', flag: '🇨🇭' },
  BE: { nameAr: 'بلجيكا', nameEn: 'Belgium', flag: '🇧🇪' },
  US: { nameAr: 'الولايات المتحدة', nameEn: 'United States', flag: '🇺🇸' },
  CA: { nameAr: 'كندا', nameEn: 'Canada', flag: '🇨🇦' },
  AU: { nameAr: 'أستراليا', nameEn: 'Australia', flag: '🇦🇺' },
  MY: { nameAr: 'ماليزيا', nameEn: 'Malaysia', flag: '🇲🇾' },
  ID: { nameAr: 'إندونيسيا', nameEn: 'Indonesia', flag: '🇮🇩' },
  IN: { nameAr: 'الهند', nameEn: 'India', flag: '🇮🇳' },
  PK: { nameAr: 'باكستان', nameEn: 'Pakistan', flag: '🇵🇰' },
  OTHER: { nameAr: 'دول أخرى', nameEn: 'Other Locations', flag: '🌍' },
};

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Europe/Istanbul': 'TR',
  'Asia/Istanbul': 'TR',
  'Asia/Riyadh': 'SA',
  'Asia/Dubai': 'AE',
  'Asia/Kuwait': 'KW',
  'Asia/Qatar': 'QA',
  'Asia/Bahrain': 'BH',
  'Asia/Muscat': 'OM',
  'Asia/Amman': 'JO',
  'Africa/Cairo': 'EG',
  'Asia/Baghdad': 'IQ',
  'Asia/Damascus': 'SY',
  'Asia/Beirut': 'LB',
  'Asia/Gaza': 'PS',
  'Asia/Hebron': 'PS',
  'Africa/Casablanca': 'MA',
  'Africa/Algiers': 'DZ',
  'Africa/Tunis': 'TN',
  'Africa/Tripoli': 'LY',
  'Asia/Aden': 'YE',
  'Africa/Khartoum': 'SD',
  'Europe/Berlin': 'DE',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Amsterdam': 'NL',
  'Europe/Stockholm': 'SE',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Vienna': 'AT',
  'Europe/Zurich': 'CH',
  'Europe/Brussels': 'BE',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Australia/Sydney': 'AU',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Jakarta': 'ID',
  'Asia/Kolkata': 'IN',
  'Asia/Karachi': 'PK',
};

export function sanitizeCountryCode(raw: unknown): string {
  if (typeof raw !== 'string') return 'OTHER';
  const up = raw.trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(up) && up !== 'XX' && up !== 'ZZ') {
    return up;
  }
  return 'OTHER';
}

export function getCountryMeta(rawCode: string): CountryDisplayMeta {
  const code = sanitizeCountryCode(rawCode);
  const entry = COUNTRY_CATALOG[code];
  if (entry) return { code, ...entry };
  return { code, nameAr: code, nameEn: code, flag: '🌍' };
}

export function getTodayDateKey(): string {
  return getIstanbulDateKey();
}

export function detectTrafficSource(): TrafficSourceKey {
  if (typeof window === 'undefined') return 'direct';
  try {
    const params = new URLSearchParams(window.location.search);
    const explicitSrc = (params.get('src') || params.get('utm_source') || '').trim().toLowerCase();
    if (params.get('nfc') === '1' || Boolean(params.get('card')) || explicitSrc === 'nfc') {
      return 'nfc';
    }
    if (params.get('qr') === '1' || explicitSrc === 'qr' || explicitSrc === 'qrcode') {
      return 'qr';
    }
    if (explicitSrc && (ALLOWED_TRAFFIC_SOURCES as readonly string[]).includes(explicitSrc)) {
      return explicitSrc as TrafficSourceKey;
    }

    const ref = (document.referrer || '').trim();
    if (!ref) return 'direct';
    const refUrl = new URL(ref);
    if (refUrl.origin === window.location.origin) return 'direct';
    const host = refUrl.hostname.toLowerCase();

    if (host.includes('instagram.com') || host.includes('ig.me')) return 'instagram';
    if (host.includes('whatsapp.com') || host.includes('wa.me')) return 'whatsapp';
    if (host.includes('tiktok.com')) return 'tiktok';
    if (host.includes('facebook.com') || host.includes('fb.com') || host.includes('fb.me')) return 'facebook';
    if (host.includes('youtube.com') || host.includes('youtu.be')) return 'youtube';
    if (host.includes('snapchat.com')) return 'snapchat';
    if (host.includes('twitter.com') || host.includes('x.com') || host === 't.co') return 'twitter';
    if (host.includes('linkedin.com') || host.includes('lnkd.in')) return 'linkedin';
    if (host.includes('t.me') || host.includes('telegram.org') || host.includes('telegram.me')) return 'telegram';
    if (host.includes('google.')) return 'google';
    return 'other';
  } catch {
    return 'direct';
  }
}

export async function detectVisitorCountryCode(): Promise<string> {
  if (typeof window === 'undefined') return 'OTHER';
  const cacheKey = 'linkinpro_visitor_country_v1';
  try {
    const cached = window.sessionStorage?.getItem(cacheKey);
    if (cached) return sanitizeCountryCode(cached);
  } catch {
    // Ignore storage errors
  }

  let resolved: string | null = null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1800);
    const resp = await fetch('/api/geo', {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (resp.ok) {
      const data = (await resp.json()) as { country?: string | null };
      if (data?.country) {
        const clean = sanitizeCountryCode(data.country);
        if (clean !== 'OTHER') resolved = clean;
      }
    }
  } catch {
    // Fallback cleanly to timezone inference
  }

  if (!resolved) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz && TIMEZONE_TO_COUNTRY[tz]) {
        resolved = TIMEZONE_TO_COUNTRY[tz];
      }
    } catch {
      // Ignore Intl errors
    }
  }

  const finalCode = sanitizeCountryCode(resolved || 'OTHER');
  try {
    window.sessionStorage?.setItem(cacheKey, finalCode);
  } catch {
    // Ignore storage errors
  }
  return finalCode;
}
