import React, { useState } from 'react';
import {
  Sparkles,
  LogIn,
  HelpCircle,
  CreditCard,
  Zap,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { AppLang, pickLang } from '../utils/i18n';
import { formatBrandDisplayName, splitBrandWordmark } from '../utils/brandName';
import { LangSwitcher } from './LangSwitcher';
import { LinkoBrandMark } from './LinkoBrandMark';

export type PublicRootView = 'landing' | 'login' | 'preview';

interface NavbarProps {
  currentView: PublicRootView;
  setCurrentView: (view: PublicRootView) => void;
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  siteName?: string;
  brandLogoUrl?: string;
  brandIconUrl?: string;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onOpenLogin: () => void;
  onOpenRegister: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  lang,
  setLang,
  siteName,
  brandLogoUrl,
  brandIconUrl,
  theme = 'light',
  onToggleTheme,
  onOpenLogin,
  onOpenRegister,
}) => {
  const isAr = lang === 'ar';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const effectiveLogo = !logoFailed ? brandLogoUrl || brandIconUrl || '' : '';
  const displaySiteName = formatBrandDisplayName(siteName);
  const wordmark = splitBrandWordmark(siteName);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (currentView !== 'landing') {
      setCurrentView('landing');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-pink-100/80 dark:border-slate-800 bg-white/95 dark:bg-slate-950/90 backdrop-blur-xl transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark (supports uploaded official logo from Master Admin settings) */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setCurrentView('landing');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 cursor-pointer group shrink-0 text-start"
        >
          {effectiveLogo ? (
            <img
              src={effectiveLogo}
              alt={displaySiteName}
              width={140}
              height={40}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setLogoFailed(true)}
              className="h-10 w-auto max-w-[140px] object-contain rounded-xl"
            />
          ) : (
            <LinkoBrandMark
              alt={displaySiteName}
              className="w-10 h-10 shrink-0 drop-shadow-xs group-hover:scale-[1.03] transition-transform"
            />
          )}
          <div className="flex flex-col">
            <span className="inline-flex items-center gap-1.5 font-['Outfit','Cairo',sans-serif] font-black text-base sm:text-lg tracking-tight text-slate-900 dark:text-white leading-tight whitespace-nowrap">
              <span>{wordmark.main}</span>
              {wordmark.highlight && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-gradient-to-r from-[#DB2777] to-[#F97316] text-white text-[10px] font-extrabold tracking-wider uppercase leading-none shadow-2xs">
                  {wordmark.highlight}
                </span>
              )}
            </span>
          </div>
        </button>

        {/* Public Navigation Links */}
        <nav className="hidden lg:flex items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setCurrentView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentView === 'landing'
                ? 'text-pink-700 dark:text-pink-400 font-bold bg-pink-50 dark:bg-pink-500/10'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            {pickLang(lang, 'كيف يعمل', 'How It Works', 'Nasıl Çalışır')}
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('products')}
            className="px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            {pickLang(lang, 'المنتجات الذكية', 'Smart Products', 'Akıllı Ürünler')}
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('templates')}
            className="px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            {pickLang(lang, 'صفحات جاهزة', 'Ready Pages', 'Hazır Sayfalar')}
          </button>

          <button
            type="button"
            onClick={() => scrollToSection('pricing')}
            className="px-3.5 py-2 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            {pickLang(lang, 'الأسعار', 'Pricing', 'Paketler')}
          </button>
        </nav>

        {/* Actions: Theme + Language Switch + Sign In + Start Trial */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? (isAr ? 'الوضع الفاتح' : 'Light mode') : (isAr ? 'الوضع الداكن' : 'Dark mode')}
              title={theme === 'dark' ? (isAr ? 'الوضع الفاتح' : 'Light mode') : (isAr ? 'الوضع الداكن' : 'Dark mode')}
              className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 hover:bg-pink-50/70 dark:hover:bg-slate-800 border border-pink-100 dark:border-slate-700 text-slate-700 dark:text-amber-400 flex items-center justify-center transition cursor-pointer shrink-0 shadow-xs"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <LangSwitcher lang={lang} setLang={setLang} />

          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenLogin}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-pink-700 dark:hover:text-pink-400 bg-white dark:bg-slate-900 hover:bg-pink-50 dark:hover:bg-pink-500/10 border border-pink-100 dark:border-slate-700 hover:border-pink-200 dark:hover:border-pink-500/40 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{pickLang(lang, 'تسجيل الدخول', 'Sign In', 'Giriş Yap')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenRegister}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 shadow-sm transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>{pickLang(lang, 'إنشاء حساب / تجربة', 'Create Account / Trial', 'Ücretsiz Dene')}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-pink-50/70 dark:hover:bg-slate-800 border border-pink-100 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer shadow-xs"
            aria-label={isAr ? 'القائمة' : 'Menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Collapsible Public Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2 shadow-lg">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setCurrentView('landing');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-pink-50 dark:hover:bg-pink-500/10 hover:text-pink-700 flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-pink-600" />
            <span>{pickLang(lang, 'الرئيسية', 'Home', 'Ana Sayfa')}</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('how-it-works')}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-pink-50 dark:hover:bg-pink-500/10 hover:text-pink-700 flex items-center gap-2 cursor-pointer"
          >
            <Zap className="w-4 h-4 text-pink-600" />
            <span>{pickLang(lang, 'كيف يعمل', 'How It Works', 'Nasıl Çalışır')}</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('products')}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-pink-50 dark:hover:bg-pink-500/10 hover:text-pink-700 flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-rose-500" />
            <span>{pickLang(lang, 'المنتجات الذكية', 'Smart Products', 'Akıllı Ürünler')}</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('templates')}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-pink-50 dark:hover:bg-pink-500/10 hover:text-pink-700 flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-orange-500" />
            <span>{pickLang(lang, 'صفحات جاهزة', 'Ready Pages', 'Hazır Sayfalar')}</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('pricing')}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-pink-50 dark:hover:bg-pink-500/10 hover:text-pink-700 flex items-center gap-2 cursor-pointer"
          >
            <CreditCard className="w-4 h-4 text-pink-600" />
            <span>{pickLang(lang, 'الأسعار', 'Pricing', 'Paketler')}</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('faq')}
            className="w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-pink-50 dark:hover:bg-pink-500/10 hover:text-pink-700 flex items-center gap-2 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-pink-600" />
            <span>{pickLang(lang, 'الأسئلة الشائعة', 'FAQ', 'SSS')}</span>
          </button>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 sm:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenLogin();
              }}
              className="py-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{pickLang(lang, 'تسجيل الدخول', 'Sign In', 'Giriş Yap')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenRegister();
              }}
              className="py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 cursor-pointer"
            >
              {pickLang(lang, 'إنشاء حساب / تجربة', 'Start Trial', 'Ücretsiz Dene')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
