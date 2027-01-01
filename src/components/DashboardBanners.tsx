import React, { useEffect, useState } from 'react';
import { getPublicProfileUrl, triggerWebShare } from '../utils/mobileIntegrations';
import { AppLang } from '../utils/i18n';
import {
  clearSafeFormDraft,
  loadSafeFormDraft,
  saveSafeFormDraft,
} from '../utils/uxStandards';
import { WebNfcConnectButton } from './WebNfcConnectButton';
import {
  Copy,
  Check,
  ExternalLink,
  Share2,
  Star,
  Gift,
  MessageCircle,
  Sparkles,
  X,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

/* ============================================================================
   1. Compact Page URL Bar (matches "رابط صفحتك:" screenshot)
   ============================================================================ */
interface PageUrlQuickBarProps {
  slug: string;
  displayName: string;
  lang: AppLang;
  onToast?: (msg: string) => void;
}

export const PageUrlQuickBar: React.FC<PageUrlQuickBarProps> = ({
  slug,
  displayName,
  lang,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const [copied, setCopied] = useState(false);
  const fullUrl = getPublicProfileUrl(slug);
  const displayUrl = fullUrl.replace(/^https?:\/\//, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      onToast?.(isAr ? 'تم نسخ رابط صفحتك بنجاح!' : 'Page URL copied!');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast?.(fullUrl);
    }
  };

  const handleShare = async () => {
    const shared = await triggerWebShare(
      displayName,
      isAr ? 'تفضل بزيارة صفحتي الذكية' : 'Visit my smart bio page',
      fullUrl
    );
    if (!shared) {
      await handleCopy();
    }
  };

  return (
    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <span className="text-xs font-extrabold text-slate-600 shrink-0">
        {isAr ? 'رابط صفحتك:' : 'Your Page URL:'}
      </span>

      <div
        className="flex-1 min-w-0 flex items-stretch rounded-full border border-slate-300 bg-white overflow-hidden shadow-2xs"
        dir="ltr"
      >
        <div className="flex-1 min-w-0 px-4 py-2 text-xs font-mono font-bold text-slate-800 truncate flex items-center">
          {displayUrl}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          title={isAr ? 'نسخ الرابط' : 'Copy link'}
          aria-label={isAr ? 'نسخ الرابط' : 'Copy link'}
          className="px-3.5 bg-slate-900 hover:bg-slate-800 text-white transition flex items-center justify-center cursor-pointer shrink-0"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
        <a
          href={fullUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={isAr ? 'فتح الصفحة' : 'Open page'}
          aria-label={isAr ? 'فتح الصفحة' : 'Open page'}
          className="px-3.5 bg-slate-700 hover:bg-slate-600 text-white transition flex items-center justify-center cursor-pointer shrink-0"
        >
          <ExternalLink className="w-4 h-4" />
        </a>
        <button
          type="button"
          onClick={handleShare}
          title={isAr ? 'مشاركة الرابط' : 'Share link'}
          aria-label={isAr ? 'مشاركة الرابط' : 'Share link'}
          className="px-3.5 bg-slate-500 hover:bg-slate-600 text-white transition flex items-center justify-center cursor-pointer shrink-0"
        >
          <Share2 className="w-4 h-4" />
        </button>
      </div>

      <WebNfcConnectButton
        lang={lang}
        className="px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
      />
    </div>
  );
};

/* ============================================================================
   2. Custom Design Team Promo Card (for Themes / القوالب والستايل والخطوط)
   ============================================================================ */
interface CustomDesignPromoCardProps {
  lang: AppLang;
  whatsappHref?: string;
  onGoToBilling: () => void;
}

export const CustomDesignPromoCard: React.FC<CustomDesignPromoCardProps> = ({
  lang,
  whatsappHref = 'https://wa.me/905000000000',
  onGoToBilling,
}) => {
  const isAr = lang === 'ar';
  return (
    <div className="rounded-3xl bg-white border border-slate-200 shadow-xs overflow-hidden grid grid-cols-1 md:grid-cols-12 items-center">
      <div className="md:col-span-8 p-5 space-y-3">
        <div className="space-y-0.5">
          <h3 className="text-sm sm:text-base font-black text-slate-900">
            {isAr
              ? 'خلّ فريق Linko Pro المحترف يصمم لك صفحة احترافية!'
              : 'Let the Linko Pro team design your custom page!'}
          </h3>
          <p className="text-xs font-bold text-slate-500">
            {isAr ? 'تبدأ الأسعار من 29$ فقط — تسليم جاهز للنشر' : 'Starting from $29 — turnkey delivery'}
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToBilling}
          className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-[11px] font-extrabold transition flex items-center gap-2 cursor-pointer w-fit"
        >
          <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {isAr
              ? 'أو احصل عليه مجاناً مع اشتراك PRO لمدة سنة'
              : 'Or get it FREE with an annual PRO plan'}
          </span>
          {isAr ? (
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500" />
          ) : (
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
          )}
        </button>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isAr ? 'تواصل معنا عبر واتساب' : 'Chat on WhatsApp'}</span>
          </a>
          <a
            href="/#templates"
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-extrabold transition flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{isAr ? 'شاهد الأمثلة' : 'View Examples'}</span>
          </a>
        </div>
      </div>

      {/* Dual angled phone previews */}
      <div className="md:col-span-4 h-44 md:h-full min-h-[168px] bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4 overflow-hidden">
        <div className="w-20 h-36 rounded-2xl bg-slate-900 p-1 shadow-xl transform -rotate-12 -translate-x-2 translate-y-2 border border-slate-700 overflow-hidden">
          <img
            src="/assets/templates/law-office.webp"
            alt=""
            width={160}
            height={288}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover rounded-xl"
          />
        </div>
        <div className="w-20 h-36 rounded-2xl bg-slate-900 p-1 shadow-2xl transform rotate-6 translate-x-2 border border-slate-700 overflow-hidden z-10">
          <img
            src="/assets/templates/perfume-oud.webp"
            alt=""
            width={160}
            height={288}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover rounded-xl"
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. Dismissible Platform Rating / Review Prompt Banner
   ============================================================================ */
interface FeedbackPromptBannerProps {
  tenantId: string;
  lang: AppLang;
  onToast?: (msg: string) => void;
}

export const FeedbackPromptBanner: React.FC<FeedbackPromptBannerProps> = ({
  tenantId,
  lang,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const storageKey = `linkin_review_prompt_v1_${tenantId || 'default'}`;

  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(storageKey) === '1';
    } catch {
      return false;
    }
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState(() => {
    const draft = loadSafeFormDraft<{ comment?: string }>(`feedback_${tenantId || 'default'}`);
    return typeof draft?.comment === 'string' ? draft.comment : '';
  });
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (submitted) return;
    if (comment.trim()) {
      saveSafeFormDraft(`feedback_${tenantId || 'default'}`, { rating, comment });
    } else {
      clearSafeFormDraft(`feedback_${tenantId || 'default'}`);
    }
  }, [comment, rating, submitted, tenantId]);

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // Ignore storage error
    }
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      window.localStorage.setItem(
        `${storageKey}_data`,
        JSON.stringify({ rating, comment: comment.trim(), at: new Date().toISOString() })
      );
      window.localStorage.setItem(storageKey, '1');
    } catch {
      // Ignore storage error
    }
    clearSafeFormDraft(`feedback_${tenantId || 'default'}`);
    setSubmitted(true);
    onToast?.(isAr ? 'شكراً لك! تم استلام تقييمك بنجاح' : 'Thank you for your feedback!');
    window.setTimeout(() => {
      setModalOpen(false);
      setDismissed(true);
    }, 1200);
  };

  return (
    <>
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 fill-amber-400" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              {isAr ? 'كيف تجربتك مع Linko Pro؟' : 'How is your experience with Linko Pro?'}
            </h4>
            <p className="text-[11px] text-slate-600">
              {isAr
                ? 'قيّمنا في دقيقة واحدة. رأيك يساعدنا على تطوير المنصة ويساعد غيرك على الاختيار.'
                : 'Rate us in a minute — your feedback helps us improve.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition cursor-pointer"
          >
            {isAr ? 'اكتب تقييمك' : 'Write Review'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition cursor-pointer"
          >
            {isAr ? 'لاحقاً' : 'Later'}
          </button>
        </div>
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 border border-slate-200 shadow-2xl relative text-start">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 start-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              aria-label={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>

            {submitted ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <h4 className="text-base font-bold text-slate-900">
                  {isAr ? 'شكراً جزيلاً لتقييمك!' : 'Thank you!'}
                </h4>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="text-center space-y-1 pt-1">
                  <h4 className="text-base font-bold text-slate-900">
                    {isAr ? 'قيّم تجربتك معنا' : 'Rate Your Experience'}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {isAr ? 'اختر عدد النجوم واكتب رأيك باختصار' : 'Pick a star rating and add a brief note'}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-2" dir="ltr">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer transition hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= rating
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={isAr ? 'ما أكثر شيء أعجبك أو تود إضافته؟' : 'What did you like most?'}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
                />

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer transition"
                >
                  {isAr ? 'إرسال التقييم' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
