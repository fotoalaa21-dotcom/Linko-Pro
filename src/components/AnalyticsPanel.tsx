import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { TenantProfile } from '../types';
import { IndustryActivityTemplate } from '../data/industryTemplates';
import {
  DailyAnalyticsPoint,
  fetchProfileAnalyticsBreakdown,
  ProfileAnalyticsBreakdown,
} from '../firebase/saasService';
import { AppLang } from '../utils/i18n';
import {
  getCountryMeta,
  getTodayDateKey,
  TRAFFIC_SOURCE_META,
} from '../utils/analyticsGeo';
import { getIstanbulDateKey } from '../utils/uxStandards';
import { MobilePreviewMockup } from './MobilePreviewMockup';
import { BrandIcon } from './BrandIcons';
import {
  BarChart3,
  Eye,
  MousePointerClick,
  TrendingUp,
  Globe,
  Compass,
  Link2,
  RefreshCw,
  Calendar,
  Award,
  Contact,
  Nfc,
  MessageSquare,
} from 'lucide-react';

type AnalyticsRange = 'all' | '1d' | '7d' | '30d';

interface AnalyticsPanelProps {
  tenant: TenantProfile;
  lang: AppLang;
  inquiriesCount: number;
  platformTemplates?: IndustryActivityTemplate[];
  enableNicheWidgets: boolean;
  onRefreshAnalytics?: () => void | Promise<void>;
  onToast?: (msg: string) => void;
}

function formatDateKeyLocal(d: Date): string {
  return getIstanbulDateKey(d);
}

function buildDateSeries(days: number, dailyMap: Map<string, DailyAnalyticsPoint>): DailyAnalyticsPoint[] {
  const result: DailyAnalyticsPoint[] = [];
  const now = new Date();
  for (let offset = days - 1; offset >= 0; offset--) {
    const dt = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    const key = formatDateKeyLocal(dt);
    const existing = dailyMap.get(key);
    result.push(
      existing || {
        date: key,
        views: 0,
        clicks: 0,
        vcard: 0,
        nfc: 0,
      }
    );
  }
  return result;
}

function formatShortDateLabel(dateKey: string, isAr: boolean): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!month || !day) return dateKey;
  const monthsAr = ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthLabel = isAr ? monthsAr[month - 1] : monthsEn[month - 1];
  return `${day} ${monthLabel || month}`;
}

interface DailyBarChartProps {
  title: string;
  subtitle: string;
  points: DailyAnalyticsPoint[];
  metric: 'views' | 'clicks';
  accentColor: string;
  accentBgClass: string;
  isAr: boolean;
  icon: React.ReactNode;
}

