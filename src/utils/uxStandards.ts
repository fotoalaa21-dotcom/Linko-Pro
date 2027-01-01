import type { AppLang } from './i18n';

/**
 * Removes hidden Unicode BiDi isolate/control marks before saving strings to Firestore.
 */
const BIDI_CONTROL_RE = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\u061C]/g;

export function stripBidiMarks(input: string): string {
  if (!input) return '';
  return String(input).replace(BIDI_CONTROL_RE, '');
}

/**
 * Converts Arabic-Indic (٠-٩) and Extended Arabic-Indic / Persian (۰-۹) digits to Latin (0-9).
 */
export function normalizeLatinDigits(input: string | number): string {
  return String(input)
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

export const ISTANBUL_TIMEZONE = 'Europe/Istanbul';

function parseDateInput(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') {
    const dt = new Date(value);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  if (typeof value === 'string') {
    const dt = new Date(value);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  if (typeof value === 'object' && value !== null) {
    const ts = value as { toDate?: () => Date; seconds?: number };
    if (typeof ts.toDate === 'function') {
      const dt = ts.toDate();
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
    if (typeof ts.seconds === 'number') {
      const dt = new Date(ts.seconds * 1000);
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
  }
  return null;
}

/**
 * Formats a date using unified Europe/Istanbul timezone and strictly Latin digits (0-9).
 */
export function formatIstanbulDate(
  value: unknown,
  lang: AppLang = 'ar',
  options?: Intl.DateTimeFormatOptions
): string {
  const dt = parseDateInput(value);
  if (!dt) return '—';
  const locale =
    lang === 'ar'
      ? 'ar-SA-u-nu-latn'
      : lang === 'tr'
        ? 'tr-TR-u-nu-latn'
        : 'en-GB-u-nu-latn';
  try {
    return normalizeLatinDigits(
      new Intl.DateTimeFormat(locale, {
        timeZone: ISTANBUL_TIMEZONE,
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        ...options,
      }).format(dt)
    );
  } catch {
    return normalizeLatinDigits(dt.toISOString().slice(0, 10));
  }
}

/**
 * Returns YYYY-MM-DD key strictly in Europe/Istanbul timezone with Latin digits.
 */
export function getIstanbulDateKey(dateInput?: Date | number): string {
  const dt = dateInput ? parseDateInput(dateInput) || new Date() : new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-CA-u-nu-latn', {
      timeZone: ISTANBUL_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(dt);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return normalizeLatinDigits(`${y}-${m}-${d}`);
  } catch {
    // Fallback below
  }
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/* ============================================================================
 * Bot Filtering & 30-Minute Cookie-Backed Session Deduplication for Analytics
 * ============================================================================ */

export const ANALYTICS_SESSION_TTL_MS = 30 * 60 * 1000;
export const ANALYTICS_SESSION_TTL_SECONDS = 30 * 60;

const KNOWN_BOT_UA_RE =
  /(bot|crawler|spider|slurp|mediapartners|adsbot|bingpreview|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|discordbot|pinterest|lighthouse|pagespeed|gtmetrix|headlesschrome|phantomjs|puppeteer|playwright|selenium|python-requests|curl\/|wget\/|go-http-client|uptime|pingdom|statuscake|semrush|ahrefs|mj12bot|dotbot|petalbot|yandexbot|baiduspider|duckduckbot|bytespider|gptbot|claudebot)/i;

/**
 * Detects automated bots/crawlers/headless browsers so analytics reflect real visitors.
 */
export function isLikelyBotVisitor(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return true;
  const ua = String(navigator.userAgent || '').trim();
  if (!ua || ua.length < 12) return true;
  if (KNOWN_BOT_UA_RE.test(ua)) return true;
  try {
    if ((navigator as Navigator & { webdriver?: boolean }).webdriver === true) {
      return true;
    }
  } catch {
    // Ignore
  }
  return false;
}

function readCookieValue(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const target = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(target)) {
      try {
        return decodeURIComponent(trimmed.slice(target.length));
      } catch {
        return trimmed.slice(target.length);
      }
    }
  }
  return null;
}

function writeSessionCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') return;
  try {
    const secure = window.location?.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Max-Age=${Math.max(
      1,
      Math.floor(maxAgeSeconds)
    )}; Path=/; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie errors in sandboxed iframes
  }
}

function buildSessionCookieName(kind: 'view' | 'nfc', slug: string): string {
  const safe = String(slug || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
  return `lp_a_${kind}_${safe}`;
}

/**
 * Checks whether a view or NFC tap for this slug was already counted within the last 30 minutes.
 * Uses Cookie first (matching browser session deduplication), with localStorage + sessionStorage fallback
 * for iframe environments where cookies may be restricted.
 */
export function hasRecentAnalyticsSession(kind: 'view' | 'nfc', slug: string): boolean {
  if (typeof window === 'undefined' || !slug) return false;
  const now = Date.now();
  const key = buildSessionCookieName(kind, slug);

  // 1. Check 30-minute cookie
  const cookieVal = readCookieValue(key);
  if (cookieVal) {
    const ts = Number(cookieVal);
    if (!Number.isFinite(ts) || now - ts < ANALYTICS_SESSION_TTL_MS) {
      return true;
    }
  }

  // 2. Fallback check in localStorage with strict 30-minute TTL
  try {
    const stored = window.localStorage?.getItem(key);
    if (stored) {
      const ts = Number(stored);
      if (Number.isFinite(ts) && now - ts < ANALYTICS_SESSION_TTL_MS) {
        return true;
      }
      window.localStorage?.removeItem(key);
    }
  } catch {
    // Ignore storage access errors
  }

  return false;
}

/**
 * Marks a view or NFC tap as counted for the next 30 minutes using Cookie + localStorage TTL fallback.
 */
export function markAnalyticsSession(kind: 'view' | 'nfc', slug: string): void {
  if (typeof window === 'undefined' || !slug) return;
  const nowStr = String(Date.now());
  const key = buildSessionCookieName(kind, slug);
  writeSessionCookie(key, nowStr, ANALYTICS_SESSION_TTL_SECONDS);
  try {
    window.localStorage?.setItem(key, nowStr);
  } catch {
    // Ignore storage access errors
  }
}

/* ============================================================================
 * Safe Form Drafts (sessionStorage only; strictly strips sensitive/PII keys)
 * ============================================================================ */

const SENSITIVE_DRAFT_KEY_RE =
  /(pass|pwd|secret|token|apikey|api_key|key|auth|card|cvv|cvc|iban|ssn|national|idnumber|phone|tel|whatsapp|email|mail|otp|pin|credential)/i;

export function saveSafeFormDraft(
  storageKey: string,
  payload: Record<string, unknown>
): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    const sanitized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (SENSITIVE_DRAFT_KEY_RE.test(k)) continue;
      if (typeof v === 'string') {
        if (v.length > 5000) continue;
        sanitized[k] = stripBidiMarks(v);
      } else if (typeof v === 'number' || typeof v === 'boolean' || v === null) {
        sanitized[k] = v;
      }
    }
    window.sessionStorage.setItem(
      `lp_draft_${storageKey}`,
      JSON.stringify({ updatedAt: Date.now(), data: sanitized })
    );
  } catch {
    // Ignore quota/storage errors
  }
}

export function loadSafeFormDraft<T extends Record<string, unknown>>(
  storageKey: string,
  maxAgeMs = 4 * 60 * 60 * 1000
): Partial<T> | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(`lp_draft_${storageKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { updatedAt?: number; data?: Partial<T> };
    if (!parsed?.data || (parsed.updatedAt && Date.now() - parsed.updatedAt > maxAgeMs)) {
      window.sessionStorage.removeItem(`lp_draft_${storageKey}`);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function clearSafeFormDraft(storageKey: string): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.removeItem(`lp_draft_${storageKey}`);
  } catch {
    // Ignore storage errors
  }
}
