import { FontFamilyOption, NfcCardStyle, NfcTapMode, PlatformKey, TenantProfile } from '../types';
import { sanitizeHref, sanitizeSlug } from './urlSecurity';

export function resolveFontFamilyCss(font?: FontFamilyOption | string): string {
  switch (font) {
    case 'cairo':
      return "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif";
    case 'tajawal':
      return "'Tajawal', 'Cairo', system-ui, sans-serif";
    case 'amiri':
      return "'Amiri', 'Georgia', serif";
    case 'playfair':
      return "'Playfair Display', 'Amiri', Georgia, serif";
    case 'outfit':
      return "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif";
    case 'serif':
      return "'Amiri', 'Playfair Display', Georgia, serif";
    case 'mono':
      return "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";
    case 'sans':
    default:
      return "'Plus Jakarta Sans', 'Cairo', system-ui, sans-serif";
  }
}

export interface DetectionResult {
  platformKey: PlatformKey;
  titleAr: string;
  titleEn: string;
  iconName: string;
  color: string;
  cleanUrl: string;
  deepLink?: string;
  badge?: string;
}

const BLOCKED_SCHEMES = /^\s*(javascript|vbscript|data|file|blob):/i;

function normalizeWebUrl(raw: string): string {
  const trimmed = raw.trim();
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return sanitizeHref(candidate, false);
}

