import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IndustryActivityTemplate } from '../data/industryTemplates';
import { THEMES_LIST } from '../data/mockData';
import { AppLang } from '../utils/i18n';
import { buildTenantProfileFromTemplate } from '../utils/templatePreview';
import { PublicProfile } from './PublicProfile';

interface ScaledTemplatePhoneProps {
  template: IndustryActivityTemplate;
  allTemplates?: IndustryActivityTemplate[];
  lang: AppLang;
  screenWidth: number;
  screenHeight: number;
  lazy?: boolean;
}

const VIRTUAL_PHONE_WIDTH = 360;

export const ScaledTemplatePhone: React.FC<ScaledTemplatePhoneProps> = ({
  template,
  allTemplates = [],
  lang,
  screenWidth,
  screenHeight,
  lazy = false,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(!lazy);

  const matchedTheme = THEMES_LIST.find((t) => t.id === template.themeId) || THEMES_LIST[0];
  const fallbackBg = template.meta?.bgCustom || matchedTheme.background;

  const previewTenant = useMemo(() => {
    const built = buildTenantProfileFromTemplate(template);
    return {
      ...built,
      enableAnimations: false,
      enableWebShare: false,
    };
  }, [template]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    el.setAttribute('inert', '');
  }, []);

  useEffect(() => {
    if (!lazy) return;
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '450px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [lazy]);

  const scale = screenWidth / VIRTUAL_PHONE_WIDTH;
  const virtualHeight = Math.ceil(screenHeight / scale);

  return (
    <div
      ref={hostRef}
      dir="ltr"
      aria-hidden="true"
      className="relative overflow-hidden select-none pointer-events-none"
      style={{
        width: `${screenWidth}px`,
        height: `${screenHeight}px`,
        background: fallbackBg,
      }}
    >
      {inView ? (
        <div
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          style={{
            width: `${VIRTUAL_PHONE_WIDTH}px`,
            height: `${virtualHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="overflow-hidden"
        >
          <PublicProfile
            tenant={previewTenant}
            lang={lang}
            showBackButton={false}
            enableCustomerInquiry={false}
            enableNicheWidgets={true}
            platformTemplates={allTemplates}
            compactEmbed={true}
          />
        </div>
      ) : (
        <div
          className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-white gap-2"
          style={{ background: fallbackBg }}
        >
          <span className="text-xs font-black leading-snug">
            {template.sampleName || template.titleAr}
          </span>
        </div>
      )}
    </div>
  );
};
