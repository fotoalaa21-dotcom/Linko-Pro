import React, { useMemo, useState, useEffect } from 'react';
import { TemplateCategory } from '../types';
import {
  IndustryActivityTemplate,
  isTemplateFreeForPlan,
} from '../data/industryTemplates';
import { THEMES_LIST } from '../data/mockData';
import { AppLang } from '../utils/i18n';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Lock,
  Palette,
} from 'lucide-react';

interface TemplatePickerGridProps {
  templates: IndustryActivityTemplate[];
  activeTemplateKey?: string;
  isFreePlan: boolean;
  isMasterBypass: boolean;
  categoryFilter: 'all' | TemplateCategory;
  onCategoryChange: (cat: 'all' | TemplateCategory) => void;
  lang: AppLang;
  onSelectStyleOnly: (tmpl: IndustryActivityTemplate) => void;
  onCloneFullTemplate: (tmpl: IndustryActivityTemplate) => void;
  onLockedClick: (tmpl: IndustryActivityTemplate) => void;
  onCustomDesignClick: () => void;
  onSave: () => void;
}

const CATEGORIES: { id: 'all' | TemplateCategory; ar: string; en: string }[] = [
  { id: 'all', ar: 'الكل', en: 'All' },
  { id: 'business', ar: 'أعمال وتجارة', en: 'Business' },
  { id: 'creative', ar: 'إبداع وفنون', en: 'Creative' },
  { id: 'lifestyle', ar: 'لايف ستايل', en: 'Lifestyle' },
  { id: 'tech', ar: 'تقنية وألعاب', en: 'Tech & Gaming' },
  { id: 'events_faith', ar: 'مناسبات وخير', en: 'Events & Faith' },
];

const CARDS_PER_PAGE = 12;

