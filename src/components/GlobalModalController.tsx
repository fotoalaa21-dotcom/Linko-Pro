import React, { useEffect, useRef } from 'react';

const MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"], [data-modal="true"]';
const CLOSE_BTN_SELECTOR =
  'button[aria-label*="إغلاق"], button[aria-label*="Close"], button[aria-label*="close"], button[aria-label*="Kapat"], button[data-modal-close="true"]';

function getTopModal(): HTMLElement | null {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(MODAL_SELECTOR)).filter(
    (el) => el.offsetParent !== null || window.getComputedStyle(el).position === 'fixed'
  );
  return nodes.length > 0 ? nodes[nodes.length - 1] : null;
}

function triggerCloseOnModal(modal: HTMLElement): boolean {
  const closeBtn = modal.querySelector<HTMLButtonElement>(CLOSE_BTN_SELECTOR);
  if (closeBtn && !closeBtn.disabled) {
    closeBtn.click();
    return true;
  }
  return false;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableInside(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => el.offsetParent !== null || window.getComputedStyle(el).position === 'fixed'
  );
}

/**
 * GlobalModalController
 * - Locks background page scrolling while any dialog/drawer is open.
 * - Traps Tab / Shift+Tab keyboard focus inside the active dialog and restores focus on close.
 * - Closes the topmost modal on Escape key press.
 * - Integrates cleanly with mobile Back button (history popstate) without breaking regular navigation.
 */
export const GlobalModalController: React.FC = () => {
  const hasPushedStateRef = useRef(false);
  const originalOverflowRef = useRef<string>('');
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncModalState = () => {
      const top = getTopModal();
      const isOpen = Boolean(top);

      if (isOpen && !wasOpenRef.current) {
        lastFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        originalOverflowRef.current = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        try {
          if (!window.history.state?.__lpModalGuard) {
            window.history.pushState(
              { ...(window.history.state || {}), __lpModalGuard: true },
              '',
              window.location.href
            );
            hasPushedStateRef.current = true;
          }
        } catch {
          // Ignore sandboxed history errors
        }
        if (top && !top.contains(document.activeElement)) {
          const focusables = getFocusableInside(top);
          focusables[0]?.focus({ preventScroll: true });
        }
      } else if (!isOpen && wasOpenRef.current) {
        document.body.style.overflow = originalOverflowRef.current;
        if (hasPushedStateRef.current && window.history.state?.__lpModalGuard) {
          hasPushedStateRef.current = false;
          try {
            window.history.back();
          } catch {
            // Ignore sandboxed history errors
          }
        }
        const prev = lastFocusedRef.current;
        lastFocusedRef.current = null;
        if (prev && prev.isConnected) {
          prev.focus({ preventScroll: true });
        }
      }

      wasOpenRef.current = isOpen;
    };

    const observer = new MutationObserver(syncModalState);
    observer.observe(document.body, { childList: true, subtree: true });

    const handleKeyDown = (e: KeyboardEvent) => {
      const top = getTopModal();
      if (!top) return;

      if (e.key === 'Escape') {
        if (triggerCloseOnModal(top)) {
          e.stopPropagation();
        }
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusableInside(top);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !top.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !top.contains(active)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    const handlePopState = () => {
      const top = getTopModal();
      if (top) {
        hasPushedStateRef.current = false;
        triggerCloseOnModal(top);
      }
    };

    const handleGlobalImageError = (event: Event) => {
      const img = event.target;
      if (!(img instanceof HTMLImageElement)) return;
      if (img.dataset.lpFallbackApplied === '1') return;
      img.dataset.lpFallbackApplied = '1';
      img.style.objectFit = 'contain';
      img.src = '/assets/brand/linko-pro-icon.svg';
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('error', handleGlobalImageError, true);

    syncModalState();

    return () => {
      observer.disconnect();
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('error', handleGlobalImageError, true);
      if (wasOpenRef.current) {
        document.body.style.overflow = originalOverflowRef.current;
      }
    };
  }, []);

  return null;
};