export function detectPlatformFromUrl(input: string): DetectionResult {
  const trimmed = input.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  const lower = trimmed.toLowerCase();

  if (!trimmed || BLOCKED_SCHEMES.test(trimmed)) {
    return {
      platformKey: 'custom',
      titleAr: 'رابط مخصص',
      titleEn: 'Custom Link',
      iconName: 'Globe',
      color: '#3B82F6',
      cleanUrl: '#',
    };
  }

  // WhatsApp detection (Phone number or wa.me)
  if (lower.includes('wa.me') || lower.includes('whatsapp.com') || /^\+?[0-9]{7,15}$/.test(trimmed)) {
    const rawNumber = trimmed.replace(/[^0-9]/g, '');
    const cleanUrl = /^https?:\/\//i.test(trimmed)
      ? sanitizeHref(trimmed, false)
      : `https://wa.me/${rawNumber}`;
    return {
      platformKey: 'whatsapp',
      titleAr: 'تواصل فوري عبر واتساب',
      titleEn: 'Chat on WhatsApp',
      iconName: 'MessageCircle',
      color: '#25D366',
      cleanUrl,
      deepLink: rawNumber ? `whatsapp://send?phone=${rawNumber}` : undefined,
      badge: 'فوري',
    };
  }

  // Instagram
  if (lower.includes('instagram.com') || (trimmed.startsWith('@') && !lower.includes('twitter'))) {
    const rawUsername =
      trimmed.replace('@', '').split('instagram.com/')[1]?.split('/')[0]?.split('?')[0] ||
      trimmed.replace('@', '');
    const username = rawUsername.replace(/[^a-zA-Z0-9._]/g, '');
    return {
      platformKey: 'instagram',
      titleAr: 'تابعنا على إنستغرام',
      titleEn: 'Follow on Instagram',
      iconName: 'Instagram',
      color: '#E1306C',
      cleanUrl: /^https?:\/\//i.test(trimmed)
        ? sanitizeHref(trimmed, false)
        : `https://instagram.com/${username}`,
      deepLink: username ? `instagram://user?username=${username}` : undefined,
    };
  }

  // TikTok
  if (lower.includes('tiktok.com')) {
    const username = (trimmed.split('tiktok.com/@')[1]?.split('/')[0]?.split('?')[0] || '').replace(
      /[^a-zA-Z0-9._]/g,
      ''
    );
    return {
      platformKey: 'tiktok',
      titleAr: 'شاهد مقاطعنا على تيك توك',
      titleEn: 'Watch on TikTok',
      iconName: 'Video',
      color: '#000000',
      cleanUrl: /^https?:\/\//i.test(trimmed)
        ? sanitizeHref(trimmed, false)
        : `https://tiktok.com/@${username}`,
      deepLink: username ? `snssdk1180://user/profile/${username}` : undefined,
    };
  }

  // YouTube
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
    const cleanUrl = normalizeWebUrl(trimmed);
    return {
      platformKey: 'youtube',
      titleAr: 'قناتنا الرسمية على يوتيوب',
      titleEn: 'Official YouTube Channel',
      iconName: 'Youtube',
      color: '#FF0000',
      cleanUrl,
      deepLink: cleanUrl !== '#' ? cleanUrl.replace(/^https?:\/\//i, 'vnd.youtube://') : undefined,
    };
  }

  // Snapchat
  if (lower.includes('snapchat.com')) {
    const username = (trimmed.split('add/')[1]?.split('?')[0] || '').replace(/[^a-zA-Z0-9._-]/g, '');
    return {
      platformKey: 'snapchat',
      titleAr: 'أضفنا على سناب شات',
      titleEn: 'Add on Snapchat',
      iconName: 'Ghost',
      color: '#FFFC00',
      cleanUrl: normalizeWebUrl(trimmed),
      deepLink: username ? `snapchat://add/${username}` : undefined,
    };
  }

  // LinkedIn
  if (lower.includes('linkedin.com')) {
    const cleanUrl = normalizeWebUrl(trimmed);
    return {
      platformKey: 'linkedin',
      titleAr: 'الملف المهني على لينكدإن',
      titleEn: 'Connect on LinkedIn',
      iconName: 'Linkedin',
      color: '#0A66C2',
      cleanUrl,
      deepLink: cleanUrl !== '#' ? cleanUrl.replace(/^https?:\/\//i, 'linkedin://') : undefined,
    };
  }

  // Telegram
  if (lower.includes('t.me') || lower.includes('telegram.me')) {
    const username = (trimmed.split('.me/')[1]?.split('?')[0] || '').replace(/[^a-zA-Z0-9_]/g, '');
    return {
      platformKey: 'telegram',
      titleAr: 'قناة تيليغرام المباشرة',
      titleEn: 'Join Telegram Channel',
      iconName: 'Send',
      color: '#229ED9',
      cleanUrl: normalizeWebUrl(trimmed),
      deepLink: username ? `tg://resolve?domain=${username}` : undefined,
    };
  }

  // Twitter / X
  if (lower.includes('twitter.com') || lower.includes('x.com')) {
    const cleanUrl = normalizeWebUrl(trimmed);
    return {
      platformKey: 'twitter',
      titleAr: 'حسابنا على منصة X',
      titleEn: 'Follow on X (Twitter)',
      iconName: 'Twitter',
      color: '#0F1419',
      cleanUrl,
      deepLink: cleanUrl !== '#' ? cleanUrl.replace(/^https?:\/\//i, 'twitter://') : undefined,
    };
  }

  // Spotify
  if (lower.includes('spotify.com')) {
    const cleanUrl = normalizeWebUrl(trimmed);
    return {
      platformKey: 'spotify',
      titleAr: 'استمع إلى البودكاست والموسيقى',
      titleEn: 'Listen on Spotify',
      iconName: 'Headphones',
      color: '#1DB954',
      cleanUrl,
      deepLink: cleanUrl !== '#' ? cleanUrl.replace(/^https?:\/\//i, 'spotify://') : undefined,
    };
  }

  // GitHub
  if (lower.includes('github.com')) {
    return {
      platformKey: 'github',
      titleAr: 'مستودعات المشاريع على GitHub',
      titleEn: 'Explore GitHub Repositories',
      iconName: 'Github',
      color: '#24292E',
      cleanUrl: normalizeWebUrl(trimmed),
    };
  }

  // Calendly / Booking
  if (lower.includes('calendly.com')) {
    return {
      platformKey: 'calendly',
      titleAr: 'حجز موعد أو استشارة فورية',
      titleEn: 'Book a Meeting (Calendly)',
      iconName: 'Calendar',
      color: '#006BFF',
      cleanUrl: normalizeWebUrl(trimmed),
      badge: 'حجز حي',
    };
  }

  // E-commerce Store
  if (
    lower.includes('salla.sa') ||
    lower.includes('zid.store') ||
    lower.includes('shopify') ||
    lower.includes('store') ||
    lower.includes('shop')
  ) {
    return {
      platformKey: 'store',
      titleAr: 'زيارة المتجر الإلكتروني الرسمي',
      titleEn: 'Official Online Store',
      iconName: 'ShoppingBag',
      color: '#D97706',
      cleanUrl: normalizeWebUrl(trimmed),
      badge: 'متجر',
    };
  }

  // Phone Call
  if (lower.startsWith('tel:') || /^\+?[0-9\s-]{8,18}$/.test(trimmed)) {
    const rawNumber = trimmed.replace(/[^0-9+]/g, '');
    return {
      platformKey: 'phone',
      titleAr: `اتصال هاتفي مباشر (${rawNumber})`,
      titleEn: `Direct Phone Call (${rawNumber})`,
      iconName: 'Phone',
      color: '#10B981',
      cleanUrl: `tel:${rawNumber}`,
      deepLink: `tel:${rawNumber}`,
    };
  }

  // Email
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return {
      platformKey: 'email',
      titleAr: `مراسلة بريدية (${trimmed})`,
      titleEn: `Send Email (${trimmed})`,
      iconName: 'Mail',
      color: '#6366F1',
      cleanUrl: `mailto:${trimmed}`,
      deepLink: `mailto:${trimmed}`,
    };
  }

  // Google Maps / Location
  if (lower.includes('maps.google') || lower.includes('goo.gl/maps') || lower.includes('maps.app')) {
    return {
      platformKey: 'map',
      titleAr: 'موقعنا على الخريطة الجغرافية',
      titleEn: 'Visit Our Location on Map',
      iconName: 'MapPin',
      color: '#EA4335',
      cleanUrl: normalizeWebUrl(trimmed),
    };
  }

  // Generic Website Fallback
  return {
    platformKey: 'custom',
    titleAr: 'الموقع الرسمي للخدمات',
    titleEn: 'Official Website',
    iconName: 'Globe',
    color: '#3B82F6',
    cleanUrl: normalizeWebUrl(trimmed),
  };
}

function escapeVCardValue(val: string | undefined | null): string {
  if (!val) return '';
  return val
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .trim();
}

/**
 * Build the live public bio URL using the current deployment origin so QR codes,
 * copy-link buttons, Web Share, and vCards work immediately on the live/preview domain.
 */
export function getPublicProfileUrl(slug: string): string {
  const safeSlug = sanitizeSlug(slug, '');
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://linko.alaareklam.com';
  if (!safeSlug) return `${origin}/public-view/`;
  return `${origin}/@${encodeURIComponent(safeSlug)}`;
}

/**
 * Build the short NFC Card Tap URL (/c/:cardId) printed or written onto physical batch NFC cards.
 */
export function getCardTapUrl(cardId: string): string {
  const cleanId = (cardId || '').trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://linko.alaareklam.com';
  return `${origin}/c/${encodeURIComponent(cleanId)}`;
}

/**
 * Build the dedicated Smart NFC Tap URL with source & action query params
 * encoded onto physical NTAG213/215/216 cards, stickers, and desk standees.
 */
export function getNfcTapUrl(slug: string, nfcMode: NfcTapMode = 'bio_page'): string {
  const safeSlug = sanitizeSlug(slug, '');
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://linko.alaareklam.com';
  const base = `${origin}/@${encodeURIComponent(safeSlug || 'demo')}?src=nfc`;
  if (nfcMode === 'direct_vcard') return `${base}&action=vcard`;
  if (nfcMode === 'direct_whatsapp') return `${base}&action=whatsapp`;
  if (nfcMode === 'services_menu') return `${base}&action=services`;
  return base;
}

interface NDEFReadingRecord {
  recordType: string;
  data?: DataView | BufferSource | string;
}

interface NDEFReadingEvent extends Event {
  message?: {
    records?: NDEFReadingRecord[];
  };
}

interface NDEFReaderInstance {
  write: (message: {
    records: Array<{ recordType: string; data: string }>;
  }) => Promise<void>;
  scan: (options?: { signal?: AbortSignal }) => Promise<void>;
  addEventListener: (type: 'reading' | 'readingerror', listener: (ev: Event) => void) => void;
  removeEventListener: (type: 'reading' | 'readingerror', listener: (ev: Event) => void) => void;
}

export type NfcErrorCode =
  | 'unsupported'
  | 'insecure_context'
  | 'iframe_blocked'
  | 'disabled_or_missing'
  | 'permission'
  | 'busy'
  | 'abort'
  | 'invalid_url'
  | 'empty'
  | 'failed';

export type NfcPlatformKind = 'android' | 'ios' | 'desktop' | 'unknown';
export type NfcBrowserKind = 'chrome' | 'edge' | 'samsung' | 'safari' | 'firefox' | 'other';
export type NfcReasonCode =
  | 'ready_tag_only'
  | 'insecure_context'
  | 'iframe_restricted'
  | 'ios_restricted'
  | 'unsupported_browser'
  | 'desktop_unsupported';

export interface NfcCompatibilityReport {
  isSecureContext: boolean;
  inIframe: boolean;
  platform: NfcPlatformKind;
  browser: NfcBrowserKind;
  webNfcApiPresent: boolean;
  canReadNfcTags: boolean;
  canWriteNfcTags: boolean;
  /** Browsers do NOT expose Android Host Card Emulation (HCE) APIs to web pages. */
  canEmulateHceCard: false;
  /** Direct phone-to-phone NFC tap sharing is unavailable from standard web pages. */
  canSharePhoneToPhoneViaNfc: false;
  reasonCode: NfcReasonCode;
}

export interface NfcEnvSnapshot {
  userAgent?: string;
  isSecureContext?: boolean;
  inIframe?: boolean;
  hasNdefReader?: boolean;
}

/**
 * Ensures only clean public HTTPS URLs (no credentials, no javascript/data/http schemes,
 * and no auth/secret query parameters) are written to NFC tags or shared publicly.
 */
export function sanitizePublicHttpsShareUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    if (!parsed.hostname) return '';
    const sensitiveParams = [
      'token',
      'auth',
      'code',
      'password',
      'secret',
      'apikey',
      'api_key',
      'session',
      'email',
      'phone',
    ];
    for (const key of sensitiveParams) {
      if (parsed.searchParams.has(key)) {
        parsed.searchParams.delete(key);
      }
    }
    const safe = sanitizeHref(parsed.toString(), false);
    return safe && safe.startsWith('https://') ? safe : '';
  } catch {
    return '';
  }
}