const DailyBarChart: React.FC<DailyBarChartProps> = ({
  title,
  subtitle,
  points,
  metric,
  accentColor,
  accentBgClass,
  isAr,
  icon,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const values = points.map((p) => (metric === 'views' ? p.views : p.clicks));
  const maxVal = Math.max(...values, 1);
  const sumVal = values.reduce((acc, v) => acc + v, 0);
  const peakPoint = points.reduce<DailyAnalyticsPoint | null>((best, curr) => {
    const currVal = metric === 'views' ? curr.views : curr.clicks;
    const bestVal = best ? (metric === 'views' ? best.views : best.clicks) : -1;
    return currVal > bestVal ? curr : best;
  }, null);
  const peakVal = peakPoint ? (metric === 'views' ? peakPoint.views : peakPoint.clicks) : 0;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const activeVal = activePoint ? (metric === 'views' ? activePoint.views : activePoint.clicks) : null;

  return (
    <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <span className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${accentBgClass}`}>
              {icon}
            </span>
            <span className="truncate">{title}</span>
          </h3>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <div className="text-end shrink-0">
          <div className="text-lg font-black text-slate-900 tabular-nums" dir="ltr">
            {(activeVal !== null ? activeVal : sumVal).toLocaleString('en-US')}
          </div>
          <div className="text-[10px] font-bold text-slate-500">
            {activePoint
              ? formatShortDateLabel(activePoint.date, isAr)
              : isAr
                ? `إجمالي الفترة (${points.length} يوم)`
                : `${points.length}-day total`}
          </div>
        </div>
      </div>

      {sumVal === 0 ? (
        <div className="h-44 rounded-2xl bg-slate-50 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center px-4 gap-1.5">
          <Calendar className="w-5 h-5 text-slate-400" />
          <p className="text-xs font-bold text-slate-600">
            {metric === 'views'
              ? isAr
                ? 'لا توجد زيارات يومية مسجّلة في هذه الفترة بعد'
                : 'No daily visits recorded in this period yet'
              : isAr
                ? 'لا توجد نقرات يومية مسجّلة في هذه الفترة بعد'
                : 'No daily clicks recorded in this period yet'}
          </p>
          <p className="text-[11px] text-slate-400">
            {isAr
              ? 'ستظهر الأعمدة البيانية تلقائياً مع كل زيارة أو نقرة حقيقية على صفحتك'
              : 'Bars will populate automatically as real visitors view and click your page'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            className="h-44 flex items-end gap-1 sm:gap-1.5 pt-4 pb-1 px-1.5 rounded-2xl bg-slate-50/80 border border-slate-100"
            dir="ltr"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {points.map((pt, idx) => {
              const val = metric === 'views' ? pt.views : pt.clicks;
              const pct = val > 0 ? Math.max(8, Math.round((val / maxVal) * 100)) : 3;
              const isSelected = hoveredIdx === idx;
              return (
                <button
                  key={pt.date}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(idx)}
                  title={`${pt.date}: ${val}`}
                  className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                >
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      isSelected ? 'opacity-100 scale-x-105' : val > 0 ? 'opacity-85 hover:opacity-100' : 'opacity-25'
                    }`}
                    style={{
                      height: `${pct}%`,
                      backgroundColor: val > 0 ? accentColor : '#cbd5e1',
                    }}
                  />
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 px-1" dir="ltr">
            <span>{points[0] ? formatShortDateLabel(points[0].date, isAr) : ''}</span>
            {points.length > 2 && (
              <span>
                {formatShortDateLabel(points[Math.floor(points.length / 2)].date, isAr)}
              </span>
            )}
            <span>{points[points.length - 1] ? formatShortDateLabel(points[points.length - 1].date, isAr) : ''}</span>
          </div>
          {peakPoint && peakVal > 0 && (
            <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px] text-slate-500 font-semibold">
              <span>{isAr ? 'أعلى يوم في الفترة' : 'Peak day'}</span>
              <span className="font-extrabold text-slate-800 tabular-nums">
                {formatShortDateLabel(peakPoint.date, isAr)} · {peakVal.toLocaleString('en-US')}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  tenant,
  lang,
  inquiriesCount,
  platformTemplates,
  enableNicheWidgets,
  onRefreshAnalytics,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const [range, setRange] = useState<AnalyticsRange>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [breakdown, setBreakdown] = useState<ProfileAnalyticsBreakdown>({
    daily: [],
    sources: [],
    countries: [],
    hasBreakdownAccess: true,
  });

  const loadBreakdown = useCallback(async () => {
    if (!tenant.slug) return;
    setLoadingBreakdown(true);
    try {
      const res = await fetchProfileAnalyticsBreakdown(tenant.slug);
      setBreakdown(res);
    } finally {
      setLoadingBreakdown(false);
    }
  }, [tenant.slug]);

  useEffect(() => {
    void loadBreakdown();
  }, [loadBreakdown]);

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        onRefreshAnalytics ? onRefreshAnalytics() : Promise.resolve(),
        loadBreakdown(),
      ]);
      onToast?.(
        isAr ? 'تم تحديث الإحصائيات من Firestore' : 'Analytics refreshed from Firestore'
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  // Build daily map and chart series based on selected range
  const dailyMap = useMemo(() => {
    const map = new Map<string, DailyAnalyticsPoint>();
    for (const pt of breakdown.daily) {
      map.set(pt.date, pt);
    }
    return map;
  }, [breakdown.daily]);

  const chartWindowDays = range === '30d' ? 30 : range === 'all' ? 14 : 7;
  const chartSeries = useMemo(
    () => buildDateSeries(chartWindowDays, dailyMap),
    [chartWindowDays, dailyMap]
  );

  // Compute range-scoped totals
  const lifetimeViews = Number(tenant.totalViews) || 0;
  const sumLinkClicks = tenant.links.reduce((acc, l) => acc + (Number(l.clicks) || 0), 0);
  const lifetimeClicks = Math.max(Number(tenant.totalClicks) || 0, sumLinkClicks);
  const lifetimeVCard = Number(tenant.vcardCount) || 0;
  const lifetimeNfc = Number(tenant.nfcTapsCount) || 0;
  const totalInquiriesCount = Math.max(Number(tenant.inquiriesCount) || 0, inquiriesCount);

  const rangeStats = useMemo(() => {
    const todayKey = getTodayDateKey();
    if (range === 'all') {
      // Calculate active span in days from earliest daily record (at least 1 day)
      let spanDays = 1;
      if (breakdown.daily.length > 0) {
        const firstDate = new Date(`${breakdown.daily[0].date}T00:00:00`);
        const today = new Date(`${todayKey}T00:00:00`);
        const diffDays = Math.floor((today.getTime() - firstDate.getTime()) / (24 * 60 * 60 * 1000)) + 1;
        spanDays = Math.max(1, diffDays);
      }
      const dailyAvg = lifetimeViews > 0 ? lifetimeViews / spanDays : 0;
      return {
        views: lifetimeViews,
        clicks: lifetimeClicks,
        vcard: lifetimeVCard,
        nfc: lifetimeNfc,
        dailyAvg,
        periodLabelAr: 'منذ إنشاء الصفحة',
        periodLabelEn: 'All time',
      };
    }

    const windowDays = range === '1d' ? 1 : range === '7d' ? 7 : 30;
    const windowPoints = buildDateSeries(windowDays, dailyMap);
    const views = windowPoints.reduce((acc, p) => acc + p.views, 0);
    const clicks = windowPoints.reduce((acc, p) => acc + p.clicks, 0);
    const vcard = windowPoints.reduce((acc, p) => acc + p.vcard, 0);
    const nfc = windowPoints.reduce((acc, p) => acc + p.nfc, 0);
    const dailyAvg = views / windowDays;

    return {
      views,
      clicks,
      vcard,
      nfc,
      dailyAvg,
      periodLabelAr:
        range === '1d' ? 'اليوم' : range === '7d' ? 'آخر 7 أيام' : 'آخر 30 يوماً',
      periodLabelEn:
        range === '1d' ? 'Today' : range === '7d' ? 'Last 7 days' : 'Last 30 days',
    };
  }, [range, breakdown.daily, dailyMap, lifetimeViews, lifetimeClicks, lifetimeVCard, lifetimeNfc]);

  const ctr =
    rangeStats.views > 0 ? ((rangeStats.clicks / rangeStats.views) * 100).toFixed(1) : '0.0';

  const activeLinksCount = tenant.links.filter((l) => l.isActive).length;
  const sortedLinks = useMemo(
    () => [...tenant.links].sort((a, b) => (Number(b.clicks) || 0) - (Number(a.clicks) || 0)),
    [tenant.links]
  );
  const topLink = sortedLinks.find((l) => (Number(l.clicks) || 0) > 0) || null;

  // Platform / icon aggregated stats
  const platformIconStats = useMemo(() => {
    const map = new Map<string, { platformKey: string; clicks: number; count: number; color: string }>();
    for (const link of tenant.links) {
      const key = link.platformKey || 'website';
      const prev = map.get(key);
      const clicks = Number(link.clicks) || 0;
      const color =
        key === 'whatsapp'
          ? '#22c55e'
          : key === 'instagram'
            ? '#e1306c'
            : key === 'youtube'
              ? '#ef4444'
              : link.color && link.color !== '#000000'
                ? link.color
                : '#38bdf8';
      if (prev) {
        prev.clicks += clicks;
        prev.count += 1;
      } else {
        map.set(key, { platformKey: key, clicks, count: 1, color });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.clicks - a.clicks || b.count - a.count);
  }, [tenant.links]);

  const topCountry = breakdown.countries[0] || null;
  const topCountryMeta = topCountry ? getCountryMeta(topCountry.code) : null;
  const totalCountryViews = breakdown.countries.reduce((acc, c) => acc + c.views, 0);
  const totalSourceViews = breakdown.sources.reduce((acc, s) => acc + s.views, 0);

  const formattedDailyAvg =
    rangeStats.dailyAvg >= 10
      ? Math.round(rangeStats.dailyAvg).toLocaleString('en-US')
      : rangeStats.dailyAvg.toFixed(1);

  return (
    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6 text-start">
      {/* Header + Range Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 rtl:leading-[1.4]">
            {isAr
              ? 'إحصائيات الزيارات والنقرات الحقيقية (Firestore)'
              : 'Live Firestore Analytics'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isAr
              ? 'تُحتسب كل زيارة ومصدر دخول ودولة ونقرة رابط مباشرةً وبشكل حقيقي في قاعدة البيانات'
              : 'Every visit, traffic source, country, and link click is recorded live in Firestore'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            {([
              { id: 'all', labelAr: 'الكل', labelEn: 'ALL' },
              { id: '1d', labelAr: 'اليوم', labelEn: '1D' },
              { id: '7d', labelAr: '7 أيام', labelEn: '7D' },
              { id: '30d', labelAr: '30 يوم', labelEn: '30D' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  range === item.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isAr ? item.labelAr : item.labelEn}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={isRefreshing || loadingBreakdown}
            onClick={handleRefreshAll}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing || loadingBreakdown ? 'animate-spin' : ''}`}
            />
            <span>{isAr ? 'تحديث الأرقام' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* 6 Core Requested KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {/* 1. إجمالي المشاهدات */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-3 shadow-2xs">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block">
              {isAr ? 'إجمالي المشاهدات' : 'Total Views'}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-pink-600 block tabular-nums" dir="ltr">
              {rangeStats.views.toLocaleString('en-US')}
            </span>
            <span className="text-[11px] text-slate-600 font-semibold block">
              {isAr ? rangeStats.periodLabelAr : rangeStats.periodLabelEn}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
            <Eye className="w-5 h-5" />
          </div>
        </div>

        {/* 2. متوسط المشاهدات يومياً */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-3 shadow-2xs">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block">
              {isAr ? 'متوسط المشاهدات يومياً' : 'Daily Average Views'}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 block tabular-nums" dir="ltr">
              {formattedDailyAvg}
            </span>
            <span className="text-[11px] text-slate-600 font-semibold block">
              {isAr ? 'مشاهدة / يوم' : 'Views per day'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* 3. أعلى دولة بالمشاهدات */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-3 shadow-2xs">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block">
              {isAr ? 'أعلى دولة بالمشاهدات' : 'Top Country by Views'}
            </span>
            {topCountry && topCountryMeta ? (
              <>
                <span className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2 truncate">
                  <span className="text-2xl leading-none">{topCountryMeta.flag}</span>
                  <span className="truncate">
                    {isAr ? topCountryMeta.nameAr : topCountryMeta.nameEn}
                  </span>
                </span>
                <span className="text-[11px] text-sky-700 font-bold block tabular-nums">
                  {topCountry.views.toLocaleString('en-US')}{' '}
                  {isAr ? 'مشاهدة' : 'views'}
                  {totalCountryViews > 0
                    ? ` (${Math.round((topCountry.views / totalCountryViews) * 100)}%)`
                    : ''}
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-slate-600 block">
                  {isAr ? 'بانتظار الزيارات' : 'Awaiting visits'}
                </span>
                <span className="text-[11px] text-slate-600 font-semibold block">
                  {isAr ? 'يُحدّد تلقائياً عند دخول الزوار' : 'Detected automatically on visit'}
                </span>
              </>
            )}
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
        </div>

        {/* 4. إجمالي نقرات الروابط */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-3 shadow-2xs">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block">
              {isAr ? 'إجمالي نقرات الروابط' : 'Total Link Clicks'}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 block tabular-nums" dir="ltr">
              {rangeStats.clicks.toLocaleString('en-US')}
            </span>
            <span className="text-[11px] text-slate-600 font-semibold block tabular-nums">
              {isAr
                ? `${activeLinksCount} رابط نشط`
                : `${activeLinksCount} active links`}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <MousePointerClick className="w-5 h-5" />
          </div>
        </div>

        {/* 5. أكثر رابط تم النقر عليه */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-3 shadow-2xs">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block">
              {isAr ? 'أكثر رابط تم النقر عليه' : 'Top Clicked Link'}
            </span>
            {topLink ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <BrandIcon platform={topLink.platformKey} className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    {topLink.title}
                  </span>
                </div>
                <span className="text-[11px] text-amber-700 font-bold block tabular-nums">
                  {(Number(topLink.clicks) || 0).toLocaleString('en-US')}{' '}
                  {isAr ? 'نقرة' : 'clicks'}
                  {lifetimeClicks > 0
                    ? ` (${Math.round(((Number(topLink.clicks) || 0) / lifetimeClicks) * 100)}%)`
                    : ''}
                </span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-slate-600 block">
                  {isAr ? 'لا توجد نقرات بعد' : 'No clicks yet'}
                </span>
                <span className="text-[11px] text-slate-600 font-semibold block">
                  {isAr ? 'سيظهر هنا الرابط الأعلى تفاعلاً' : 'Top link appears once clicked'}
                </span>
              </>
            )}
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>

        {/* 6. معدل النقر إلى الزيارة (CTR) */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-3 shadow-2xs">
          <div className="space-y-1 min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block">
              {isAr ? 'معدل النقر إلى الزيارة' : 'Click-Through Rate (CTR)'}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-emerald-700 block tabular-nums" dir="ltr">
              {ctr}%
            </span>
            <span className="text-[11px] text-slate-600 font-semibold block">
              {isAr ? 'النقرات ÷ المشاهدات' : 'Clicks ÷ Views'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Compact Secondary Engagement Strip (vCard, NFC, Inquiries) */}
      <div className="grid grid-cols-3 gap-3">
        <div className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block truncate">
              {isAr ? 'حفظ vCard' : 'vCard Saves'}
            </span>
            <span className="text-lg font-bold text-slate-900 tabular-nums" dir="ltr">
              {rangeStats.vcard.toLocaleString('en-US')}
            </span>
          </div>
          <Contact className="w-4 h-4 text-sky-600 shrink-0" />
        </div>
        <div className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block truncate">
              {isAr ? 'لمسات NFC' : 'NFC Taps'}
            </span>
            <span className="text-lg font-bold text-slate-900 tabular-nums" dir="ltr">
              {rangeStats.nfc.toLocaleString('en-US')}
            </span>
          </div>
          <Nfc className="w-4 h-4 text-amber-600 shrink-0" />
        </div>
        <div className="px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-slate-600 block truncate">
              {isAr ? 'رسائل الزبائن' : 'Inquiries'}
            </span>
            <span className="text-lg font-bold text-slate-900 tabular-nums" dir="ltr">
              {totalInquiriesCount.toLocaleString('en-US')}
            </span>
          </div>
          <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
        </div>
      </div>

      {/* Daily Charts Row: 7. إحصائيات الزوار & 8. إحصائيات النقرات */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DailyBarChart
          title={isAr ? 'إحصائيات الزوار' : 'Visitors Statistics'}
          subtitle={
            isAr
              ? `توزيع مشاهدات الصفحة يومياً (آخر ${chartWindowDays} يوماً)`
              : `Daily profile views (last ${chartWindowDays} days)`
          }
          points={chartSeries}
          metric="views"
          accentColor="#E11D48"
          accentBgClass="bg-pink-50 text-pink-600"
          isAr={isAr}
          icon={<Eye className="w-4 h-4" />}
        />

        <DailyBarChart
          title={isAr ? 'إحصائيات النقرات' : 'Clicks Statistics'}
          subtitle={
            isAr
              ? `توزيع نقرات الروابط يومياً (آخر ${chartWindowDays} يوماً)`
              : `Daily link clicks (last ${chartWindowDays} days)`
          }
          points={chartSeries}
          metric="clicks"
          accentColor="#0F172A"
          accentBgClass="bg-slate-100 text-slate-800"
          isAr={isAr}
          icon={<MousePointerClick className="w-4 h-4" />}
        />
      </div>

      {/* Breakdown Row: 9. مصدر الزيارات & 11. الزوار حسب الموقع الجغرافي */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* مصدر الزيارات */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </span>
                <span>{isAr ? 'مصدر الزيارات' : 'Traffic Sources'}</span>
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {isAr
                  ? 'من أين يصل الزوار إلى صفحتك (مباشر، إنستغرام، واتساب، QR، NFC...)'
                  : 'Where visitors arrive from (Direct, Instagram, WhatsApp, QR, NFC...)'}
              </p>
            </div>
            {totalSourceViews > 0 && (
              <span className="text-xs font-bold text-slate-700 tabular-nums" dir="ltr">
                {totalSourceViews.toLocaleString('en-US')}
              </span>
            )}
          </div>

          {breakdown.sources.length === 0 ? (
            <div className="py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1">
              <p className="text-xs font-bold text-slate-700">
                {isAr ? 'بانتظار تسجيل مصادر الزيارات' : 'Awaiting traffic source data'}
              </p>
              <p className="text-[11px] text-slate-600">
                {isAr
                  ? 'شارك رابط صفحتك أو رمز QR أو بطاقة NFC ليتم تصنيف كل مصدر دخول تلقائياً'
                  : 'Share your link, QR code, or NFC card to automatically classify each visit source'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {breakdown.sources.map((src) => {
                const meta = TRAFFIC_SOURCE_META[src.key] || TRAFFIC_SOURCE_META.other;
                const pct =
                  totalSourceViews > 0 ? Math.round((src.views / totalSourceViews) * 100) : 0;
                return (
                  <div key={src.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <span className="font-bold text-slate-800 truncate">
                          {isAr ? meta.labelAr : meta.labelEn}
                        </span>
                      </div>
                      <span className="font-extrabold text-slate-700 tabular-nums shrink-0" dir="ltr">
                        {src.views.toLocaleString('en-US')} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(pct, 4)}%`,
                          backgroundColor: meta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* الزوار حسب الموقع الجغرافي */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </span>
                <span>
                  {isAr ? 'الزوار حسب الموقع الجغرافي' : 'Visitors by Geographic Location'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {isAr
                  ? 'الدول التي يتفاعل منها جمهورك مع صفحتك العامة'
                  : 'Countries where your visitors open your public bio page'}
              </p>
            </div>
            {breakdown.countries.length > 0 && (
              <span className="text-xs font-bold text-sky-700 tabular-nums">
                {isAr
                  ? `${breakdown.countries.length} دولة`
                  : `${breakdown.countries.length} countries`}
              </span>
            )}
          </div>

          {breakdown.countries.length === 0 ? (
            <div className="py-10 px-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1">
              <p className="text-xs font-bold text-slate-700">
                {isAr ? 'بانتظار تسجيل الدول الجغرافية' : 'Awaiting geographic visitor data'}
              </p>
              <p className="text-[11px] text-slate-600">
                {isAr
                  ? 'سيتم عرض الدول والنسب المئوية للزوار تلقائياً مع كل زيارة جديدة'
                  : 'Visitor countries and percentages will appear automatically with each new visit'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {breakdown.countries.slice(0, 8).map((item, idx) => {
                const meta = getCountryMeta(item.code);
                const pct =
                  totalCountryViews > 0 ? Math.round((item.views / totalCountryViews) * 100) : 0;
                const barColor =
                  idx === 0 ? '#0284c7' : idx === 1 ? '#0ea5e9' : idx === 2 ? '#38bdf8' : '#94a3b8';
                return (
                  <div key={item.code} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base leading-none shrink-0">{meta.flag}</span>
                        <span className="font-bold text-slate-800 truncate">
                          {isAr ? meta.nameAr : meta.nameEn}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          {meta.code}
                        </span>
                      </div>
                      <span className="font-extrabold text-slate-700 tabular-nums shrink-0" dir="ltr">
                        {item.views.toLocaleString('en-US')} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(pct, 4)}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 10. إحصائيات الروابط والأيقونات */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-900 border border-slate-800 text-white space-y-5 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="space-y-0.5">
            <h3 className="text-sm sm:text-base font-black flex items-center gap-2 text-white">
              <Link2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {isAr ? 'إحصائيات الروابط والأيقونات' : 'Links & Social Icons Analytics'}
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              {isAr
                ? 'تحليل تفصيلي لنقرات كل رابط وأيقونة اجتماعية ونسبة مساهمتها في التفاعل.'
                : 'Detailed click breakdown across every bio link and social platform icon.'}
            </p>
          </div>
          <div className="text-xs font-extrabold text-slate-300 tabular-nums">
            {isAr
              ? `${sortedLinks.length} رابط · ${lifetimeClicks.toLocaleString('en-US')} نقرة`
              : `${sortedLinks.length} links · ${lifetimeClicks.toLocaleString('en-US')} clicks`}
          </div>
        </div>

        {/* Social Platform Icons Summary Grid */}
        {platformIconStats.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {platformIconStats.map((item) => {
              const share =
                lifetimeClicks > 0 ? Math.round((item.clicks / lifetimeClicks) * 100) : 0;
              return (
                <div
                  key={item.platformKey}
                  className="p-3 rounded-2xl bg-slate-800/75 border border-slate-700/80 flex items-center gap-2.5"
                >
                  <span
                    className="w-8 h-8 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0"
                    style={{ color: item.color }}
                  >
                    <BrandIcon platform={item.platformKey} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-slate-200 capitalize truncate">
                      {item.platformKey}
                    </div>
                    <div className="text-xs font-black text-white tabular-nums" dir="ltr">
                      {item.clicks.toLocaleString('en-US')}{' '}
                      <span className="text-[10px] font-semibold text-slate-400">({share}%)</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Per-Link Performance Bars */}
        {sortedLinks.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-800/50 border border-slate-700 text-center text-xs text-slate-400 font-bold">
            {isAr
              ? 'أضف روابطك واحفظ التغييرات لبدء تتبع النقرات مباشرة.'
              : 'Add and save links to start tracking live clicks.'}
          </div>
        ) : (
          <div className="space-y-4 pt-1">
            {sortedLinks.map((link) => {
              const clicks = Number(link.clicks) || 0;
              const pct = lifetimeClicks > 0 ? Math.round((clicks / lifetimeClicks) * 100) : 0;
              const barColor =
                link.platformKey === 'whatsapp'
                  ? '#22c55e'
                  : link.platformKey === 'instagram'
                    ? '#e1306c'
                    : link.platformKey === 'youtube'
                      ? '#ef4444'
                      : link.color && link.color !== '#000000'
                        ? link.color
                        : '#38bdf8';

              return (
                <div key={link.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center shrink-0"
                        style={{ color: barColor }}
                      >
                        <BrandIcon platform={link.platformKey} className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-bold text-slate-100 truncate">{link.title}</span>
                      {!link.isActive && (
                        <span className="text-[10px] text-slate-500 font-medium shrink-0">
                          · {isAr ? 'مخفي' : 'Hidden'}
                        </span>
                      )}
                    </div>
                    <div
                      className="font-mono font-extrabold tabular-nums shrink-0 whitespace-nowrap"
                      style={{ color: barColor }}
                    >
                      {clicks.toLocaleString('en-US')} {isAr ? 'نقرة' : 'clicks'} ({pct}%)
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(pct, clicks > 0 ? 4 : 0)}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Live Card Radial Overview */}
      <div className="p-5 sm:p-6 rounded-3xl bg-slate-50 text-slate-900 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700">
            {isAr ? 'معاينة حية لبطاقتك مع الأرقام الحالية' : 'Live Card Radial Overview'}
          </span>
          <span className="text-[11px] font-bold text-slate-600">
            {isAr ? rangeStats.periodLabelAr : rangeStats.periodLabelEn}
          </span>
        </div>

        <div className="relative flex flex-col md:flex-row items-center justify-center gap-6 py-2">
          <div className="w-32 h-32 rounded-full bg-white border border-slate-200 flex flex-col items-center justify-center text-center shadow-2xs shrink-0">
            <span className="text-[10px] font-bold tracking-widest uppercase text-slate-600">
              {isAr ? 'المشاهدات' : 'VIEWS'}
            </span>
            <span className="text-2xl font-bold text-slate-900 mt-1 tabular-nums" dir="ltr">
              {rangeStats.views.toLocaleString('en-US')}
            </span>
          </div>

          <div className="w-full max-w-[235px] shrink-0">
            <MobilePreviewMockup
              tenant={tenant}
              lang={lang}
              platformTemplates={platformTemplates}
              enableNicheWidgets={enableNicheWidgets}
              heightClass="h-[340px]"
            />
          </div>

          <div className="flex md:flex-col items-center gap-3 shrink-0">
            <div className="w-32 h-32 rounded-full bg-white border border-slate-200 flex flex-col items-center justify-center text-center shadow-2xs">
              <span className="text-[10px] font-bold tracking-widest uppercase text-slate-600">
                {isAr ? 'النقرات' : 'CLICKS'}
              </span>
              <span className="text-2xl font-bold text-slate-900 mt-1 tabular-nums" dir="ltr">
                {rangeStats.clicks.toLocaleString('en-US')}
              </span>
            </div>
            <div className="w-24 h-24 rounded-full bg-emerald-50 border border-emerald-200 flex flex-col items-center justify-center text-center">
              <span className="text-[9px] font-bold tracking-widest uppercase text-emerald-700">
                CTR
              </span>
              <span className="text-lg font-bold text-emerald-700 mt-0.5 tabular-nums" dir="ltr">
                {ctr}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
