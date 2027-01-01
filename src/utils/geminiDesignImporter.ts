import { THEMES_LIST } from '../data/mockData';
import { ALL_LAYOUT_STYLES, IndustryActivityTemplate } from '../data/industryTemplates';
import { FontFamilyOption, LayoutStyle, LinkItem, PlatformKey, TemplateCategory } from '../types';
import { detectPlatformFromUrl } from './mobileIntegrations';
import { sanitizeHref, sanitizeMediaUrl } from './urlSecurity';
import { AppLang } from './i18n';

export interface ParsedGeminiDesign {
  detectedFormat: 'json' | 'html_css' | 'mixed';
  titleAr: string;
  titleEn: string;
  category: TemplateCategory;
  sampleName: string;
  sampleTagline: string;
  sampleBio: string;
  sampleAvatar: string;
  sampleCover: string;
  accentColor: string;
  bgCustom: string;
  cardCustom: string;
  textCustom: string;
  themeId: string;
  layoutStyle: LayoutStyle;
  fontFamily: FontFamilyOption;
  sampleLinks: LinkItem[];
  notes: string[];
}

export function buildGeminiDesignPrompt(lang: AppLang): string {
  if (lang === 'ar') {
    return `صمّم لي صفحة روابط بالبايو (Link in Bio) فاخرة ومتجاوبة للجوال باللغة العربية لنشاط [اكتب نشاطك هنا].
أخرج التصميم إما ككود HTML/CSS كامل بألوان متدرجة عصرية وروابط وأزرار واضحة، أو كائن JSON يحتوي على:
{
  "titleAr": "اسم القالب",
  "titleEn": "Template Name",
  "sampleName": "اسم العرض",
  "sampleTagline": "السطر التعريفي",
  "sampleBio": "نبذة مختصرة",
  "accentColor": "#ec4899",
  "bgCustom": "linear-gradient(135deg, #0f172a 0%, #312e81 100%)",
  "cardCustom": "rgba(255,255,255,0.12)",
  "textCustom": "#ffffff",
  "layoutStyle": "glass_cards",
  "fontFamily": "cairo",
  "links": [
    { "title": "تواصل واتساب", "url": "https://wa.me/905551112233" },
    { "title": "حساب إنستغرام", "url": "https://instagram.com/brand" }
  ]
}`;
  }
  return `Design a modern mobile-first Link-in-Bio page for [your niche].
Output either full HTML/CSS code with clean styling & links, or a JSON config object with titleAr, titleEn, sampleName, sampleTagline, sampleBio, accentColor, bgCustom, cardCustom, textCustom, layoutStyle, fontFamily, and links.`;
}

