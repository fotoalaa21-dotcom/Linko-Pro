import { useEffect, useRef, useState } from 'react';
import { AppLang } from './i18n';
import { sanitizeSlug } from './urlSecurity';
import { performSsoCodeSignIn } from './mainSiteSync';

export function useDocumentLanguageSync(lang: AppLang): void {
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);
}

export function useAuthReadyTimeout(isWaiting: boolean, timeoutMs = 6000): boolean {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!isWaiting) {
      setTimedOut(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, timeoutMs);
    return () => window.clearTimeout(timer);
  }, [isWaiting, timeoutMs]);

  return timedOut;
}

export function useSsoCodeExchange(): {
  ssoState: 'idle' | 'verifying' | 'error';
  ssoError: string;
  setSsoState: React.Dispatch<React.SetStateAction<'idle' | 'verifying' | 'error'>>;
} {
  const [initialSsoPayload] = useState<{ code: string; slug?: string } | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const code = (params.get('sso_code') || '').trim();
    if (!code) return null;
    const slug = sanitizeSlug(params.get('slug') || '', '');
    return { code, ...(slug ? { slug } : {}) };
  });

  const [ssoState, setSsoState] = useState<'idle' | 'verifying' | 'error'>(() =>
    initialSsoPayload ? 'verifying' : 'idle'
  );
  const [ssoError, setSsoError] = useState<string>('');
  const ssoExchangeStartedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!initialSsoPayload) return;
    try {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.has('sso_code')) {
        currentUrl.searchParams.delete('sso_code');
        const nextSearch = currentUrl.searchParams.toString();
        window.history.replaceState(
          null,
          '',
          `${currentUrl.pathname}${nextSearch ? `?${nextSearch}` : ''}${currentUrl.hash}`
        );
      }
    } catch {
      // ignore history errors
    }
    if (ssoExchangeStartedRef.current) return;
    ssoExchangeStartedRef.current = true;

    void (async () => {
      try {
        const res = await performSsoCodeSignIn(initialSsoPayload.code, initialSsoPayload.slug);
        if (!res.ok) {
          setSsoError(res.error || '');
          setSsoState('error');
          return;
        }
        setSsoState('idle');
      } catch {
        setSsoError('');
        setSsoState('error');
      }
    })();
  }, [initialSsoPayload]);

  return { ssoState, ssoError, setSsoState };
}
