import { toLatinDigits } from '../firebase/saasService';

export type AppLang = 'ar' | 'en' | 'tr';
export type InterfaceLangCode =
  | 'ar'
  | 'en'
  | 'fr'
  | 'es'
  | 'pt'
  | 'id'
  | 'hi'
  | 'ur'
  | 'ru'
  | 'tr';
export type DisplayCurrency = 'USD' | 'TRY';

const LANG_STORAGE_KEY = 'linkinpro_preferred_lang';
const INTERFACE_LANG_STORAGE_KEY = 'linkinpro_interface_lang';
const CURRENCY_STORAGE_KEY = 'linkinpro_preferred_currency';

export const DEFAULT_TRY_EXCHANGE_RATE = 36;

export const APP_LANGUAGES: Array<{ id: AppLang; short: string; nativeLabel: string }> = [
  { id: 'ar', short: 'عربي', nativeLabel: 'العربية' },
  { id: 'en', short: 'EN', nativeLabel: 'English' },
  { id: 'tr', short: 'TR', nativeLabel: 'Türkçe' },
];

export interface InterfaceLanguageOption {
  code: InterfaceLangCode;
  nativeLabel: string;
  dir: 'rtl' | 'ltr';
  flag: string;
  appLang: AppLang;
}

export const INTERFACE_LANGUAGES: InterfaceLanguageOption[] = [
  { code: 'ar', nativeLabel: 'العربية', dir: 'rtl', flag: '🇸🇦', appLang: 'ar' },
  { code: 'en', nativeLabel: 'English', dir: 'ltr', flag: '🇬🇧', appLang: 'en' },
  { code: 'fr', nativeLabel: 'Français', dir: 'ltr', flag: '🇫🇷', appLang: 'en' },
  { code: 'es', nativeLabel: 'Español', dir: 'ltr', flag: '🇪🇸', appLang: 'en' },
  { code: 'pt', nativeLabel: 'Português', dir: 'ltr', flag: '🇵🇹', appLang: 'en' },
  { code: 'id', nativeLabel: 'Bahasa Indonesia', dir: 'ltr', flag: '🇮🇩', appLang: 'en' },
  { code: 'hi', nativeLabel: 'हिन्दी', dir: 'ltr', flag: '🇮🇳', appLang: 'en' },
  { code: 'ur', nativeLabel: 'اردو', dir: 'rtl', flag: '🇵🇰', appLang: 'ar' },
  { code: 'ru', nativeLabel: 'Русский', dir: 'ltr', flag: '🇷🇺', appLang: 'en' },
  { code: 'tr', nativeLabel: 'Türkçe', dir: 'ltr', flag: '🇹🇷', appLang: 'tr' },
];

export function isInterfaceLangCode(val: unknown): val is InterfaceLangCode {
  return (
    typeof val === 'string' &&
    INTERFACE_LANGUAGES.some((item) => item.code === val)
  );
}

export function getInterfaceLangMeta(code: InterfaceLangCode): InterfaceLanguageOption {
  return INTERFACE_LANGUAGES.find((item) => item.code === code) || INTERFACE_LANGUAGES[0];
}

export function resolveAppLangFromInterfaceLang(code: InterfaceLangCode): AppLang {
  return getInterfaceLangMeta(code).appLang;
}

export function getSavedInterfaceLang(fallback: AppLang = 'ar'): InterfaceLangCode {
  if (typeof window === 'undefined') return fallback;
  try {
    const saved = window.localStorage.getItem(INTERFACE_LANG_STORAGE_KEY);
    if (isInterfaceLangCode(saved)) return saved;
  } catch {
    // Ignore storage access errors
  }
  return fallback;
}

export function saveInterfaceLang(code: InterfaceLangCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(INTERFACE_LANG_STORAGE_KEY, code);
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Automatically detects the visitor's browser language on first visit
 * (supports Arabic, English, and Turkish), while respecting manual choice.
 */
export function detectInitialLanguage(): AppLang {
  if (typeof window === 'undefined') return 'ar';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en' || saved === 'tr') {
      return saved;
    }
    const candidates = [
      ...(Array.isArray(window.navigator?.languages) ? window.navigator.languages : []),
      window.navigator?.language || '',
    ]
      .filter(Boolean)
      .map((l) => l.toLowerCase());

    for (const locale of candidates) {
      if (locale.startsWith('tr')) return 'tr';
      if (locale.startsWith('ar')) return 'ar';
      if (locale.startsWith('en')) return 'en';
    }
    if (candidates.length > 0) return 'en';
  } catch {
    // Ignore storage/navigator access errors
  }
  return 'ar';
}

export function persistLanguage(lang: AppLang): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
}

export function detectInitialCurrency(): DisplayCurrency {
  if (typeof window === 'undefined') return 'USD';
  try {
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    if (saved === 'USD' || saved === 'TRY') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'USD';
}

export function persistCurrency(currency: DisplayCurrency): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
  } catch {
    // Ignore storage access errors
  }
}

export function pickLang<T>(lang: AppLang, ar: T, en: T, tr?: T): T {
  if (lang === 'ar') return ar;
  if (lang === 'tr') return tr !== undefined ? tr : en;
  return en;
}

export function sanitizeTryRate(raw?: number | null): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1 || n > 500) return DEFAULT_TRY_EXCHANGE_RATE;
  return Math.round(n * 100) / 100;
}

export function convertUsdToDisplay(
  amountUsd: number,
  displayCurrency: DisplayCurrency,
  tryRate?: number
): number {
  const safeUsd = Number.isFinite(amountUsd) && amountUsd >= 0 ? amountUsd : 0;
  if (displayCurrency === 'USD') {
    return Math.round(safeUsd * 100) / 100;
  }
  const rate = sanitizeTryRate(tryRate);
  return Math.round(safeUsd * rate);
}

/**
 * Alaa Reklam Strict Standard:
 * - Strictly Latin digits (0-9)
 * - Currency symbol ALWAYS placed AFTER the number (e.g. "25 $", "900 ₺")
 */
export function formatAlaaPrice(
  amount: number,
  currency: DisplayCurrency | string = 'USD',
  tryRate?: number,
  convertFromUsd = false
): string {
  const target: DisplayCurrency =
    currency === 'TRY' || currency === '₺' ? 'TRY' : 'USD';
  const finalAmount = convertFromUsd
    ? convertUsdToDisplay(amount, target, tryRate)
    : Number.isFinite(amount) && amount >= 0
      ? Math.round(amount * 100) / 100
      : 0;

  const formattedNum = toLatinDigits(
    Number.isInteger(finalAmount)
      ? finalAmount.toLocaleString('en-US')
      : finalAmount.toFixed(2).replace(/\.?0+$/, '')
  );

  if (currency === 'TRY' || currency === '₺') {
    return `${formattedNum} ₺`;
  }
  if (currency === 'USD' || currency === '$') {
    return `${formattedNum} $`;
  }
  const cleanCode = toLatinDigits(String(currency || '$').trim()) || '$';
  return `${formattedNum} ${cleanCode}`;
}
