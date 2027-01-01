import { InterfaceLangCode } from './i18n';

/**
 * Local browser cache / offline fallback for public page settings.
 * Canonical source of truth is stored on Firestore `public_profiles/{slug}`.
 */
export interface PersistedPageSettings {
  enablePageSearch?: boolean;
  showDesktopQr?: boolean;
  faviconUrl?: string;
  enablePwaInstall?: boolean;
  category?: string;
  publicDefaultLang?: InterfaceLangCode;
  publicAdditionalLangs?: InterfaceLangCode[];
  showPublicLangSwitcher?: boolean;
}

export function getPageSettingsStorageKey(slug: string): string {
  return `linkin_page_settings_v1_${slug}`;
}

export function readPersistedPageSettings(slug: string): PersistedPageSettings {
  if (typeof window === 'undefined' || !slug) return {};
  try {
    const raw = window.localStorage.getItem(getPageSettingsStorageKey(slug));
    if (!raw) return {};
    return JSON.parse(raw) as PersistedPageSettings;
  } catch {
    return {};
  }
}

export function savePersistedPageSettings(slug: string, settings: PersistedPageSettings): void {
  if (typeof window === 'undefined' || !slug) return;
  try {
    const existing = readPersistedPageSettings(slug);
    window.localStorage.setItem(
      getPageSettingsStorageKey(slug),
      JSON.stringify({ ...existing, ...settings })
    );
  } catch {
    // Ignore storage quota errors
  }
}
