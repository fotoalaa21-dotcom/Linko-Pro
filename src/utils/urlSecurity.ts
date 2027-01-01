const SAFE_WEB_PROTOCOLS = new Set(['https:', 'http:', 'mailto:', 'tel:']);

const SAFE_DEEP_LINK_PROTOCOLS = new Set([
  'whatsapp:',
  'instagram:',
  'tg:',
  'snapchat:',
  'spotify:',
  'linkedin:',
  'twitter:',
  'vnd.youtube:',
  'snssdk1180:',
]);

const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_VIDEO_DATA_URL = /^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/i;

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const ALLOWED_VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm']);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MB

/**
 * Validates and sanitizes an outbound link href to prevent javascript:/data:/vbscript: XSS.
 * Returns '#' when the URL is missing, malformed, or uses a disallowed scheme.
 */
export function sanitizeHref(rawUrl: string | undefined | null, allowDeepLinks = false): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '#';

  // Strip ASCII control characters and whitespace that browsers ignore inside protocol prefixes
  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return '#';

  // Allow safe in-page hash anchors (e.g. #features, #pricing)
  if (cleaned.startsWith('#') && /^#[a-zA-Z0-9_-]+$/.test(cleaned)) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();

    if (SAFE_WEB_PROTOCOLS.has(protocol)) {
      return parsed.href;
    }

    if (allowDeepLinks && SAFE_DEEP_LINK_PROTOCOLS.has(protocol)) {
      return parsed.href;
    }

    return '#';
  } catch {
    return '#';
  }
}

/**
 * Validates image/video URLs for <img src> and <video src>.
 * Blocks javascript:, data:image/svg+xml, and CSS/HTML injection payloads.
 */
export function sanitizeMediaUrl(
  rawUrl: string | undefined | null,
  kind: 'image' | 'video' = 'image'
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';

  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return '';

  if (kind === 'image' && SAFE_IMAGE_DATA_URL.test(cleaned)) {
    return cleaned;
  }

  if (
    kind === 'image' &&
    !cleaned.includes('..') &&
    /^\/assets\/[a-zA-Z0-9/_-]+\.(?:png|jpe?g|webp|gif)$/i.test(cleaned)
  ) {
    return cleaned;
  }

  if (kind === 'video' && SAFE_VIDEO_DATA_URL.test(cleaned)) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Sanitizes a user slug to lowercase alphanumeric characters, hyphens, and underscores.
 */
export function sanitizeSlug(raw: string | undefined | null, fallback = ''): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 30);
  return cleaned || fallback;
}

/**
 * Validates uploaded image/video files before reading them into memory.
 * Blocks SVG uploads (XSS vector) and oversized payloads.
 */
export function validateMediaFile(
  file: File,
  kind: 'image' | 'video'
): { valid: boolean; errorAr?: string; errorEn?: string } {
  if (kind === 'image') {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type.toLowerCase())) {
      return {
        valid: false,
        errorAr: 'صيغة الصورة غير مدعومة. يرجى اختيار PNG أو JPG أو WebP أو GIF فقط.',
        errorEn: 'Unsupported image format. Please use PNG, JPG, WebP, or GIF.',
      };
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return {
        valid: false,
        errorAr: 'حجم الصورة يتجاوز الحد الأقصى المسموح (5 ميجابايت).',
        errorEn: 'Image size exceeds the 5 MB limit.',
      };
    }
    return { valid: true };
  }

  if (!ALLOWED_VIDEO_MIME_TYPES.has(file.type.toLowerCase())) {
    return {
      valid: false,
      errorAr: 'صيغة الفيديو غير مدعومة. يرجى اختيار MP4 أو WebM فقط.',
      errorEn: 'Unsupported video format. Please use MP4 or WebM.',
    };
  }
  if (file.size > MAX_VIDEO_BYTES) {
    return {
      valid: false,
      errorAr: 'حجم الفيديو يتجاوز الحد الأقصى المسموح (20 ميجابايت).',
      errorEn: 'Video size exceeds the 20 MB limit.',
    };
  }
  return { valid: true };
}
