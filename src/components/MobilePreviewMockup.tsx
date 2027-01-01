import React, { useState, useEffect } from 'react';
import { LayoutStyle, TenantProfile } from '../types';
import { THEMES_LIST } from '../data/mockData';
import { IndustryActivityTemplate } from '../data/industryTemplates';
import { NicheBlocks, resolveMatchedTemplate } from './NicheWidgets';
import { BrandIcon } from './BrandIcons';
import { sanitizeMediaUrl, sanitizeHref } from '../utils/urlSecurity';
import { resolveFontFamilyCss } from '../utils/mobileIntegrations';
import { Nfc, Phone, Sparkles, Wifi, Signal, BatteryFull } from 'lucide-react';
import { AppLang } from '../utils/i18n';

interface MobilePreviewMockupProps {
  tenant: TenantProfile;
  lang: AppLang;
  platformTemplates?: IndustryActivityTemplate[];
  servicesGloballyEnabled?: boolean;
  enableNicheWidgets?: boolean;
  heightClass?: string;
}

function getSafeInitials(name: string): string {
  const cleaned = (name || '').replace(/[^\p{L}\p{N}\s]/gu, '').trim();
  if (!cleaned) return 'LP';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
}

function isLightColor(bg: string): boolean {
  const lower = (bg || '').toLowerCase();
  if (lower.includes('#fff') || lower.includes('#f8f') || lower.includes('#f1f') || lower.includes('#f0f') || lower.includes('#fdf')) {
    return true;
  }
  if (lower.startsWith('#') && (lower.length === 7 || lower.length === 4)) {
    const hex = lower.length === 4
      ? lower.slice(1).split('').map((c) => c + c).join('')
      : lower.slice(1);
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return (0.299 * r + 0.587 * g + 0.114 * b) > 155;
    }
  }
  return false;
}