export const TemplatePickerGrid: React.FC<TemplatePickerGridProps> = ({
  templates,
  activeTemplateKey,
  isFreePlan,
  isMasterBypass,
  categoryFilter,
  onCategoryChange,
  lang,
  onSelectStyleOnly,
  onLockedClick,
  onCustomDesignClick,
  onSave,
}) => {
  const isAr = lang === 'ar';
  const [page, setPage] = useState(1);

  const filtered = useMemo(
    () =>
      templates.filter(
        (t) => categoryFilter === 'all' || t.category === categoryFilter
      ),
    [templates, categoryFilter]
  );

  // Reset to page 1 whenever the filter changes
  useEffect(() => {
    setPage(1);
  }, [categoryFilter]);

  const totalItemsWithCustom = filtered.length + 1;
  const totalPages = Math.max(1, Math.ceil(totalItemsWithCustom / CARDS_PER_PAGE));
  const safePage = Math.min(page, totalPages);

  // Slice items cleanly so page 1 has the "أو صمم قالبك الخاص" card + 11 templates = 12 cards (4 full rows of 3)
  const pageTemplates = useMemo(() => {
    if (safePage === 1) {
      return filtered.slice(0, CARDS_PER_PAGE - 1);
    }
    const start = CARDS_PER_PAGE - 1 + (safePage - 2) * CARDS_PER_PAGE;
    return filtered.slice(start, start + CARDS_PER_PAGE);
  }, [filtered, safePage]);

  const freeCount = useMemo(
    () =>
      templates.filter((t, i) => isTemplateFreeForPlan(t.id, i, t.isFree)).length,
    [templates]
  );

  const themeLookup = useMemo(() => {
    const map = new Map<string, (typeof THEMES_LIST)[number]>();
    for (const th of THEMES_LIST) map.set(th.id, th);
    return map;
  }, []);

  const visiblePageNumbers = useMemo(() => {
    const nums: number[] = [];
    for (let i = 1; i <= totalPages; i++) nums.push(i);
    return nums;
  }, [totalPages]);

  return (
    <div className="space-y-4">
      {/* Header matching screenshot: "اختر قالب: (38 قالب)" + clean access note */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-black text-slate-900">
            {isAr ? '1. اختر قالب:' : '1. Choose a Template:'}
          </h3>
          <span className="text-xs font-bold text-slate-500">
            ({filtered.length} {isAr ? 'قالب' : 'templates'})
          </span>
        </div>

        <span className="text-[11px] font-bold text-slate-500">
          {isMasterBypass
            ? isAr
              ? 'وضع الماستر · جميع القوالب مفتوحة'
              : 'Master · All Unlocked'
            : isFreePlan
              ? isAr
                ? `${freeCount} قوالب مجانية متاحة`
                : `${freeCount} Free Available`
              : isAr
                ? 'جميع القوالب مفتوحة لباقتك'
                : 'All Unlocked'}
        </span>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCategoryChange(cat.id)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
              categoryFilter === cat.id
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {isAr ? cat.ar : cat.en}
          </button>
        ))}
      </div>

      {/* 3-Column Visual Template Card Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {/* Card 0 on Page 1: "أو صمم قالبك الخاص" */}
        {safePage === 1 && (
          <button
            type="button"
            onClick={onCustomDesignClick}
            className="group relative rounded-2xl border-2 border-dashed border-slate-300 hover:border-slate-500 bg-white hover:bg-slate-50/70 p-3 flex flex-col items-center justify-center text-center min-h-[235px] transition cursor-pointer overflow-hidden"
          >
            {/* Decorative soft corner shapes matching screenshot */}
            <div className="pointer-events-none absolute -top-6 -end-6 w-20 h-20 rounded-full bg-slate-100/90" />
            <div className="pointer-events-none absolute -bottom-7 -start-7 w-20 h-20 rounded-full bg-slate-100/90" />

            <span className="relative z-10 mb-5 px-2.5 py-0.5 rounded-sm bg-slate-900 text-white text-[10px] font-extrabold tracking-tight">
              {isAr ? 'تخصيص كامل' : 'Custom Builder'}
            </span>

            <Palette className="relative z-10 w-8 h-8 text-slate-600 group-hover:text-slate-900 group-hover:scale-110 transition mb-3" />

            <span className="relative z-10 text-sm font-black text-slate-800 leading-snug">
              {isAr ? (
                <>
                  أو صمم قالبك
                  <br />
                  الخاص
                </>
              ) : (
                <>
                  Or Design
                  <br />
                  Your Own
                </>
              )}
            </span>
          </button>
        )}

        {/* Real Template Cards with Live Mini Mobile Preview */}
        {pageTemplates.map((tmpl) => {
          const globalIdx = templates.findIndex((t) => t.id === tmpl.id);
          const isTemplateFree = isTemplateFreeForPlan(
            tmpl.id,
            globalIdx,
            tmpl.isFree
          );
          const isUnlocked = !isFreePlan || isTemplateFree;
          const isCurrent = activeTemplateKey === tmpl.id;

          const matchedTheme = themeLookup.get(tmpl.themeId);
          const meta = tmpl.meta;
          const bgStyle =
            meta?.bgCustom ||
            matchedTheme?.background ||
            'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)';
          const cardBg = meta?.cardCustom || matchedTheme?.cardBg || '#ffffff';
          const accent = tmpl.accentColor || matchedTheme?.accentColor || '#0f172a';
          const textColor = meta?.textCustom || matchedTheme?.textColor || '#0f172a';
          const isDarkBg =
            bgStyle.includes('#0') ||
            bgStyle.includes('#1') ||
            bgStyle.includes('#2') ||
            textColor.toLowerCase() === '#ffffff' ||
            textColor.toLowerCase().startsWith('#f');
          const isBento =
            tmpl.layoutStyle === 'bento_grid' ||
            tmpl.layoutStyle === 'masonry_gallery';

          return (
            <div
              key={tmpl.id}
              onClick={() =>
                isUnlocked ? onSelectStyleOnly(tmpl) : onLockedClick(tmpl)
              }
              role="button"
              tabIndex={0}
              title={isAr ? tmpl.titleAr : tmpl.titleEn}
              aria-label={isAr ? tmpl.titleAr : tmpl.titleEn}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  isUnlocked ? onSelectStyleOnly(tmpl) : onLockedClick(tmpl);
                }
              }}
              className={`group relative rounded-2xl border bg-white p-2.5 sm:p-3 flex flex-col justify-center text-center transition cursor-pointer ${
                isCurrent
                  ? 'border-slate-900 ring-2 ring-slate-900/15 shadow-md'
                  : !isUnlocked
                    ? 'border-slate-200 hover:border-amber-400 hover:shadow-sm'
                    : 'border-slate-200 hover:border-slate-400 hover:shadow-md'
              }`}
            >
              {/* Top badge: "مجاني" (amber) or "الباقات المدفوعة" (charcoal) */}
              <div className="flex items-center justify-center min-h-[22px] mb-2">
                {isCurrent ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-sm bg-emerald-600 text-white text-[10px] font-black">
                    <Check className="w-3 h-3" />
                    <span>{isAr ? 'مفعّل' : 'Active'}</span>
                  </span>
                ) : isTemplateFree ? (
                  <span className="px-3 py-0.5 rounded-sm bg-amber-400 text-slate-900 text-[10px] font-black">
                    {isAr ? 'مجاني' : 'Free'}
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-sm bg-slate-900 text-white text-[10px] font-extrabold">
                    {isAr ? 'الباقات المدفوعة' : 'Paid Plans'}
                  </span>
                )}
              </div>

              {/* Square Mini Live Bio-Page Preview Thumbnail */}
              <div
                className="relative w-full aspect-square rounded-xl border border-slate-200/80 overflow-hidden shadow-inner flex flex-col items-center justify-center px-2.5 py-2"
                style={{ background: bgStyle }}
              >
                {/* Optional subtle top cover banner */}
                {tmpl.sampleCover && (
                  <img
                    src={tmpl.sampleCover}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-x-0 top-0 h-[34%] w-full object-cover opacity-55"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background: isDarkBg
                      ? 'linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.45) 100%)'
                      : 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.28) 100%)',
                  }}
                />

                {/* Mini Avatar */}
                <div
                  className="relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border-2 shadow-sm bg-slate-900 flex items-center justify-center shrink-0 mb-1.5"
                  style={{ borderColor: cardBg }}
                >
                  {tmpl.sampleAvatar ? (
                    <img
                      src={tmpl.sampleAvatar}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[9px] font-black text-white">
                      {tmpl.titleAr.slice(0, 2)}
                    </span>
                  )}
                </div>

                {/* Mini Social Dots Row */}
                <div className="relative z-10 flex items-center justify-center gap-1 mb-2">
                  {[0, 1, 2, 3].map((dot) => (
                    <span
                      key={dot}
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          dot % 2 === 0
                            ? accent
                            : isDarkBg
                              ? 'rgba(255,255,255,0.6)'
                              : 'rgba(15,23,42,0.45)',
                      }}
                    />
                  ))}
                </div>

                {/* Mini Link Bars (bento or classic list) */}
                {isBento ? (
                  <div className="relative z-10 w-full grid grid-cols-2 gap-1">
                    {[0, 1, 2, 3].map((tile) => (
                      <div
                        key={tile}
                        className="h-3.5 rounded-md border flex items-center justify-center px-1"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: `${accent}44`,
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: accent }}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative z-10 w-full space-y-1">
                    {[0, 1, 2].map((bar) => (
                      <div
                        key={bar}
                        className="w-full h-2.5 rounded-sm border flex items-center justify-between px-1.5 shadow-2xs"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: `${accent}44`,
                        }}
                      >
                        <span
                          className="w-1 h-1 rounded-full shrink-0"
                          style={{ backgroundColor: accent }}
                        />
                        <span
                          className="h-0.5 flex-1 mx-1 rounded-full opacity-35"
                          style={{ backgroundColor: textColor }}
                        />
                        <span
                          className="w-1 h-1 rounded-full shrink-0 opacity-60"
                          style={{ backgroundColor: textColor }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Lock indicator corner overlay if locked */}
                {!isUnlocked && (
                  <div className="absolute top-1.5 start-1.5 z-20 w-6 h-6 rounded-full bg-slate-900/80 text-amber-400 flex items-center justify-center shadow-sm">
                    <Lock className="w-3 h-3" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Bar matching screenshot */}
      {totalPages > 1 && (
        <div
          className="flex items-center justify-center gap-1.5 pt-2 flex-wrap"
          dir="ltr"
        >
          <button
            type="button"
            onClick={() => setPage(1)}
            disabled={safePage === 1}
            aria-label={isAr ? 'الصفحة الأولى' : 'First page'}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer transition"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage === 1}
            aria-label={isAr ? 'السابق' : 'Previous'}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {visiblePageNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setPage(num)}
              className={`min-w-8 h-8 px-2 rounded-lg text-xs font-extrabold border transition cursor-pointer ${
                safePage === num
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {num}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage === totalPages}
            aria-label={isAr ? 'التالي' : 'Next'}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer transition"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPage(totalPages)}
            disabled={safePage === totalPages}
            aria-label={isAr ? 'الأخيرة' : 'Last page'}
            className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer transition"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Save Changes Button matching screenshot bottom bar */}
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onSave}
          className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
        >
          <span>{isAr ? 'حفظ التغييرات' : 'Save Changes'}</span>
          <Check className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