export function isNativeWebShareSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

/**
 * Honestly distinguishes Web NFC tag read/write availability from phone-to-phone HCE.
 * Pure when `envOverride` is supplied so all compatibility branches can be unit tested.
 */
export function detectNfcCapabilities(envOverride?: NfcEnvSnapshot): NfcCompatibilityReport {
  const hasWindow = typeof window !== 'undefined';
  const ua = (
    envOverride?.userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  ).toLowerCase();

  const isSecureContext =
    envOverride?.isSecureContext ??
    (hasWindow ? Boolean(window.isSecureContext) : false);

  let inIframe = false;
  if (typeof envOverride?.inIframe === 'boolean') {
    inIframe = envOverride.inIframe;
  } else if (hasWindow) {
    try {
      inIframe = window.self !== window.top;
    } catch {
      inIframe = true;
    }
  }

  const webNfcApiPresent =
    envOverride?.hasNdefReader ??
    (hasWindow &&
      typeof (window as unknown as { NDEFReader?: new () => NDEFReaderInstance }).NDEFReader ===
        'function');

  const isIos =
    /iphone|ipad|ipod/.test(ua) ||
    (/macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);
  const platform: NfcPlatformKind = isAndroid
    ? 'android'
    : isIos
      ? 'ios'
      : ua
        ? 'desktop'
        : 'unknown';

  const browser: NfcBrowserKind = /samsungbrowser/.test(ua)
    ? 'samsung'
    : /edg\//.test(ua) || /edga\//.test(ua)
      ? 'edge'
      : /firefox|fxios/.test(ua)
        ? 'firefox'
        : /chrome|crios/.test(ua)
          ? 'chrome'
          : /safari/.test(ua)
            ? 'safari'
            : 'other';

  const canReadWrite = webNfcApiPresent && isSecureContext;

  let reasonCode: NfcReasonCode = 'unsupported_browser';
  if (!isSecureContext) {
    reasonCode = 'insecure_context';
  } else if (canReadWrite) {
    reasonCode = inIframe ? 'iframe_restricted' : 'ready_tag_only';
  } else if (platform === 'ios') {
    reasonCode = 'ios_restricted';
  } else if (platform === 'desktop') {
    reasonCode = 'desktop_unsupported';
  } else {
    reasonCode = 'unsupported_browser';
  }

  return {
    isSecureContext,
    inIframe,
    platform,
    browser,
    webNfcApiPresent,
    canReadNfcTags: canReadWrite && !inIframe,
    canWriteNfcTags: canReadWrite && !inIframe,
    canEmulateHceCard: false,
    canSharePhoneToPhoneViaNfc: false,
    reasonCode,
  };
}

