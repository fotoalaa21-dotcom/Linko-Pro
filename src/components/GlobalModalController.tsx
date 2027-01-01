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

/**
 * GlobalModalController
 * - Locks background page scrolling while any dialog/drawer is open.
 * - Closes the topmost modal on Escape key press.
 * - Integrates cleanly with mobile Back button (history popstate) without breaking regular navigation.
 */
export const GlobalModalController: React.FC = () => {
  const hasPushedStateRef = useRef(false);
  const originalOverflowRef = useRef<string>('');
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncModalState = () => {
      const top = getTopModal();
      const isOpen = Boolean(top);

      if (isOpen && !wasOpenRef.current) {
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
      }

      wasOpenRef.current = isOpen;
    };

    const observer = new MutationObserver(syncModalState);
    observer.observe(document.body, { childList: true, subtree: true });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const top = getTopModal();
      if (!top) return;
      if (triggerCloseOnModal(top)) {
        e.stopPropagation();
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
