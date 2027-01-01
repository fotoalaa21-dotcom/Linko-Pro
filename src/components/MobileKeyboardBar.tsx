import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Check } from 'lucide-react';
import { AppLang, pickLang } from '../utils/i18n';

const FOCUSABLE_FIELD_SELECTOR =
  'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="color"]):not([type="range"]):not([type="file"]):not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly]), select:not([disabled])';

function isVisibleField(el: HTMLElement): boolean {
  if (el.offsetParent === null) return false;
  const style = window.getComputedStyle(el);
  return style.visibility !== 'hidden' && style.display !== 'none';
}

function getFocusableFields(): HTMLElement[] {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>(FOCUSABLE_FIELD_SELECTOR));
  return nodes.filter(isVisibleField);
}

/**
 * Automatically sets sensible inputMode / enterKeyHint attributes when missing
 * so mobile keyboards show the optimal keypad.
 */
function enhanceFieldKeyboardHints(el: HTMLElement): void {
  if (!(el instanceof HTMLInputElement)) return;
  const type = (el.type || 'text').toLowerCase();
  if (!el.getAttribute('inputmode')) {
    if (type === 'tel') el.setAttribute('inputmode', 'tel');
    else if (type === 'email') el.setAttribute('inputmode', 'email');
    else if (type === 'url') el.setAttribute('inputmode', 'url');
    else if (type === 'number') el.setAttribute('inputmode', 'decimal');
    else if (type === 'search') el.setAttribute('inputmode', 'search');
  }
  if (!el.getAttribute('enterkeyhint')) {
    if (type === 'search') el.setAttribute('enterkeyhint', 'search');
    else el.setAttribute('enterkeyhint', 'next');
  }
}

/**
 * MobileKeyboardBar (md:hidden)
 * Floats cleanly above the on-screen mobile keyboard with Prev / Next / Done controls
 * and an active field counter (e.g., 2 / 6).
 */
export const MobileKeyboardBar: React.FC = () => {
  const [activeEl, setActiveEl] = useState<HTMLElement | null>(null);
  const [fieldIndex, setFieldIndex] = useState(0);
  const [fieldTotal, setFieldTotal] = useState(0);
  const [bottomOffset, setBottomOffset] = useState(0);
  const [lang, setLang] = useState<AppLang>('ar');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncLang = () => {
      const htmlLang = (document.documentElement.lang || '').toLowerCase();
      if (htmlLang.startsWith('tr')) setLang('tr');
      else if (htmlLang.startsWith('en')) setLang('en');
      else setLang('ar');
    };

    const updateViewportOffset = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setBottomOffset(0);
        return;
      }
      const keyboardHeight = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setBottomOffset(keyboardHeight);
    };

    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.matches?.(FOCUSABLE_FIELD_SELECTOR)) return;
      if (window.innerWidth >= 768) return;
      syncLang();
      enhanceFieldKeyboardHints(target);
      const fields = getFocusableFields();
      const idx = fields.indexOf(target);
      setActiveEl(target);
      setFieldIndex(idx >= 0 ? idx + 1 : 1);
      setFieldTotal(Math.max(fields.length, 1));
      updateViewportOffset();
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        const next = document.activeElement as HTMLElement | null;
        if (!next || !next.matches?.(FOCUSABLE_FIELD_SELECTOR)) {
          setActiveEl(null);
        }
      }, 80);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    window.visualViewport?.addEventListener('resize', updateViewportOffset);
    window.visualViewport?.addEventListener('scroll', updateViewportOffset);

    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.visualViewport?.removeEventListener('resize', updateViewportOffset);
      window.visualViewport?.removeEventListener('scroll', updateViewportOffset);
    };
  }, []);

  if (!activeEl) return null;

  const moveFocus = (delta: number) => {
    const fields = getFocusableFields();
    if (fields.length === 0) return;
    const currentIdx = fields.indexOf(activeEl);
    const nextIdx = (currentIdx + delta + fields.length) % fields.length;
    const nextEl = fields[nextIdx];
    if (nextEl) {
      enhanceFieldKeyboardHints(nextEl);
      nextEl.focus({ preventScroll: false });
      nextEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setActiveEl(nextEl);
      setFieldIndex(nextIdx + 1);
      setFieldTotal(fields.length);
    }
  };

  const handleDone = () => {
    activeEl.blur();
    setActiveEl(null);
  };

  return (
    <div
      className="md:hidden fixed inset-x-0 z-[95] bg-slate-900/95 backdrop-blur-md text-white border-t border-slate-700/80 px-3 py-2 flex items-center justify-between gap-2 shadow-2xl"
      style={{
        bottom: `${bottomOffset}px`,
        paddingBottom: bottomOffset > 0 ? '0.5rem' : 'calc(0.5rem + env(safe-area-inset-bottom, 0px))',
      }}
      role="toolbar"
      aria-label={pickLang(lang, 'شريط التنقل بين الحقول', 'Form field navigation', 'Form alanları gezinme çubuğu')}
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => moveFocus(-1)}
          aria-label={pickLang(lang, 'الحقل السابق', 'Previous field', 'Önceki alan')}
          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
        >
          <ChevronUp className="w-3.5 h-3.5" />
          <span>{pickLang(lang, 'السابق', 'Prev', 'Önceki')}</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => moveFocus(1)}
          aria-label={pickLang(lang, 'الحقل التالي', 'Next field', 'Sonraki alan')}
          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
        >
          <ChevronDown className="w-3.5 h-3.5" />
          <span>{pickLang(lang, 'التالي', 'Next', 'Sonraki')}</span>
        </button>
      </div>

      <span className="text-[11px] font-mono font-bold text-slate-300 tabular-nums" dir="ltr">
        {fieldIndex} / {fieldTotal}
      </span>

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleDone}
        className="px-3.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer active:scale-95"
      >
        <Check className="w-3.5 h-3.5" />
        <span>{pickLang(lang, 'تم', 'Done', 'Bitti')}</span>
      </button>
    </div>
  );
};