export const MobilePreviewMockup: React.FC<MobilePreviewMockupProps> = ({
  tenant,
  lang,
  platformTemplates,
  enableNicheWidgets = true,
  heightClass = 'h-[560px]',
}) => {
  const isAr = lang === 'ar';
  const matchedTemplate = resolveMatchedTemplate(tenant, platformTemplates);
  const currentTh = THEMES_LIST.find((t) => t.id === tenant.themeId) || THEMES_LIST[0];
  const layout: LayoutStyle = tenant.layoutStyle || 'classic_list';

  const bg =
    tenant.customTheme?.background ||
    (matchedTemplate?.meta?.bgCustom && tenant.templateId === matchedTemplate.id ? matchedTemplate.meta.bgCustom : '') ||
    currentTh.background;
  const textColor =
    tenant.customTheme?.textColor ||
    (matchedTemplate?.meta?.textCustom && tenant.templateId === matchedTemplate.id ? matchedTemplate.meta.textCustom : '') ||
    currentTh.textColor;
  const cardBg =
    tenant.customTheme?.cardBg ||
    (matchedTemplate?.meta?.cardCustom && tenant.templateId === matchedTemplate.id ? matchedTemplate.meta.cardCustom : '') ||
    currentTh.cardBg;
  const cardBorder = tenant.customTheme?.cardBorder || currentTh.cardBorder;
  const accentColor = tenant.customTheme?.accentColor || matchedTemplate?.accentColor || currentTh.accentColor || '#38bdf8';
  const cardRadius = tenant.customTheme?.buttonRadius || currentTh.buttonRadius || 'rounded-full';

  const lightCanvas = isLightColor(bg);

  const useSerif =
    layout === 'serif_editorial' ||
    layout === 'arch_hero' ||
    currentTh.fontFamily === 'serif' ||
    matchedTemplate?.meta?.fontVariant === 'serif';

  const resolvedFont = tenant.fontFamily
    ? resolveFontFamilyCss(tenant.fontFamily)
    : currentTh.fontFamily === 'mono' || matchedTemplate?.meta?.fontVariant === 'mono'
      ? resolveFontFamilyCss('mono')
      : useSerif
        ? resolveFontFamilyCss('amiri')
        : resolveFontFamilyCss('cairo');

  const safeCover = sanitizeMediaUrl(tenant.coverUrl, 'image');
  const safeAvatar = sanitizeMediaUrl(tenant.avatarUrl, 'image');

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [safeAvatar]);

  useEffect(() => {
    setCoverFailed(false);
  }, [safeCover]);

  const activeLinks = tenant.links.filter((l) => l.isActive);
  const showCompanyFooter = tenant.plan === 'free' || !tenant.hideBranding;

  const socialPlatforms =
    tenant.socialRow && tenant.socialRow.length > 0
      ? tenant.socialRow
      : Array.from(new Set(activeLinks.map((l) => l.platformKey))).slice(0, 5);

  const avatarInitials = getSafeInitials(tenant.displayName);
  const showAvatarImage = Boolean(safeAvatar) && !avatarFailed;
  const showCoverImage = Boolean(safeCover) && !coverFailed;

  const hasCustomCardBg = Boolean(tenant.customTheme?.cardBg);
  const isButtonPillStyle = layout === 'classic_list' || layout === 'glass_cards';

  return (
    <div className="relative w-full max-w-[318px] mx-auto select-none">
      {/* Side Hardware Buttons (Left: Action + Volume) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[96px] w-[3px] h-5 rounded-l-sm bg-zinc-700 shadow-inner"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[130px] w-[3px] h-10 rounded-l-sm bg-zinc-700 shadow-inner"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-[2.5px] top-[178px] w-[3px] h-10 rounded-l-sm bg-zinc-700 shadow-inner"
      />
      {/* Side Hardware Button (Right: Power) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-[2.5px] top-[148px] w-[3px] h-14 rounded-r-sm bg-zinc-700 shadow-inner"
      />

      {/* Titanium Outer Bezel */}
      <div className="mobile-preview-frame w-full rounded-[48px] p-[10px] bg-gradient-to-b from-zinc-700 via-zinc-900 to-zinc-800 shadow-[0_28px_60px_-15px_rgba(15,23,42,0.55)] ring-1 ring-white/20">
        {/* Inner Black Glass Edge */}
        <div className="rounded-[39px] p-[2px] bg-black overflow-hidden relative">
          {/* Realistic Scrollable Screen */}
          <div
            className={`rounded-[37px] overflow-hidden ${heightClass} flex flex-col overflow-y-auto transition-all duration-300 relative`}
            style={{
              background: bg,
              color: textColor,
              fontFamily: resolvedFont,
            }}
          >
            {/* Sticky iOS Status Bar + Dynamic Island */}
            <div
              className="sticky top-0 inset-x-0 z-30 h-[36px] px-5 flex items-center justify-between pointer-events-none shrink-0"
              aria-hidden="true"
              style={{
                background: 'linear-gradient(180deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 100%)',
                color: '#ffffff',
              }}
            >
              <span className="text-[11px] font-bold tracking-tight drop-shadow-xs" dir="ltr">
                9:41
              </span>
              {/* Dynamic Island */}
              <div className="w-[82px] h-[22px] bg-black rounded-full flex items-center justify-end px-2 shadow-inner ring-1 ring-white/10">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-900 border border-zinc-700/80 flex items-center justify-center">
                  <span className="w-1 h-1 rounded-full bg-sky-400/50" />
                </span>
              </div>
              <div className="flex items-center gap-1 drop-shadow-xs" dir="ltr">
                <Signal className="w-3 h-3" />
                <Wifi className="w-3 h-3" />
                <BatteryFull className="w-4 h-3.5" />
              </div>
            </div>

        {/* Cover Photo Banner (pulled cleanly under the status bar) */}
        <div
          className={`${layout === 'retro_neon' || layout === 'full_cover_hero' ? 'h-36' : 'h-32'} -mt-[36px] relative shrink-0 overflow-hidden`}
          style={{
            background: `linear-gradient(135deg, ${accentColor}55 0%, ${lightCanvas ? '#e2e8f0' : '#0f172a'} 100%)`,
          }}
        >
          {showCoverImage && (
            <img
              src={safeCover}
              alt=""
              width={320}
              height={120}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className={`w-full h-full object-cover ${layout === 'masonry_gallery' ? 'grayscale contrast-125' : ''}`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-black/25" />
        </div>

        {/* Overlapping Circular Avatar & Profile Identity */}
        <div className="px-4 relative -mt-11 text-center shrink-0 z-10">
          <div
            className={`w-[84px] h-[84px] rounded-full mx-auto overflow-hidden shadow-lg flex items-center justify-center ${
              layout === 'retro_neon'
                ? 'ring-2 ring-fuchsia-400 shadow-[0_0_16px_rgba(232,121,249,0.55)]'
                : 'ring-4'
            }`}
            style={{
              backgroundColor: accentColor,
              borderColor: lightCanvas ? '#ffffff' : '#0f172a',
              boxShadow: '0 8px 20px -4px rgba(0, 0, 0, 0.45)',
              color: isLightColor(accentColor) ? '#0f172a' : '#ffffff',
            }}
          >
            {showAvatarImage ? (
              <img
                src={safeAvatar}
                alt={tenant.displayName}
                width={84}
                height={84}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className={`w-full h-full object-cover ${layout === 'masonry_gallery' ? 'grayscale' : ''}`}
              />
            ) : (
              <span className="text-xl font-black tracking-wide select-none">
                {avatarInitials}
              </span>
            )}
          </div>

          <h4 className="font-extrabold text-[15px] leading-snug mt-3 px-2" style={{ color: textColor }}>
            {tenant.displayName}
          </h4>

          {(tenant.tagline || tenant.bio) && (
            <p className="text-[11px] opacity-80 leading-relaxed mt-1 line-clamp-2 px-2">
              {tenant.tagline || tenant.bio}
            </p>
          )}
        </div>

        {/* Optional Niche Visual Blocks */}
        <div className="px-4 pt-4 pb-3 flex-1 flex flex-col">
          {enableNicheWidgets !== false && (
            <div className="mb-3">
              <NicheBlocks
                tenant={tenant}
                template={matchedTemplate}
                lang={lang}
                compact
                cardBg={cardBg}
                cardBorder={cardBorder}
                textColor={textColor}
                accentColor={accentColor}
              />
            </div>
          )}

          {/* Smart Links List / Grid */}
          <div
            className={
              layout === 'bento_grid'
                ? 'grid grid-cols-2 gap-2.5'
                : layout === 'serif_editorial'
                  ? 'divide-y divide-current/15 border-y border-current/15'
                  : 'space-y-2.5'
            }
          >
            {activeLinks.length === 0 ? (
              <div
                className="p-4 rounded-2xl text-center text-[11px] opacity-65 border border-dashed"
                style={{ borderColor: lightCanvas ? 'rgba(15,23,42,0.2)' : 'rgba(255,255,255,0.2)' }}
              >
                {isAr ? 'أضف روابطك لتظهر هنا مباشرة' : 'Add links to preview them live'}
              </div>
            ) : (
              activeLinks.map((l) => {
                const isBento = layout === 'bento_grid';
                const isEditorial = layout === 'serif_editorial';
                const isMasonry = layout === 'masonry_gallery';
                const isRetro = layout === 'retro_neon';
                const safeLinkHref = sanitizeHref(l.url, true);

                const useAccentFill = isButtonPillStyle && !hasCustomCardBg && !isMasonry && !isEditorial && !isRetro;
                const buttonBg = isEditorial
                  ? 'transparent'
                  : isMasonry
                    ? '#ffffff'
                    : useAccentFill
                      ? accentColor
                      : cardBg;

                const buttonTextColor = isEditorial
                  ? textColor
                  : isMasonry
                    ? '#09090b'
                    : useAccentFill
                      ? isLightColor(accentColor)
                        ? '#0f172a'
                        : '#ffffff'
                      : textColor;

                const effectiveRadius = isMasonry
                  ? 'rounded-none'
                  : isButtonPillStyle
                    ? tenant.customTheme?.buttonRadius || 'rounded-full'
                    : cardRadius;

                return (
                  <a
                    key={l.id}
                    href={safeLinkHref !== '#' ? safeLinkHref : undefined}
                    target={safeLinkHref !== '#' ? '_blank' : undefined}
                    rel={safeLinkHref !== '#' ? 'noopener noreferrer' : undefined}
                    onClick={(e) => {
                      if (safeLinkHref === '#') e.preventDefault();
                    }}
                    className={`group flex transition-transform duration-150 hover:scale-[1.015] active:scale-[0.99] ${
                      isBento
                        ? `${effectiveRadius} p-3 flex-col items-start justify-between min-h-[76px]`
                        : isEditorial
                          ? 'py-2.5 px-1 items-center justify-between'
                          : isMasonry
                            ? 'px-3 py-2.5 rounded-none border-2 border-zinc-900 items-center justify-between'
                            : `${effectiveRadius} px-3.5 py-2.5 items-center justify-between gap-2.5`
                    } text-[11px] font-bold shadow-sm`}
                    style={{
                      background: buttonBg,
                      color: buttonTextColor,
                      border: isEditorial
                        ? undefined
                        : isMasonry
                          ? undefined
                          : isRetro
                            ? `1px solid ${l.color || accentColor}`
                            : useAccentFill
                              ? '1px solid rgba(255,255,255,0.14)'
                              : cardBorder,
                      boxShadow:
                        layout === 'neon_glow'
                          ? `0 0 14px ${l.color || accentColor}40`
                          : isRetro
                            ? `0 0 14px ${l.color || accentColor}48`
                            : undefined,
                    }}
                  >
                    {isBento ? (
                      <>
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: isLightColor(buttonBg) ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.16)',
                            color: buttonTextColor,
                          }}
                        >
                          <BrandIcon platform={l.platformKey} className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-bold truncate w-full text-[10px] mt-1.5">{l.title}</span>
                      </>
                    ) : (
                      <>
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: useAccentFill
                              ? 'rgba(0,0,0,0.12)'
                              : isLightColor(buttonBg)
                                ? 'rgba(15,23,42,0.08)'
                                : 'rgba(255,255,255,0.14)',
                            color: useAccentFill ? buttonTextColor : l.color || buttonTextColor,
                          }}
                        >
                          <BrandIcon platform={l.platformKey} className="w-3.5 h-3.5" />
                        </span>
                        <span className="flex-1 text-center font-extrabold truncate text-[11px]">
                          {l.title}
                        </span>
                        <span className="w-7 h-7 shrink-0" aria-hidden="true" />
                      </>
                    )}
                  </a>
                );
              })
            )}
          </div>

          {/* Bottom Social Icon Row (Divider + Circular Icons) */}
          {socialPlatforms.length > 0 && (
            <div className="mt-5 pt-4 border-t border-current/12 flex items-center justify-center gap-2.5 flex-wrap">
              {socialPlatforms.map((platform) => (
                <span
                  key={platform}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-transform hover:scale-105"
                  style={{
                    backgroundColor: lightCanvas ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)',
                    color: accentColor,
                    border: lightCanvas ? '1px solid rgba(15,23,42,0.08)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <BrandIcon platform={platform} className="w-3.5 h-3.5" />
                </span>
              ))}
            </div>
          )}

          {/* Quick Contact Strip */}
          {tenant.enableVCard && tenant.contactInfo.phone && (
            <div className="mt-3 flex items-center justify-center">
              <span
                className="inline-flex items-center gap-1.5 text-[10px] font-bold opacity-70"
                style={{ color: textColor }}
              >
                <Phone className="w-3 h-3" />
                <span dir="ltr">{tenant.contactInfo.phone}</span>
              </span>
            </div>
          )}
        </div>

        {/* Optional Platform Branding Footer */}
        {showCompanyFooter && (
          <div
            className="px-3.5 py-2.5 border-t border-current/10 flex items-center justify-between gap-2 mt-auto shrink-0"
            style={{
              backgroundColor: lightCanvas ? 'rgba(15,23,42,0.04)' : 'rgba(0,0,0,0.22)',
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-4 h-4 rounded flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: accentColor,
                  color: isLightColor(accentColor) ? '#0f172a' : '#ffffff',
                }}
              >
                <Sparkles className="w-2.5 h-2.5" />
              </span>
              <span className="text-[9px] font-bold truncate opacity-75">Linko Pro</span>
            </div>
            <span className="text-[9px] font-bold opacity-70 flex items-center gap-1 shrink-0">
              <Nfc className="w-3 h-3" />
              <span>{isAr ? 'أنشئ صفحتك' : 'Create Yours'}</span>
            </span>
          </div>
        )}
            {/* Bottom iOS Home Indicator */}
            <div className="py-2 flex items-center justify-center pointer-events-none shrink-0" aria-hidden="true">
              <span
                className="w-28 h-1 rounded-full opacity-35"
                style={{ backgroundColor: lightCanvas ? '#0f172a' : '#ffffff' }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
