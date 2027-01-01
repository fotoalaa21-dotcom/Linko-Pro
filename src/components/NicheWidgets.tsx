import React, { useMemo, useState } from 'react';
import { INDUSTRY_ACTIVITY_TEMPLATES, IndustryActivityTemplate } from '../data/industryTemplates';
import { TenantProfile } from '../types';
import { sanitizeHref, sanitizeMediaUrl } from '../utils/urlSecurity';
import { AppLang } from '../utils/i18n';
import {
  Calendar,
  MapPin,
  Play,
  Pause,
  Youtube,
  HeartHandshake,
  Clock,
  ArrowUpRight,
  Navigation,
  X,
  Image as ImageIcon,
} from 'lucide-react';

export function resolveMatchedTemplate(
  tenant: Pick<TenantProfile, 'templateId' | 'businessActivity'>,
  customTemplates?: IndustryActivityTemplate[]
): IndustryActivityTemplate | undefined {
  const key = tenant.templateId || tenant.businessActivity;
  if (!key) return undefined;
  const pool = customTemplates && customTemplates.length > 0 ? customTemplates : INDUSTRY_ACTIVITY_TEMPLATES;
  return pool.find((t) => t.id === key) || INDUSTRY_ACTIVITY_TEMPLATES.find((t) => t.id === key);
}

function isCurrentlyOpen(openHour: number, closeHour: number): boolean {
  const nowHour = new Date().getHours();
  if (openHour === closeHour) return true;
  if (openHour < closeHour) {
    return nowHour >= openHour && nowHour < closeHour;
  }
  // Wraps past midnight (e.g., 10:00 to 02:00)
  return nowHour >= openHour || nowHour < closeHour;
}

function extractSafeYouTubeId(rawId?: string, rawUrl?: string): string | null {
  if (rawId && /^[a-zA-Z0-9_-]{11}$/.test(rawId.trim())) {
    return rawId.trim();
  }
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const embedMatch = u.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch?.[1]) return embedMatch[1];
  } catch {
    return null;
  }
  return null;
}

interface NicheBlocksProps {
  tenant: TenantProfile;
  template?: IndustryActivityTemplate;
  lang: AppLang;
  compact?: boolean;
  cardBg: string;
  cardBorder: string;
  textColor: string;
  accentColor: string;
}