export function isWebNfcSupported(): boolean {
  const report = detectNfcCapabilities();
  return report.canReadNfcTags;
}

function mapNfcDomError(err: unknown): { errorCode: NfcErrorCode; message: string } {
  const name = (err as { name?: string })?.name || '';
  const msg = (err as { message?: string })?.message || 'NFC operation failed';
  if (name === 'AbortError') return { errorCode: 'abort', message: msg };
  if (name === 'NotAllowedError') return { errorCode: 'permission', message: msg };
  if (name === 'SecurityError') return { errorCode: 'iframe_blocked', message: msg };
  if (name === 'NotSupportedError' || name === 'NotReadableError') {
    return { errorCode: 'disabled_or_missing', message: msg };
  }
  if (name === 'InvalidStateError') return { errorCode: 'busy', message: msg };
  return { errorCode: 'failed', message: msg };
}

export async function writeNfcTagUrl(
  url: string,
  options?: { signal?: AbortSignal }
): Promise<{
  ok: boolean;
  errorCode?: NfcErrorCode;
  message?: string;
}> {
  const caps = detectNfcCapabilities();
  if (!caps.isSecureContext) {
    return { ok: false, errorCode: 'insecure_context', message: 'HTTPS is required for Web NFC.' };
  }
  if (caps.inIframe) {
    return {
      ok: false,
      errorCode: 'iframe_blocked',
      message: 'Web NFC is restricted inside embedded frames. Open the page directly in Chrome.',
    };
  }
  if (!caps.webNfcApiPresent) {
    return {
      ok: false,
      errorCode: 'unsupported',
      message: 'Web NFC API requires Chrome/Edge on Android with NFC hardware enabled.',
    };
  }

  const safeUrl = sanitizePublicHttpsShareUrl(url);
  if (!safeUrl) {
    return {
      ok: false,
      errorCode: 'invalid_url',
      message: 'Only valid public HTTPS links can be written to an NFC tag.',
    };
  }

  const w = window as unknown as {
    NDEFReader: new () => {
      write: (
        message: { records: Array<{ recordType: string; data: string }> },
        writeOptions?: { signal?: AbortSignal }
      ) => Promise<void>;
    };
  };

  try {
    const ndef = new w.NDEFReader();
    await ndef.write(
      { records: [{ recordType: 'url', data: safeUrl }] },
      options?.signal ? { signal: options.signal } : undefined
    );
    return { ok: true };
  } catch (err) {
    const mapped = mapNfcDomError(err);
    return { ok: false, ...mapped };
  }
}

