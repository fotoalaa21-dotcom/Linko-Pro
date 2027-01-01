import React, { useState, useRef, useEffect } from 'react';
import { Languages, Check } from 'lucide-react';
import {
  APP_LANGUAGES,
  AppLang,
  INTERFACE_LANGUAGES,
  InterfaceLangCode,
  resolveAppLangFromInterfaceLang,
} from '../utils/i18n';

interface LangSwitcherProps {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  variant?: 'light' | 'dark';
  showLabel?: boolean;
  /** Optional restricted list of languages configured by the page owner */
  allowedCodes?: InterfaceLangCode[];
  selectedCode?: InterfaceLangCode;
  onSelectCode?: (code: InterfaceLangCode) => void;
}

export const LangSwitcher: React.FC<LangSwitcherProps> = ({
  lang,
  setLang,
  variant = 'light',
  showLabel = false,
  allowedCodes,
  selectedCode,
  onSelectCode,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDark = variant === 'dark';

  const options =
    allowedCodes && allowedCodes.length > 0
      ? INTERFACE_LANGUAGES.filter((item) => allowedCodes.includes(item.code))
      : APP_LANGUAGES.map((item) => ({
          code: item.id as InterfaceLangCode,
          nativeLabel: item.nativeLabel,
          short: item.short,
          appLang: item.id,
        }));

  const activeCode: InterfaceLangCode = selectedCode || lang;
  const currentOption =
    options.find((item) => item.code === activeCode) ||
    INTERFACE_LANGUAGES.find((item) => item.code === activeCode) ||
    options[0];

  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  if (options.length <= 1) {
    return null;
  }

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Change language (${currentOption.nativeLabel})`}
        title={currentOption.nativeLabel}
        className={`h-9 inline-flex items-center justify-center gap-1.5 ${
          showLabel ? 'px-3' : 'w-9'
        } rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500/40 ${
          isDark
            ? 'bg-slate-900/80 hover:bg-slate-800 border-white/15 text-slate-100 backdrop-blur-md shadow-sm'
            : 'bg-white hover:bg-pink-50/70 border-pink-100 hover:border-pink-200 text-slate-700 shadow-xs'
        }`}
      >
        <Languages className={`w-[18px] h-[18px] shrink-0 ${isDark ? 'text-slate-100' : 'text-slate-700'}`} />
        {showLabel && (
          <span>
            {'short' in currentOption ? currentOption.short : currentOption.nativeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Available languages"
          className={`absolute top-full mt-1.5 end-0 min-w-[164px] max-h-72 overflow-y-auto rounded-2xl border p-1.5 shadow-xl z-50 transition-all ${
            isDark
              ? 'bg-slate-900/95 backdrop-blur-md border-slate-700 text-slate-100'
              : 'bg-white border-slate-200 text-slate-900'
          }`}
        >
          {options.map((item) => {
            const active = activeCode === item.code;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  if (onSelectCode) {
                    onSelectCode(item.code);
                  }
                  setLang(resolveAppLangFromInterfaceLang(item.code));
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  active
                    ? isDark
                      ? 'bg-pink-500/20 text-pink-300'
                      : 'bg-pink-50 text-pink-700'
                    : isDark
                      ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <span>{item.nativeLabel}</span>
                </span>
                {active && (
                  <Check className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-pink-400' : 'text-pink-700'}`} />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