export const NicheBlocks: React.FC<NicheBlocksProps> = ({
  template,
  lang,
  compact = false,
  cardBg,
  cardBorder,
  textColor,
  accentColor,
}) => {
  const isAr = lang === 'ar';
  const [isPlayingTrack, setIsPlayingTrack] = useState(false);
  const [showYoutubePlayer, setShowYoutubePlayer] = useState(false);
  const [failedGalleryIndices, setFailedGalleryIndices] = useState<Record<number, boolean>>({});
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const meta = template?.meta;

  const openNow = useMemo(() => {
    if (!meta?.workingHours) return null;
    return isCurrentlyOpen(meta.workingHours.openHour, meta.workingHours.closeHour);
  }, [meta?.workingHours]);

  const validGalleryImages = useMemo(() => {
    if (!meta?.galleryImages || meta.galleryImages.length === 0) return [];
    return meta.galleryImages
      .map((url) => sanitizeMediaUrl(url, 'image'))
      .filter((url, idx) => Boolean(url) && !failedGalleryIndices[idx]);
  }, [meta?.galleryImages, failedGalleryIndices]);

  const safeYouTubeId = useMemo(
    () => extractSafeYouTubeId(meta?.youtubeEmbedId, meta?.youtubeVideoUrl),
    [meta?.youtubeEmbedId, meta?.youtubeVideoUrl]
  );

  if (!meta && (!template?.stats || template.stats.length === 0)) {
    return null;
  }

  return (
    <div className={compact ? 'space-y-2 mb-3' : 'space-y-3.5 mb-6'}>
      {/* Live Working Hours + Open Now / Closed Card */}
      {meta?.workingHours && (
        <div
          className={`${compact ? 'px-2.5 py-2 rounded-xl' : 'p-3.5 rounded-2xl'} shadow-sm`}
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`${compact ? 'w-6 h-6 rounded-lg' : 'w-9 h-9 rounded-xl'} flex items-center justify-center shrink-0`}
                style={{ backgroundColor: `${accentColor}1f`, color: accentColor }}
              >
                <Clock className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
              </div>
              <div className="min-w-0 text-start">
                <div className={`${compact ? 'text-[10px]' : 'text-xs'} font-black truncate`}>
                  {isAr
                    ? meta.workingHours.labelAr || 'ساعات العمل'
                    : meta.workingHours.labelEn || 'Working Hours'}
                </div>
                {!compact && (
                  <div className="text-[11px] opacity-75 truncate">
                    {isAr ? meta.workingHours.daysAr : meta.workingHours.daysEn}
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 text-end">
              <span
                className={`inline-block ${compact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2.5 py-0.5 text-[11px]'} rounded-lg font-extrabold ${
                  openNow
                    ? 'bg-emerald-600/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-600/15 text-rose-600 dark:text-rose-400'
                }`}
              >
                {openNow
                  ? isAr
                    ? 'مفتوح الآن'
                    : 'Open Now'
                  : isAr
                    ? 'مغلق الآن'
                    : 'Closed Now'}
              </span>
              <div
                className={`${compact ? 'text-[9px] mt-0.5' : 'text-[11px] mt-1'} font-mono font-bold tabular-nums opacity-80`}
                dir="ltr"
              >
                {meta.workingHours.hoursText}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Google Maps Location Card */}
      {meta?.locationCard && !compact && (
        <a
          href={sanitizeHref(meta.locationCard.mapsUrl, true)}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[56px] p-3.5 rounded-2xl flex items-center justify-between gap-3 shadow-sm transition active:scale-[0.99] hover:opacity-95"
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: `${accentColor}1f`, color: accentColor }}
            >
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0 text-start">
              <div className="text-xs font-black truncate">
                {isAr ? meta.locationCard.titleAr : meta.locationCard.titleEn}
              </div>
              <div className="text-[11px] opacity-75 truncate">
                {isAr ? meta.locationCard.addressAr : meta.locationCard.addressEn}
              </div>
            </div>
          </div>
          <div
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold"
            style={{ backgroundColor: `${accentColor}1c`, color: accentColor }}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{isAr ? 'الخريطة' : 'Map'}</span>
          </div>
        </a>
      )}

      {/* Wedding / Event Countdown + Venue + RSVP */}
      {(meta?.countdownDays || meta?.eventDate || meta?.eventVenue) && (
        <div
          className={`${compact ? 'p-2.5 rounded-xl' : 'p-4 rounded-2xl'} text-center space-y-2 shadow-sm`}
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {typeof meta.countdownDays === 'number' && (
              <span
                className={`${compact ? 'px-2 py-0.5 text-[9px]' : 'px-3 py-1 text-xs'} rounded-full font-mono font-black tabular-nums text-white`}
                style={{ backgroundColor: accentColor }}
                dir="ltr"
              >
                {meta.countdownDays} DAYS LEFT
              </span>
            )}
            {meta.eventDate && (
              <span className={`${compact ? 'text-[9px]' : 'text-xs'} font-bold flex items-center gap-1 opacity-85`} dir="ltr">
                <Calendar className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'} />
                <span>{meta.eventDate}</span>
              </span>
            )}
          </div>

          {meta.eventVenue && (
            <p className={`${compact ? 'text-[9px]' : 'text-xs'} font-semibold opacity-80 flex items-center justify-center gap-1`}>
              <MapPin className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
              <span>{meta.eventVenue}</span>
            </p>
          )}

          {meta.rsvpLabel && meta.rsvpUrl && !compact && (
            <a
              href={sanitizeHref(meta.rsvpUrl, true)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-white text-xs font-extrabold shadow-sm hover:opacity-95 transition"
              style={{ backgroundColor: accentColor }}
            >
              <span>{meta.rsvpLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Musician / Podcaster Mini Player */}
      {meta?.audioTrack && (
        <div
          className={`${compact ? 'p-2.5 rounded-xl' : 'p-3.5 rounded-2xl'} flex items-center justify-between gap-2.5 shadow-sm`}
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setIsPlayingTrack((p) => !p)}
              className={`${compact ? 'w-7 h-7' : 'w-11 h-11'} rounded-full flex items-center justify-center text-white shrink-0 shadow cursor-pointer transition active:scale-95`}
              style={{ backgroundColor: accentColor }}
              aria-label={isPlayingTrack ? 'Pause' : 'Play'}
            >
              {isPlayingTrack ? (
                <Pause className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
              ) : (
                <Play className={compact ? 'w-3 h-3' : 'w-4 h-4'} />
              )}
            </button>
            <div className="min-w-0 text-start">
              <div className={`${compact ? 'text-[10px]' : 'text-xs'} font-black truncate`}>
                {meta.audioTrack.title}
              </div>
              <div className={`${compact ? 'text-[8px]' : 'text-[11px]'} opacity-70 truncate`}>
                {meta.audioTrack.artist}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-mono tabular-nums opacity-75`} dir="ltr">
              {isPlayingTrack ? 'PLAYING' : meta.audioTrack.duration}
            </span>
            {meta.audioTrack.externalUrl && !compact && (
              <a
                href={sanitizeHref(meta.audioTrack.externalUrl, true)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/5 hover:bg-black/10 transition"
                aria-label={meta.audioTrack.platformLabel || 'Listen'}
              >
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Musician Concert Dates */}
      {meta?.concertDates && meta.concertDates.length > 0 && !compact && (
        <div
          className="p-3.5 rounded-2xl space-y-2 shadow-sm"
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="text-[11px] font-black opacity-80 flex items-center justify-between">
            <span>{isAr ? 'مواعيد الحفلات القادمة' : 'Upcoming Tour Dates'}</span>
            <Calendar className="w-3.5 h-3.5 opacity-60" />
          </div>
          <div className="divide-y divide-current/10">
            {meta.concertDates.map((c, idx) => (
              <div key={`${c.city}-${idx}`} className="py-1.5 flex items-center justify-between text-xs">
                <span className="font-mono font-black tabular-nums px-2 py-0.5 rounded bg-current/10 text-[10px]" dir="ltr">
                  {c.date}
                </span>
                <span className="font-bold truncate px-2">{c.venue}</span>
                <span className="text-[11px] opacity-75 font-bold shrink-0">{c.city}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Featured YouTube Video Card (Inline Embed Toggle + External Link) */}
      {(meta?.youtubeVideoUrl || safeYouTubeId) && !compact && (
        <div
          className="rounded-2xl overflow-hidden shadow-sm"
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="p-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                <Youtube className="w-5 h-5" />
              </div>
              <div className="min-w-0 text-start">
                <div className="text-xs font-black truncate">
                  {meta?.youtubeTitle || (isAr ? 'شاهد الفيديو التعريفي على YouTube' : 'Featured YouTube Video')}
                </div>
                <div className="text-[10px] opacity-70">
                  {isAr ? 'معاينة مباشرة داخل الصفحة' : 'Watch directly or on YouTube'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {safeYouTubeId && (
                <button
                  type="button"
                  onClick={() => setShowYoutubePlayer((prev) => !prev)}
                  className="min-h-[36px] px-3 rounded-xl text-[11px] font-extrabold text-white cursor-pointer transition active:scale-95"
                  style={{ backgroundColor: accentColor }}
                >
                  {showYoutubePlayer ? (isAr ? 'إغلاق' : 'Close') : isAr ? 'تشغيل' : 'Watch'}
                </button>
              )}
              {meta?.youtubeVideoUrl && (
                <a
                  href={sanitizeHref(meta.youtubeVideoUrl, true)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-black/5 hover:bg-black/10 transition"
                  aria-label="Open on YouTube"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {showYoutubePlayer && safeYouTubeId && (
            <div className="aspect-video w-full bg-black border-t border-black/10">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${safeYouTubeId}`}
                title={meta?.youtubeTitle || 'YouTube video player'}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
          )}
        </div>
      )}

      {/* Mini Photo Gallery Strip */}
      {validGalleryImages.length > 0 && !compact && (
        <div
          className="p-3 rounded-2xl space-y-2.5 shadow-sm"
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="flex items-center justify-between text-[11px] font-black opacity-85">
            <span className="flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span>{isAr ? 'معرض الصور' : 'Photo Gallery'}</span>
            </span>
            <span className="text-[10px] font-mono tabular-nums opacity-65">
              {validGalleryImages.length}
            </span>
          </div>
          <div className={`grid gap-2 ${validGalleryImages.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {validGalleryImages.slice(0, 3).map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setLightboxImage(imgUrl)}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-black/10 cursor-pointer focus:outline-none focus:ring-2"
                aria-label={isAr ? `عرض الصورة ${idx + 1}` : `View photo ${idx + 1}`}
              >
                <img
                  src={imgUrl}
                  alt=""
                  width={240}
                  height={180}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedGalleryIndices((prev) => ({ ...prev, [idx]: true }))}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fitness Packages */}
      {meta?.fitnessPackages && meta.fitnessPackages.length > 0 && !compact && (
        <div className="grid grid-cols-2 gap-2.5">
          {meta.fitnessPackages.map((pkg, idx) => (
            <div
              key={`pkg-${idx}`}
              className="p-3 rounded-2xl space-y-1 text-start shadow-sm"
              style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
            >
              <span
                className="inline-block px-2 py-0.5 rounded-lg text-[10px] font-mono font-black tabular-nums text-white"
                style={{ backgroundColor: accentColor }}
                dir="ltr"
              >
                {pkg.price}
              </span>
              <div className="text-xs font-black leading-snug">{pkg.title}</div>
              <div className="text-[10px] opacity-70">{pkg.note}</div>
            </div>
          ))}
        </div>
      )}

      {/* Donation Progress Card (Nonprofit) */}
      {meta?.donationGoal && (
        <div
          className={`${compact ? 'p-2.5 rounded-xl' : 'p-3.5 rounded-2xl'} space-y-1.5 shadow-sm`}
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="flex items-center justify-between text-[11px] font-black">
            <span className="flex items-center gap-1">
              <HeartHandshake className="w-3.5 h-3.5" style={{ color: accentColor }} />
              <span>{isAr ? 'هدف الحملة الخيرية' : 'Campaign Goal'}</span>
            </span>
            <span className="font-mono tabular-nums" dir="ltr">
              {meta.donationGoal.raised} / {meta.donationGoal.target}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-black/10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.min(100, Math.max(0, meta.donationGoal.percent))}%`, backgroundColor: accentColor }}
            />
          </div>
        </div>
      )}

      {/* Prayer Times Schedule (Islamic Content) */}
      {meta?.prayerSchedule && meta.prayerSchedule.length > 0 && (
        <div
          className={`${compact ? 'p-2 rounded-xl' : 'p-3.5 rounded-2xl'} space-y-2 shadow-sm`}
          style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
        >
          <div className="flex items-center justify-between text-[10px] font-black opacity-80">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" style={{ color: accentColor }} />
              <span>{isAr ? 'مواقيت الصلاة اليوم' : 'Prayer Times'}</span>
            </span>
            <span>UTC+3</span>
          </div>
          <div className="grid grid-cols-5 gap-1 text-center">
            {meta.prayerSchedule.map((p) => (
              <div key={p.name} className="p-1 rounded-lg bg-black/5">
                <div className="text-[9px] font-bold opacity-80">{p.name}</div>
                <div className="text-[10px] font-mono font-black tabular-nums" dir="ltr">{p.time}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Niche Stats Strip */}
      {template?.stats && template.stats.length > 0 && !compact && !meta?.prayerSchedule && !meta?.countdownDays && (
        <div className="grid grid-cols-3 gap-2">
          {template.stats.slice(0, 3).map((st, idx) => (
            <div
              key={`st-${idx}`}
              className="p-2.5 rounded-2xl text-center shadow-xs"
              style={{ backgroundColor: cardBg, border: cardBorder, color: textColor }}
            >
              <div className="text-xs font-mono font-black tabular-nums" style={{ color: accentColor }} dir="ltr">
                {st.value}
              </div>
              <div className="text-[10px] opacity-75 font-bold truncate">{st.labelAr}</div>
            </div>
          ))}
        </div>
      )}

      {/* Inline Gallery Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 end-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer transition"
            aria-label={isAr ? 'إغلاق الصورة' : 'Close photo'}
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt=""
            width={1200}
            height={900}
            decoding="async"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[82vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