export async function scanNfcTagUrl(signal?: AbortSignal): Promise<{
  ok: boolean;
  url?: string;
  errorCode?: NfcErrorCode;
  message?: string;
}> {
  const caps = detectNfcCapabilities();
  if (!caps.isSecureContext) {
    return { ok: false, errorCode: 'insecure_context', message: 'HTTPS is required for Web NFC.' };
  }
  if (caps.inIframe) {
    return {
      ok: false,
      errorCode: 'iframe_blocked',
      message: 'Web NFC is restricted inside embedded frames. Open the page directly in Chrome.',
    };
  }
  if (!caps.webNfcApiPresent) {
    return {
      ok: false,
      errorCode: 'unsupported',
      message: 'Web NFC requires Chrome on Android with NFC enabled.',
    };
  }

  const w = window as unknown as { NDEFReader: new () => NDEFReaderInstance };

  try {
    const ndef = new w.NDEFReader();
    await ndef.scan(signal ? { signal } : undefined);

    return await new Promise((resolve) => {
      const decoder = new TextDecoder();

      const cleanup = () => {
        ndef.removeEventListener('reading', onReading);
        ndef.removeEventListener('readingerror', onError);
        signal?.removeEventListener('abort', onAbort);
      };

      const onAbort = () => {
        cleanup();
        resolve({ ok: false, errorCode: 'abort', message: 'Scan cancelled' });
      };

      const onError = () => {
        cleanup();
        resolve({
          ok: false,
          errorCode: 'failed',
          message: 'Could not read NFC tag. Hold it steady near the back of the device.',
        });
      };

      const onReading = (rawEv: Event) => {
        const ev = rawEv as NDEFReadingEvent;
        const records = ev.message?.records || [];
        let candidate = '';

        for (const rec of records) {
          if (rec.recordType !== 'url' && rec.recordType !== 'text') continue;
          const raw =
            typeof rec.data === 'string'
              ? rec.data
              : rec.data
                ? decoder.decode(rec.data)
                : '';
          const trimmed = raw.trim();
          if (trimmed) {
            candidate = trimmed;
            if (rec.recordType === 'url') break;
          }
        }

        cleanup();
        if (!candidate) {
          resolve({ ok: false, errorCode: 'empty', message: 'No URL found on this NFC card.' });
          return;
        }
        const safeUrl = sanitizePublicHttpsShareUrl(candidate) || sanitizeHref(candidate, true);
        if (!safeUrl || safeUrl === '#') {
          resolve({ ok: false, errorCode: 'empty', message: 'Card does not contain a valid web link.' });
          return;
        }
        resolve({ ok: true, url: safeUrl });
      };

      ndef.addEventListener('reading', onReading);
      ndef.addEventListener('readingerror', onError);
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  } catch (err) {
    const mapped = mapNfcDomError(err);
    return { ok: false, ...mapped };
  }
}

export async function generateNfcCardPrintPng(options: {
  displayName: string;
  tagline: string;
  slug: string;
  nfcUrl: string;
  cardStyle: NfcCardStyle;
  accentColor?: string;
  companyFooter?: string;
}): Promise<string> {
  const width = 1050;
  const height = 600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const paletteMap: Record<
    NfcCardStyle,
    { bg1: string; bg2: string; text: string; sub: string; badge: string; qrDark: string; qrLight: string }
  > = {
    obsidian_gold: {
      bg1: '#09090b',
      bg2: '#18181b',
      text: '#fafafa',
      sub: '#d4af37',
      badge: '#d4af37',
      qrDark: '#09090b',
      qrLight: '#ffffff',
    },
    pearl_minimal: {
      bg1: '#f8fafc',
      bg2: '#e2e8f0',
      text: '#0f172a',
      sub: '#475569',
      badge: '#0f172a',
      qrDark: '#0f172a',
      qrLight: '#ffffff',
    },
    brushed_titanium: {
      bg1: '#1e293b',
      bg2: '#334155',
      text: '#f8fafc',
      sub: '#94a3b8',
      badge: '#38bdf8',
      qrDark: '#0f172a',
      qrLight: '#ffffff',
    },
    royal_gradient: {
      bg1: '#2e1065',
      bg2: '#831843',
      text: '#ffffff',
      sub: '#fbcfe8',
      badge: '#f472b6',
      qrDark: '#2e1065',
      qrLight: '#ffffff',
    },
  };

  const p = paletteMap[options.cardStyle] || paletteMap.obsidian_gold;
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, p.bg1);
  grad.addColorStop(1, p.bg2);

  // Rounded CR80 background
  const r = 36;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(width - r, 0);
  ctx.quadraticCurveTo(width, 0, width, r);
  ctx.lineTo(width, height - r);
  ctx.quadraticCurveTo(width, height, width - r, height);
  ctx.lineTo(r, height);
  ctx.quadraticCurveTo(0, height, 0, height - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle accent border
  ctx.lineWidth = 4;
  ctx.strokeStyle = p.badge + '55';
  ctx.stroke();

  // Contactless NFC arcs (top right)
  ctx.save();
  ctx.strokeStyle = p.badge;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const waveX = width - 95;
  const waveY = 95;
  [18, 32, 46].forEach((radius) => {
    ctx.beginPath();
    ctx.arc(waveX, waveY, radius, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();
  });
  ctx.restore();

  // NFC Tag label
  ctx.fillStyle = p.badge;
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('NFC SMART CARD', 64, 86);

  // Display Name
  ctx.fillStyle = p.text;
  ctx.font = '800 50px system-ui, -apple-system, sans-serif';
  ctx.fillText((options.displayName || 'Linko Pro User').slice(0, 26), 64, 210);

  // Tagline
  ctx.fillStyle = p.sub;
  ctx.font = '500 26px system-ui, -apple-system, sans-serif';
  ctx.fillText((options.tagline || '').slice(0, 48), 64, 264);

  // Slug pill text
  ctx.fillStyle = p.text;
  ctx.font = '600 24px monospace';
  ctx.fillText(`linko.alaareklam.com/@${options.slug}`, 64, 340);

  // Company Branding Footer on Print Card
  ctx.fillStyle = p.sub;
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(options.companyFooter || 'ALAA REKLAM · LINKO PRO SMART NFC', 64, height - 56);

  // Embedded fallback QR Code bottom-right
  const qrDataUrl = await generateQrCodeDataUrl(options.nfcUrl, p.qrDark, p.qrLight, 240);
  if (qrDataUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const boxSize = 196;
        const boxX = width - boxSize - 56;
        const boxY = height - boxSize - 56;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(boxX - 10, boxY - 10, boxSize + 20, boxSize + 20, 20);
        ctx.fill();
        ctx.drawImage(img, boxX, boxY, boxSize, boxSize);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = qrDataUrl;
    });
  }

  return canvas.toDataURL('image/png');
}

export function getAffiliateRefUrl(slug: string): string {
  const safeSlug = sanitizeSlug(slug, '');
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://linko.alaareklam.com';
  return `${origin}/?ref=${encodeURIComponent(safeSlug)}`;
}

function normalizePhoneForVCard(raw: string | undefined | null): string {
  const cleaned = (raw || '').trim().replace(/[^0-9+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('00') && cleaned.length > 8) {
    return `+${cleaned.slice(2)}`;
  }
  return cleaned;
}

function resolveVCardLinkLabel(platformKey: string | undefined, title: string | undefined): string {
  const key = (platformKey || '').toLowerCase();
  const labels: Record<string, string> = {
    instagram: 'Instagram',
    tiktok: 'TikTok',
    youtube: 'YouTube',
    facebook: 'Facebook',
    linkedin: 'LinkedIn',
    snapchat: 'Snapchat',
    twitter: 'X',
    telegram: 'Telegram',
    whatsapp: 'WhatsApp',
    maps: 'Google Maps',
    menu: 'Menu',
    store: 'Store',
    booking: 'Booking',
  };
  if (labels[key]) return labels[key];
  const cleanTitle = (title || '').trim();
  return cleanTitle ? cleanTitle.slice(0, 40) : 'Link';
}

function buildVCardNameParts(displayName: string): { firstName: string; lastName: string } {
  const normalized = (displayName || '').replace(/\r\n|\r|\n/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized) return { firstName: 'Contact', lastName: '' };
  // For bilingual or business names like "مقهى ومحمصة بيلا | Bella Roastery", keep primary brand intact in first name
  if (/[|/]|\s-\s/.test(normalized)) {
    const primary = normalized.split(/[|/]|\s-\s/)[0]?.trim() || normalized;
    return { firstName: primary, lastName: '' };
  }
  const parts = normalized.split(' ').filter(Boolean);
  if (parts.length <= 1) return { firstName: parts[0] || normalized, lastName: '' };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

/**
 * Build the direct server-side vCard URL for reliable iOS Safari & NFC contact saving.
 */
export function getPublicVCardUrl(slug: string): string {
  const safeSlug = sanitizeSlug(slug, '');
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://linko.alaareklam.com';
  if (!safeSlug) return '';
  return `${origin}/api/public/vcard/${encodeURIComponent(safeSlug)}`;
}

/**
 * Generate a standard vCard (.vcf) format 3.0 file string
 * Compatible with iOS Contacts, Android Google Contacts, Arabic & Turkish UTF-8 names.
 */
export function generateVCardString(profile: TenantProfile): string {
  const { displayName, tagline, contactInfo, bio, slug, ownerEmail, links } = profile;
  const rawDisplayName = (displayName || '').replace(/\r\n|\r|\n/g, ' ').replace(/\s+/g, ' ').trim();
  const safeFullName = escapeVCardValue(rawDisplayName || 'Contact');
  const { firstName, lastName } = buildVCardNameParts(rawDisplayName);
  const safeSlug = sanitizeSlug(slug) || 'profile';
  const liveProfileUrl = getPublicProfileUrl(safeSlug);

  const effectiveWhatsapp = normalizePhoneForVCard(contactInfo.whatsapp);
  const effectivePhone = normalizePhoneForVCard(contactInfo.phone);
  const waDigits = effectiveWhatsapp.replace(/\D/g, '');
  const phoneDigits = effectivePhone.replace(/\D/g, '');
  const hasDistinctWhatsapp = Boolean(effectiveWhatsapp && waDigits !== phoneDigits);
  const primaryPhone = effectivePhone || effectiveWhatsapp;

  const effectiveEmail = (contactInfo.email || ownerEmail || '').trim();
  const effectiveTitle = (contactInfo.jobTitle || tagline || '').trim();
  const effectiveOrg = (contactInfo.company || rawDisplayName || '').trim();
  const effectiveNote = (bio || tagline || '').trim();
  const effectiveWebsite = sanitizeHref(contactInfo.website || '', false);

  const lines: string[] = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N;CHARSET=UTF-8:${escapeVCardValue(lastName)};${escapeVCardValue(firstName)};;;`,
    `FN;CHARSET=UTF-8:${safeFullName}`,
    effectiveOrg ? `ORG;CHARSET=UTF-8:${escapeVCardValue(effectiveOrg)}` : '',
    effectiveTitle ? `TITLE;CHARSET=UTF-8:${escapeVCardValue(effectiveTitle)}` : '',
    primaryPhone ? `TEL;TYPE=CELL,VOICE:${primaryPhone}` : '',
    hasDistinctWhatsapp ? `TEL;TYPE=WHATSAPP,MSG:${effectiveWhatsapp}` : '',
    effectiveEmail ? `EMAIL;TYPE=PREF,INTERNET:${escapeVCardValue(effectiveEmail)}` : '',
    `URL;TYPE=PREF:${liveProfileUrl}`,
    contactInfo.address ? `ADR;TYPE=WORK;CHARSET=UTF-8:;;${escapeVCardValue(contactInfo.address)};;;;` : '',
    effectiveNote ? `NOTE;CHARSET=UTF-8:${escapeVCardValue(effectiveNote)}` : '',
  ];

  // Append website + up to 6 active social/maps/store links using iOS/Android itemN.URL format
  const seenUrls = new Set<string>([liveProfileUrl.toLowerCase()]);
  let itemIdx = 1;
  const pushLabeledUrl = (rawUrl: string, label: string) => {
    const clean = sanitizeHref(rawUrl, false);
    if (!clean || clean === '#' || !/^https?:\/\//i.test(clean)) return;
    const key = clean.toLowerCase();
    if (seenUrls.has(key) || itemIdx > 7) return;
    seenUrls.add(key);
    lines.push(`item${itemIdx}.URL:${clean}`);
    lines.push(`item${itemIdx}.X-ABLabel;CHARSET=UTF-8:${escapeVCardValue(label)}`);
    itemIdx += 1;
  };

  if (effectiveWebsite && effectiveWebsite !== '#') {
    pushLabeledUrl(effectiveWebsite, 'Website');
  }
  if (Array.isArray(links)) {
    for (const link of links) {
      if (!link || link.isActive === false) continue;
      if (link.platformKey === 'whatsapp' && primaryPhone) continue;
      pushLabeledUrl(link.url, resolveVCardLinkLabel(link.platformKey, link.title));
      if (itemIdx > 7) break;
    }
  }

  lines.push('REV:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z');
  lines.push('END:VCARD');

  return lines.filter(Boolean).join('\r\n');
}

/**
 * Download vCard directly to user's device.
 * On public bio pages, prefers the direct server endpoint for better iOS Safari / in-app browser support.
 */
export function downloadVCard(profile: TenantProfile, options?: { preferServer?: boolean }): void {
  const safeSlug = sanitizeSlug(profile.slug, '');
  if (options?.preferServer && safeSlug && typeof window !== 'undefined' && /^https?:/i.test(window.location.protocol)) {
    const serverUrl = getPublicVCardUrl(safeSlug);
    if (serverUrl) {
      const link = document.createElement('a');
      link.href = serverUrl;
      link.setAttribute('download', `${safeSlug}_contact.vcf`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
  }

  const vcardStr = generateVCardString(profile);
  const blob = new Blob([vcardStr], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const fileSlug = safeSlug || 'profile';
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${fileSlug}_contact.vcf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Native Web Share API trigger with fallback
 */
export async function triggerWebShare(title: string, text: string, url: string): Promise<boolean> {
  const safeUrl = sanitizeHref(url, false);
  if (safeUrl === '#') return false;

  if (navigator.share) {
    try {
      await navigator.share({ title, text, url: safeUrl });
      return true;
    } catch {
      return false;
    }
  } else {
    try {
      await navigator.clipboard.writeText(safeUrl);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Generate QR Code PNG data URL with customized error correction, size, and colors
 */
export async function generateQrCodeDataUrl(
  url: string,
  darkColor = '#000000',
  lightColor = '#FFFFFF',
  width = 480
): Promise<string> {
  try {
    const { default: QRCode } = await import('qrcode');
    return await QRCode.toDataURL(url, {
      width,
      margin: 2,
      color: {
        dark: darkColor,
        light: lightColor,
      },
      errorCorrectionLevel: 'H',
    });
  } catch (err) {
    console.error('QR Generation failed:', err);
    return '';
  }
}

/**
 * Generate QR Code SVG markup string for crisp vector downloads
 */
export async function generateQrCodeSvgString(
  url: string,
  darkColor = '#000000',
  lightColor = '#FFFFFF',
  width = 1024
): Promise<string> {
  try {
    const { default: QRCode } = await import('qrcode');
    return await QRCode.toString(url, {
      type: 'svg',
      width,
      margin: 2,
      color: {
        dark: darkColor,
        light: lightColor,
      },
      errorCorrectionLevel: 'H',
    });
  } catch (err) {
    console.error('QR SVG Generation failed:', err);
    return '';
  }
}
