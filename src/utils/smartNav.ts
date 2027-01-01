import type React from 'react';
import { useEffect } from 'react';

export type NavOpenMode = 'same_tab' | 'new_tab';

export const NAV_OPEN_MODE_STORAGE_KEY = 'linkinpro_nav_open_mode';

const SENSITIVE_QUERY_KEYS = new Set([
  'token',
  'access_token',
  'id_token',
  'auth',
  'code',
  'sso_code',
  'password',
  'pass',
  'secret',
  'apikey',
  'api_key',
  'session',
  'sid',
  'email',
  'phone',
]);

export function getNavOpenMode(): NavOpenMode {
  if (typeof window === 'undefined') return 'same_tab';
  try {
    const raw = window.localStorage.getItem(NAV_OPEN_MODE_STORAGE_KEY);
    return raw === 'new_tab' ? 'new_tab' : 'same_tab';
  } catch {
    return 'same_tab';
  }
}

export function saveNavOpenMode(mode: NavOpenMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NAV_OPEN_MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function buildSanitizedParams(baseSearch?: string): URLSearchParams {
  const source =
    baseSearch !== undefined
      ? baseSearch
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  const params = new URLSearchParams(source);
  const toDelete: string[] = [];
  params.forEach((_val, key) => {
    if (SENSITIVE_QUERY_KEYS.has(key.toLowerCase())) {
      toDelete.push(key);
    }
  });
  for (const key of toDelete) {
    params.delete(key);
  }
  return params;
}

/**
 * Builds a clean relative URL (`?tab=...`) preserving non-sensitive context params
 * (such as `tenantId` or `slug`) while stripping any sensitive query keys.
 */
export function buildTabUrl(tabId: string, baseSearch?: string): string {
  const cleanTab = tabId.replace(/[^a-zA-Z0-9_-]/g, '');
  const params = buildSanitizedParams(baseSearch);
  if (cleanTab) {
    params.set('tab', cleanTab);
  } else {
    params.delete('tab');
  }
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function readTabFromSearch<T extends string>(
  allowedTabs: readonly T[],
  search?: string
): T | null {
  const source =
    search !== undefined
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (!source) return null;
  const raw = new URLSearchParams(source).get('tab') || '';
  return (allowedTabs as readonly string[]).includes(raw) ? (raw as T) : null;
}

export function syncTabToHistory(tabId: string, replace = false): void {
  if (typeof window === 'undefined' || !window.history) return;
  const nextUrl = buildTabUrl(tabId);
  const currentUrl = `${window.location.pathname}${window.location.search}`;
  if (nextUrl === currentUrl) return;
  try {
    if (replace) {
      window.history.replaceState({ tab: tabId }, '', nextUrl);
    } else {
      window.history.pushState({ tab: tabId }, '', nextUrl);
    }
  } catch {
    // ignore restricted history API environments
  }
}

export function isModifiedLinkClick(event: React.MouseEvent<HTMLElement>): boolean {
  return Boolean(
    event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
  );
}

/**
 * Handles navigation clicks on real `<a href="?tab=...">` links:
 * - Modified clicks (Ctrl/Cmd/Shift/Alt/Middle-click) -> native browser new tab.
 * - Explicit `new_tab` user preference -> native `target="_blank" rel="noopener noreferrer"`.
 * - Normal left-click in `same_tab` mode -> instant SPA tab switch + history pushState.
 */
export function handleSmartTabLinkClick(
  event: React.MouseEvent<HTMLAnchorElement>,
  tabId: string,
  navOpenMode: NavOpenMode,
  onSwitchInPlace: () => void
): void {
  if (isModifiedLinkClick(event)) return;
  if (navOpenMode === 'new_tab') return;
  event.preventDefault();
  onSwitchInPlace();
  syncTabToHistory(tabId);
}

/**
 * Opens an independent internal/external page safely in a new tab using `noopener,noreferrer`.
 * Avoids `window.open` so it behaves consistently and never leaks `window.opener`.
 */
export function openSafeNewTab(href: string): void {
  if (typeof document === 'undefined') return;
  const trimmed = href.trim();
  if (!trimmed) return;
  const lower = trimmed.toLowerCase();
  if (
    !trimmed.startsWith('/') &&
    !lower.startsWith('https://') &&
    !lower.startsWith('http://')
  ) {
    return;
  }
  const anchor = document.createElement('a');
  anchor.href = trimmed;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

/**
 * Registers a `beforeunload` confirmation only when `isDirty` is true.
 */
export function useUnsavedChangesWarning(isDirty: boolean, message: string): void {
  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = message;
      return message;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty, message]);
}