function stripUnsafeTags(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ' ');
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function isColorDark(hexOrCss: string): boolean {
  const hexMatch = hexOrCss.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (!hexMatch) return /#0|#1|#2|0f172a|111|181|black|dark|midnight|slate-9|zinc-9/i.test(hexOrCss);
  let h = hexMatch[1];
  if (h.length === 3) {
    h = h
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

function detectFontFamily(code: string, hint?: string): FontFamilyOption {
  const combined = `${hint || ''} ${code}`.toLowerCase();
  if (combined.includes('playfair')) return 'playfair';
  if (combined.includes('amiri')) return 'amiri';
  if (combined.includes('tajawal')) return 'tajawal';
  if (combined.includes('outfit')) return 'outfit';
  if (combined.includes('mono') || combined.includes('space mono') || combined.includes('fira code')) return 'mono';
  if (combined.includes('serif') && !combined.includes('sans-serif')) return 'serif';
  if (combined.includes('jakarta') || combined.includes('inter') || combined.includes('sans')) return 'sans';
  return 'cairo';
}

function detectLayoutStyle(code: string, hint?: string): LayoutStyle {
  const validIds = new Set(ALL_LAYOUT_STYLES.map((l) => l.id));
  if (hint && validIds.has(hint as LayoutStyle)) {
    return hint as LayoutStyle;
  }
  const low = code.toLowerCase();
  if (low.includes('bento') || low.includes('grid-cols-2')) return 'bento_grid';
  if (low.includes('backdrop-blur') || low.includes('glass')) return 'glass_cards';
  if (low.includes('neon') || low.includes('box-shadow: 0 0') || low.includes('shadow-[0_0')) return 'neon_glow';
  if (low.includes('masonry') || low.includes('columns-2')) return 'masonry_gallery';
  if (low.includes('arch') || low.includes('rounded-t-full')) return 'arch_hero';
  if (low.includes('editorial') || low.includes('font-serif')) return 'serif_editorial';
  if (low.includes('carousel') || low.includes('scroll-snap')) return 'carousel_hero';
  if (low.includes('retro')) return 'retro_neon';
  if (low.includes('full-cover') || low.includes('min-h-[2') || low.includes('h-64')) return 'full_cover_hero';
  if (low.includes('minimal')) return 'minimal_clean';
  return 'classic_list';
}

function pickBestThemeId(bgCss: string, accent: string, layout: LayoutStyle): string {
  const dark = isColorDark(bgCss);
  if (layout === 'neon_glow' || layout === 'retro_neon') return 'dark-midnight';
  if (dark) {
    if (accent.toLowerCase().includes('10b9') || bgCss.includes('064e3b')) return 'emerald-royal';
    if (accent.toLowerCase().includes('0ea5') || bgCss.includes('0c4a6e')) return 'ocean-deep';
    return 'dark-midnight';
  }
  if (bgCss.includes('linear-gradient')) {
    if (bgCss.toLowerCase().includes('f59e0b') || bgCss.toLowerCase().includes('fb7185')) return 'sunset-warm';
    return 'instagram-vibe';
  }
  return THEMES_LIST.find((t) => !isColorDark(t.background))?.id || 'minimal-light';
}

function tryExtractJson(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json|javascript|ts)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  if (candidate.startsWith('{') && candidate.endsWith('}')) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Fallback to bracket search
    }
  }
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      const sliced = candidate.slice(firstBrace, lastBrace + 1);
      const parsed = JSON.parse(sliced);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function parseGeminiDesignCode(rawInput: string, fallbackLang: AppLang = 'ar'): ParsedGeminiDesign {
  const cleanedRaw = stripUnsafeTags(rawInput || '').trim();
  const notes: string[] = [];
  const jsonObj = tryExtractJson(cleanedRaw);

  if (jsonObj) {
    const str = (key: string, def = '') => (typeof jsonObj[key] === 'string' ? (jsonObj[key] as string).trim() : def);
    const meta = (jsonObj.meta && typeof jsonObj.meta === 'object' ? (jsonObj.meta as Record<string, unknown>) : {}) || {};
    const bgCustom =
      str('bgCustom') ||
      str('background') ||
      (typeof meta.bgCustom === 'string' ? meta.bgCustom : '') ||
      'linear-gradient(135deg, #0f172a 0%, #312e81 100%)';
    const textCustom =
      str('textCustom') ||
      str('textColor') ||
      (typeof meta.textCustom === 'string' ? meta.textCustom : '') ||
      (isColorDark(bgCustom) ? '#ffffff' : '#0f172a');
    const cardCustom =
      str('cardCustom') ||
      str('cardBg') ||
      (typeof meta.cardCustom === 'string' ? meta.cardCustom : '') ||
      (isColorDark(bgCustom) ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.92)');
    const accentColor = str('accentColor') || str('primaryColor') || '#db2777';
    const layoutStyle = detectLayoutStyle(cleanedRaw, str('layoutStyle'));
    const fontFamily = detectFontFamily(cleanedRaw, str('fontFamily'));
    const themeId = str('themeId') || pickBestThemeId(bgCustom, accentColor, layoutStyle);

    const rawLinks = Array.isArray(jsonObj.links)
      ? jsonObj.links
      : Array.isArray(jsonObj.sampleLinks)
        ? jsonObj.sampleLinks
        : [];
    const parsedLinks: LinkItem[] = rawLinks
      .slice(0, 10)
      .map((item, idx) => {
        const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const rawUrl = typeof rec.url === 'string' ? rec.url : 'https://linko.alaareklam.com';
        const detected = detectPlatformFromUrl(rawUrl);
        const safeUrl = sanitizeHref(rawUrl, true);
        const title =
          typeof rec.title === 'string' && rec.title.trim()
            ? rec.title.trim().slice(0, 100)
            : fallbackLang === 'ar'
              ? detected.titleAr
              : detected.titleEn;
        return {
          id: `gem_lnk_${idx + 1}`,
          platformKey: (typeof rec.platformKey === 'string' ? rec.platformKey : detected.platformKey) as PlatformKey,
          title,
          url: safeUrl !== '#' ? safeUrl : 'https://linko.alaareklam.com',
          iconName: typeof rec.iconName === 'string' ? rec.iconName : detected.iconName,
          color: typeof rec.color === 'string' ? rec.color : detected.color || accentColor,
          isActive: true,
          isPinned: idx === 0,
          clicks: 0,
        };
      });

    notes.push(
      fallbackLang === 'ar'
        ? `تم تحليل كود JSON واستخراج ${parsedLinks.length} رابطاً والألوان والخط (${fontFamily}) وتخطيط (${layoutStyle}).`
        : `Parsed JSON design with ${parsedLinks.length} links, font (${fontFamily}), and layout (${layoutStyle}).`
    );

    const sampleName = str('sampleName') || str('displayName') || str('titleAr') || str('titleEn') || 'تصميم Gemini الذكي';
    return {
      detectedFormat: 'json',
      titleAr: str('titleAr') || sampleName,
      titleEn: str('titleEn') || 'Gemini Custom Design',
      category: (['business', 'creative', 'lifestyle', 'events_faith', 'tech'].includes(str('category'))
        ? str('category')
        : 'creative') as TemplateCategory,
      sampleName,
      sampleTagline: str('sampleTagline') || str('tagline') || 'هوية رقمية مصممة عبر Gemini',
      sampleBio: str('sampleBio') || str('bio') || 'تصميم مخصص مستورد بجميع إعداداته عبر لوحة الماستر.',
      sampleAvatar:
        sanitizeMediaUrl(str('sampleAvatar') || str('avatarUrl'), 'image') ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=320&h=320&fit=crop',
      sampleCover:
        sanitizeMediaUrl(str('sampleCover') || str('coverUrl'), 'image') ||
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&h=400&fit=crop',
      accentColor,
      bgCustom,
      cardCustom,
      textCustom,
      themeId,
      layoutStyle,
      fontFamily,
      sampleLinks: parsedLinks.length > 0 ? parsedLinks : getDefaultStarterLinks(accentColor),
      notes,
    };
  }

  // HTML / CSS / Tailwind / JSX smart extraction
  const gradientMatch = cleanedRaw.match(/linear-gradient\([^;{}]+\)/i);
  const bgColorMatch =
    cleanedRaw.match(/background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6}|rgb[a]?\([^)]+\))/i)?.[1] || '';
  const allHexes = Array.from(new Set(cleanedRaw.match(/#[0-9a-fA-F]{6}\b/g) || []));

  const nonNeutralAccent =
    allHexes.find(
      (h) =>
        !['#ffffff', '#000000', '#0f172a', '#111111', '#18181b', '#f8fafc', '#f1f5f9', '#1e293b'].includes(
          h.toLowerCase()
        )
    ) || '#db2777';

  const bgCustom = gradientMatch
    ? gradientMatch[0]
    : bgColorMatch
      ? bgColorMatch
      : cleanedRaw.toLowerCase().includes('bg-slate-9') ||
          cleanedRaw.toLowerCase().includes('bg-zinc-9') ||
          cleanedRaw.toLowerCase().includes('bg-black')
        ? 'linear-gradient(135deg, #09090b 0%, #1e1b4b 100%)'
        : allHexes[0] && isColorDark(allHexes[0])
          ? `linear-gradient(135deg, ${allHexes[0]} 0%, #1e293b 100%)`
          : 'linear-gradient(135deg, #f8fafc 0%, #fdf2f8 100%)';

  const darkBg = isColorDark(bgCustom);
  const textColorMatch = cleanedRaw.match(/(?:^|[\s;{])color\s*:\s*(#[0-9a-fA-F]{3,6})/i)?.[1];
  const textCustom = textColorMatch || (darkBg ? '#ffffff' : '#0f172a');
  const cardCustom = darkBg ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.92)';

  const layoutStyle = detectLayoutStyle(cleanedRaw);
  const fontFamily = detectFontFamily(cleanedRaw);
  const themeId = pickBestThemeId(bgCustom, nonNeutralAccent, layoutStyle);

  // Extract Title / Headings / Tagline
  const titleTag = cleanedRaw.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const h1Tag = cleanedRaw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  const h2Tag = cleanedRaw.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i)?.[1];
  const pTag = cleanedRaw.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1];

  const extractedName =
    stripHtmlTags(h1Tag || h2Tag || titleTag || '').slice(0, 80) ||
    (fallbackLang === 'ar' ? 'تصميم Gemini المستورد' : 'Imported Gemini Design');
  const extractedTagline = stripHtmlTags(pTag || '').slice(0, 140) || 'تصميم ذكي مستورد مباشرة من كود Gemini';

  // Extract Images
  const imgMatches = Array.from(cleanedRaw.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)).map((m) =>
    sanitizeMediaUrl(m[1], 'image')
  );
  const cleanImgs = imgMatches.filter(Boolean);
  const sampleAvatar =
    cleanImgs[0] || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=320&h=320&fit=crop';
  const sampleCover =
    cleanImgs[1] || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=900&h=400&fit=crop';

  // Extract Links (<a href="...">text</a> and plain https:// URLs)
  const extractedLinks: LinkItem[] = [];
  const seenUrls = new Set<string>();
  const anchorRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = anchorRegex.exec(cleanedRaw)) !== null && extractedLinks.length < 10) {
    const safeUrl = sanitizeHref(m[1], true);
    if (!safeUrl || safeUrl === '#' || seenUrls.has(safeUrl)) continue;
    seenUrls.add(safeUrl);
    const detected = detectPlatformFromUrl(safeUrl);
    const label = stripHtmlTags(m[2]).slice(0, 100) || (fallbackLang === 'ar' ? detected.titleAr : detected.titleEn);
    extractedLinks.push({
      id: `gem_lnk_${extractedLinks.length + 1}`,
      platformKey: detected.platformKey,
      title: label,
      url: safeUrl,
      iconName: detected.iconName,
      color: detected.color || nonNeutralAccent,
      isActive: true,
      isPinned: extractedLinks.length === 0,
      clicks: 0,
    });
  }

  if (extractedLinks.length === 0) {
    const urlMatches = cleanedRaw.match(/https?:\/\/[^\s"'<>`)]+/gi) || [];
    for (const rawUrl of urlMatches) {
      if (extractedLinks.length >= 6) break;
      if (/\.(png|jpg|jpeg|webp|gif|svg|css|js|woff2?)(\?|$)/i.test(rawUrl)) continue;
      const safeUrl = sanitizeHref(rawUrl, true);
      if (!safeUrl || safeUrl === '#' || seenUrls.has(safeUrl)) continue;
      seenUrls.add(safeUrl);
      const detected = detectPlatformFromUrl(safeUrl);
      extractedLinks.push({
        id: `gem_lnk_${extractedLinks.length + 1}`,
        platformKey: detected.platformKey,
        title: fallbackLang === 'ar' ? detected.titleAr : detected.titleEn,
        url: safeUrl,
        iconName: detected.iconName,
        color: detected.color || nonNeutralAccent,
        isActive: true,
        isPinned: extractedLinks.length === 0,
        clicks: 0,
      });
    }
  }

  notes.push(
    fallbackLang === 'ar'
      ? `تم استخراج الخلفية والألوان والخط (${fontFamily}) والتخطيط (${layoutStyle}) مع ${extractedLinks.length} رابطاً من كود Gemini.`
      : `Extracted colors, font (${fontFamily}), layout (${layoutStyle}), and ${extractedLinks.length} link(s) from Gemini code.`
  );

  return {
    detectedFormat: 'html_css',
    titleAr: extractedName.slice(0, 60),
    titleEn: 'Gemini Imported Style',
    category: 'creative',
    sampleName: extractedName,
    sampleTagline: extractedTagline,
    sampleBio: extractedTagline,
    sampleAvatar,
    sampleCover,
    accentColor: nonNeutralAccent,
    bgCustom,
    cardCustom,
    textCustom,
    themeId,
    layoutStyle,
    fontFamily,
    sampleLinks: extractedLinks.length > 0 ? extractedLinks : getDefaultStarterLinks(nonNeutralAccent),
    notes,
  };
}

function getDefaultStarterLinks(accent: string): LinkItem[] {
  return [
    {
      id: 'gem_lnk_1',
      platformKey: 'whatsapp',
      title: 'تواصل واتساب مباشر',
      url: 'https://wa.me/905551112233',
      iconName: 'MessageCircle',
      color: '#25D366',
      isActive: true,
      isPinned: true,
      clicks: 0,
    },
    {
      id: 'gem_lnk_2',
      platformKey: 'instagram',
      title: 'حساب إنستغرام',
      url: 'https://instagram.com',
      iconName: 'Instagram',
      color: '#E4405F',
      isActive: true,
      isPinned: false,
      clicks: 0,
    },
    {
      id: 'gem_lnk_3',
      platformKey: 'custom',
      title: 'الموقع الرسمي',
      url: 'https://linko.alaareklam.com',
      iconName: 'Globe',
      color: accent || '#db2777',
      isActive: true,
      isPinned: false,
      clicks: 0,
    },
  ];
}

export function buildTemplateFromParsedGemini(
  parsed: ParsedGeminiDesign,
  order: number
): IndustryActivityTemplate {
  const safeSlugId = `gemini_${Date.now().toString(36)}`;
  return {
    id: safeSlugId,
    category: parsed.category,
    isPublished: true,
    order,
    isFree: false,
    titleAr: parsed.titleAr || parsed.sampleName,
    titleEn: parsed.titleEn || 'Gemini Custom Style',
    badgeAr: 'تصميم Gemini',
    badgeEn: 'Gemini AI',
    descriptionAr: parsed.sampleTagline || 'تصميم مستورد مباشرة من كود Gemini.',
    descriptionEn: parsed.sampleTagline || 'Imported directly from Gemini design code.',
    icon: 'Sparkles',
    accentColor: parsed.accentColor,
    themeId: parsed.themeId,
    layoutStyle: parsed.layoutStyle,
    sampleName: parsed.sampleName,
    sampleTagline: parsed.sampleTagline,
    sampleBio: parsed.sampleBio,
    sampleAvatar: parsed.sampleAvatar,
    sampleCover: parsed.sampleCover,
    quickActions: [
      {
        labelAr: 'تواصل',
        labelEn: 'Contact',
        icon: 'MessageCircle',
        color: parsed.accentColor,
        url: parsed.sampleLinks[0]?.url || 'https://linko.alaareklam.com',
      },
    ],
    sampleLinks: parsed.sampleLinks,
    meta: {
      bgCustom: parsed.bgCustom,
      cardCustom: parsed.cardCustom,
      textCustom: parsed.textCustom,
    },
  };
}
