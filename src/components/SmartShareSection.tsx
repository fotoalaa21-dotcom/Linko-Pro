import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppLang, pickLang } from '../utils/i18n';
import {
  detectNfcCapabilities,
  isNativeWebShareSupported,
  NfcErrorCode,
  sanitizePublicHttpsShareUrl,
  scanNfcTagUrl,
  triggerWebShare,
  writeNfcTagUrl,
} from '../utils/mobileIntegrations';
import { BrandIcon } from './BrandIcons';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Info,
  Nfc,
  QrCode,
  Share2,
  X,
} from 'lucide-react';

interface SmartShareSectionProps {
  shareUrl: string;
  displayName: string;
  description?: string;
  qrUrl: string;
  lang: AppLang;
  onCopySuccess?: () => void;
}

type NfcFlowState =
  | { mode: 'idle' }
  | { mode: 'writing' }
  | { mode: 'reading' }
  | { mode: 'write_success' }
  | { mode: 'read_success'; url: string }
  | { mode: 'error'; message: string };

function getNfcErrorMessage(code: NfcErrorCode | undefined, lang: AppLang): string {
  switch (code) {
    case 'permission':
      return pickLang(
        lang,
        'تم رفض إذن NFC أو إلغاؤه. اسمح للمتصفح بالوصول إلى NFC ثم أعد المحاولة.',
        'NFC permission was denied or cancelled. Allow NFC access in your browser and try again.',
        'NFC izni reddedildi veya iptal edildi. Tarayıcıdan NFC izni verip tekrar deneyin.'
      );
    case 'disabled_or_missing':
      return pickLang(
        lang,
        'الميزة غير متاحة أو خدمة NFC متوقفة في إعدادات الجهاز. فعّل NFC وتأكد من دعم الهاتف.',
        'NFC is unavailable or turned off in device settings. Enable NFC and confirm hardware support.',
        'NFC kullanılamıyor veya cihaz ayarlarında kapalı. NFC’yi açıp donanım desteğini kontrol edin.'
      );
    case 'iframe_blocked':
      return pickLang(
        lang,
        'لا يمكن تشغيل NFC داخل إطار مضمّن أو معاينة. افتح الصفحة مباشرةً في متصفح Chrome.',
        'NFC cannot run inside an embedded frame or preview. Open this page directly in Chrome.',
        'NFC gömülü pencere veya önizlemede çalışmaz. Sayfayı doğrudan Chrome tarayıcısında açın.'
      );
    case 'busy':
      return pickLang(
        lang,
        'هناك عملية NFC أخرى قيد التنفيذ حالياً. ألغها وانتظر لحظة ثم أعد المحاولة.',
        'Another NFC operation is already active. Cancel it and try again in a moment.',
        'Şu anda başka bir NFC işlemi sürüyor. İptal edip biraz sonra tekrar deneyin.'
      );
    case 'invalid_url':
      return pickLang(
        lang,
        'لا يمكن إرسال إلا الروابط العامة الآمنة التي تبدأ بـ https:// فقط.',
        'Only valid public HTTPS links (https://) can be shared via NFC.',
        'NFC ile yalnızca geçerli herkese açık https:// bağlantıları paylaşılabilir.'
      );
    case 'empty':
      return pickLang(
        lang,
        'البطاقة التي تمت قراءتها لا تحتوي على رابط ويب صالح.',
        'The scanned NFC tag does not contain a valid web link.',
        'Okunan NFC etiketi geçerli bir web bağlantısı içermiyor.'
      );
    case 'abort':
      return pickLang(
        lang,
        'تم إلغاء عملية NFC.',
        'NFC operation was cancelled.',
        'NFC işlemi iptal edildi.'
      );
    default:
      return pickLang(
        lang,
        'تعذّر إتمام الاتصال عبر NFC. قرّب البطاقة من ظهر الهاتف وثبّتها لحظة ثم حاول مجدداً.',
        'Could not complete NFC transfer. Hold the card steady near the back of the phone and retry.',
        'NFC işlemi tamamlanamadı. Kartı telefonun arkasına yaklaştırıp sabit tutun ve tekrar deneyin.'
      );
  }
}

export const SmartShareSection: React.FC<SmartShareSectionProps> = ({
  shareUrl,
  displayName,
  description = '',
  qrUrl,
  lang,
  onCopySuccess,
}) => {
  const isRtl = lang === 'ar';
  const [copied, setCopied] = useState(false);
  const [showQrPanel, setShowQrPanel] = useState(true);
  const [nfcState, setNfcState] = useState<NfcFlowState>({ mode: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

  const capabilities = useMemo(() => detectNfcCapabilities(), []);
  const safeHttpsUrl = useMemo(() => sanitizePublicHttpsShareUrl(shareUrl), [shareUrl]);
  const hasNativeShare = useMemo(() => isNativeWebShareSupported(), []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const cancelNfc = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setNfcState({ mode: 'idle' });
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const temp = document.createElement('textarea');
        temp.value = shareUrl;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      onCopySuccess?.();
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    const shared = await triggerWebShare(
      displayName,
      description ||
        pickLang(
          lang,
          `تفضل بزيارة صفحة ${displayName}`,
          `Check out ${displayName}`,
          `${displayName} sayfasını ziyaret edin`
        ),
      shareUrl
    );
    if (!shared) {
      await handleCopyLink();
    }
  };

  const handleWriteNfcTag = async () => {
    if (!capabilities.canWriteNfcTags) return;
    if (!safeHttpsUrl) {
      setNfcState({ mode: 'error', message: getNfcErrorMessage('invalid_url', lang) });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setNfcState({ mode: 'writing' });

    const res = await writeNfcTagUrl(safeHttpsUrl, { signal: controller.signal });
    if (controller.signal.aborted) return;

    if (res.ok) {
      setNfcState({ mode: 'write_success' });
    } else if (res.errorCode === 'abort') {
      setNfcState({ mode: 'idle' });
    } else {
      setNfcState({ mode: 'error', message: getNfcErrorMessage(res.errorCode, lang) });
    }
  };

  const handleReadNfcTag = async () => {
    if (!capabilities.canReadNfcTags) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setNfcState({ mode: 'reading' });

    const res = await scanNfcTagUrl(controller.signal);
    if (controller.signal.aborted) return;

    if (res.ok && res.url) {
      setNfcState({ mode: 'read_success', url: res.url });
    } else if (res.errorCode === 'abort') {
      setNfcState({ mode: 'idle' });
    } else {
      setNfcState({ mode: 'error', message: getNfcErrorMessage(res.errorCode, lang) });
    }
  };

  const handleDownloadQr = () => {
    if (!qrUrl) return;
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `${(displayName || 'smart-share').replace(/[^\p{L}\p{N}_-]+/gu, '-').slice(0, 32)}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const incompatibilityReason = (() => {
    switch (capabilities.reasonCode) {
      case 'insecure_context':
        return pickLang(
          lang,
          'يتطلب Web NFC اتصالاً آمناً عبر HTTPS.',
          'Web NFC requires a secure HTTPS connection.',
          'Web NFC güvenli bir HTTPS bağlantısı gerektirir.'
        );
      case 'iframe_restricted':
        return pickLang(
          lang,
          'أنت تتصفح داخل نافذة مضمّنة أو محاكي يمنع الوصول المباشر إلى NFC. افتح الرابط مباشرةً في Chrome على Android.',
          'This page is inside an embedded frame or preview that blocks direct NFC access. Open directly in Chrome on Android.',
          'Bu sayfa NFC erişimini engelleyen gömülü bir pencerede açıldı. Doğrudan Android Chrome’da açın.'
        );
      case 'ios_restricted':
        return pickLang(
          lang,
          'متصفحات iPhone (Safari وChrome على iOS) لا تدعم Web NFC ولا تسمح بمحاكاة بطاقة NFC من الموقع.',
          'iPhone browsers (Safari & Chrome on iOS) do not support Web NFC or virtual NFC card emulation.',
          'iPhone tarayıcıları (iOS Safari ve Chrome) Web NFC veya sanal NFC kart emülasyonunu desteklemez.'
        );
      case 'desktop_unsupported':
        return pickLang(
          lang,
          'متصفحات الحاسوب لا تدعم قراءة أو كتابة NFC مباشرة. استخدم رمز QR أو انسخ الرابط لمشاركته فوراً.',
          'Desktop browsers do not support direct NFC read/write. Use the QR code or copy the link instead.',
          'Masaüstü tarayıcılar doğrudan NFC okuma/yazma desteklemez. Bunun yerine QR kodu kullanın veya bağlantıyı kopyalayın.'
        );
      default:
        return pickLang(
          lang,
          'هذا المتصفح لا يدعم Web NFC حالياً (مدعوم في Chrome وEdge على أجهزة Android المزوّدة بشريحة NFC).',
          'This browser does not support Web NFC (available on Chrome/Edge for Android with NFC hardware).',
          'Bu tarayıcı Web NFC desteklemiyor (NFC donanımlı Android Chrome/Edge’de kullanılabilir).'
        );
    }
  })();

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(
    pickLang(
      lang,
      `تفضل بزيارة صفحة ${displayName}`,
      `Check out ${displayName}`,
      `${displayName} sayfasını ziyaret edin`
    )
  );
  const shareChannels = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
      color: '#25D366',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      color: '#26A5E4',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      color: '#1877F2',
    },
    {
      id: 'twitter',
      label: 'X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}`,
      color: '#0f172a',
    },
  ];

  return (
    <section
      dir={isRtl ? 'rtl' : 'ltr'}
      className="space-y-4 text-start"
      aria-label={pickLang(lang, 'المشاركة الذكية', 'Smart Share', 'Akıllı Paylaşım')}
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Share2 className="w-4 h-4" />
          </span>
          <div>
            <h4 className="text-sm font-black text-slate-900 leading-tight">
              {pickLang(lang, 'المشاركة الذكية', 'Smart Share', 'Akıllı Paylaşım')}
            </h4>
            <p className="text-[11px] text-slate-500">
              {pickLang(
                lang,
                'اختر الطريقة الأنسب لجهازك لمشاركة الرابط العام فقط',
                'Pick the best way on your device to share your public link only',
                'Yalnızca herkese açık bağlantınızı cihazınıza uygun şekilde paylaşın'
              )}
            </p>
          </div>
        </div>
      </div>

      {/* 1. NFC Share Card (Honest Browser Detection: Tag Read/Write vs HCE) */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                capabilities.canWriteNfcTags
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              <Nfc className="w-4 h-4" />
            </span>
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h5 className="text-xs font-extrabold text-slate-900">
                  {pickLang(lang, 'مشاركة عبر NFC', 'Share via NFC', 'NFC ile Paylaş')}
                </h5>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    capabilities.canWriteNfcTags
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {capabilities.canWriteNfcTags
                    ? pickLang(lang, 'بطاقات NTAG فقط', 'Tags Only', 'Yalnızca Etiket')
                    : pickLang(lang, 'غير متاح في هذا المتصفح', 'Unavailable Here', 'Bu Tarayıcıda Yok')}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {pickLang(
                  lang,
                  'المتصفحات لا تدعم محاكاة بطاقة NFC (HCE) للمشاركة المباشرة بين هاتفين دون بطاقة؛ استخدم QR أدناه للمشاركة الفورية بين أي هاتفين.',
                  'Web browsers do not support HCE virtual card emulation for direct phone-to-phone NFC sharing. Use QR Code below for instant phone-to-phone sharing.',
                  'Web tarayıcıları, iki telefon arasında doğrudan NFC paylaşımı için sanal kart emülasyonunu (HCE) desteklemez. Anlık paylaşım için aşağıdaki QR kodu kullanın.'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* If browser genuinely supports Web NFC tag read/write */}
        {capabilities.canWriteNfcTags ? (
          <div className="space-y-2.5">
            {nfcState.mode === 'idle' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleWriteNfcTag()}
                  disabled={!safeHttpsUrl}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Nfc className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {pickLang(
                      lang,
                      'كتابة الرابط على بطاقة NFC',
                      'Write Link to NFC Tag',
                      'Bağlantıyı NFC Etiketine Yaz'
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleReadNfcTag()}
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Nfc className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                  <span>
                    {pickLang(lang, 'قراءة بطاقة NFC', 'Read NFC Tag', 'NFC Etiketi Oku')}
                  </span>
                </button>
              </div>
            )}

            {(nfcState.mode === 'writing' || nfcState.mode === 'reading') && (
              <div className="rounded-xl bg-white border border-emerald-200 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-start">
                  <div className="relative w-8 h-8 rounded-full bg-emerald-50 border border-emerald-300 flex items-center justify-center text-emerald-600 shrink-0">
                    <span className="absolute inset-0 rounded-full border border-emerald-400 animate-ping opacity-40" />
                    <Nfc className="w-4 h-4 relative z-10" />
                  </div>
                  <p className="text-[11px] font-bold text-slate-800 leading-snug">
                    {nfcState.mode === 'writing'
                      ? pickLang(
                          lang,
                          'قرّب بطاقة NFC فارغة أو قابلة للكتابة من ظهر هاتفك الآن...',
                          'Hold a writable NFC tag near the back of your phone now...',
                          'Yazılabilir bir NFC etiketini telefonunuzun arkasına yaklaştırın...'
                        )
                      : pickLang(
                          lang,
                          'قرّب بطاقة NFC متوافقة من ظهر هاتفك لقراءة رابطها...',
                          'Hold a compatible NFC tag near the back of your phone to read it...',
                          'Bağlantısını okumak için uyumlu bir NFC etiketini telefonun arkasına yaklaştırın...'
                        )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={cancelNfc}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                  aria-label={pickLang(lang, 'إلغاء', 'Cancel', 'İptal')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {nfcState.mode === 'write_success' && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between gap-2 text-emerald-900">
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {pickLang(
                      lang,
                      'تمت كتابة الرابط العام على البطاقة بنجاح. يمكن لأي هاتف لمسها لفتح الصفحة.',
                      'Public link written to the NFC tag successfully. Any NFC phone can tap to open it.',
                      'Herkese açık bağlantı NFC etiketine başarıyla yazıldı.'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setNfcState({ mode: 'idle' })}
                  className="text-[11px] font-extrabold text-emerald-700 underline cursor-pointer shrink-0"
                >
                  {pickLang(lang, 'تم', 'Done', 'Tamam')}
                </button>
              </div>
            )}

            {nfcState.mode === 'read_success' && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-2 text-emerald-900">
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {pickLang(
                      lang,
                      'تمت قراءة الرابط بنجاح:',
                      'Link read successfully:',
                      'Bağlantı başarıyla okundu:'
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={nfcState.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{pickLang(lang, 'فتح الرابط', 'Open Link', 'Bağlantıyı Aç')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setNfcState({ mode: 'idle' })}
                    className="py-2 px-3 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer"
                  >
                    {pickLang(lang, 'إغلاق', 'Dismiss', 'Kapat')}
                  </button>
                </div>
              </div>
            )}

            {nfcState.mode === 'error' && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 space-y-2 text-rose-900">
                <div className="flex items-start gap-2 text-[11px] font-bold leading-snug">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{nfcState.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setNfcState({ mode: 'idle' })}
                  className="text-[11px] font-extrabold text-rose-700 underline cursor-pointer"
                >
                  {pickLang(lang, 'إعادة المحاولة', 'Try Again', 'Tekrar Dene')}
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Non-executable honest explanation when Web NFC is unsupported */
          <div className="rounded-xl bg-white border border-amber-200/80 p-2.5 flex items-start gap-2 text-[11px] text-slate-700 leading-relaxed">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{incompatibilityReason}</span>
          </div>
        )}
      </div>

      {/* 2. QR Code Share (Universal instant phone-to-phone alternative) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowQrPanel((prev) => !prev)}
            className="flex items-center gap-2 text-xs font-extrabold text-slate-900 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-slate-700" />
            <span>
              {pickLang(
                lang,
                'مشاركة عبر QR Code',
                'Share via QR Code',
                'QR Kod ile Paylaş'
              )}
            </span>
          </button>
          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
            {pickLang(lang, 'Android و iPhone', 'Android & iPhone', 'Android ve iPhone')}
          </span>
        </div>

        {showQrPanel && qrUrl && (
          <div className="flex items-center gap-3 pt-1">
            <img
              src={qrUrl}
              alt="QR Code"
              width={80}
              height={80}
              loading="lazy"
              decoding="async"
              className="w-20 h-20 rounded-xl border border-slate-200 p-1 bg-white shrink-0"
            />
            <div className="flex-1 space-y-2 text-start">
              <p className="text-[11px] text-slate-600 leading-snug">
                {pickLang(
                  lang,
                  'وجّه كاميرا أي هاتف نحو الرمز لفتح الصفحة فوراً دون الحاجة لتطبيق.',
                  'Point any phone camera at this code to open the page instantly.',
                  'Sayfayı anında açmak için herhangi bir telefon kamerasını bu koda doğrultun.'
                )}
              </p>
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{pickLang(lang, 'حفظ صورة QR', 'Save QR', 'QR Kaydet')}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. Copy Public Link */}
      <div className="space-y-1.5">
        <div
          dir="ltr"
          className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-600 truncate text-start"
        >
          {shareUrl}
        </div>
        <button
          type="button"
          onClick={() => void handleCopyLink()}
          className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          <span>
            {copied
              ? pickLang(lang, 'تم نسخ الرابط!', 'Copied!', 'Bağlantı Kopyalandı!')
              : pickLang(lang, 'نسخ الرابط', 'Copy Link', 'Bağlantıyı Kopyala')}
          </span>
        </button>
      </div>

      {/* 4. Share via Apps */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-slate-900">
            {pickLang(
              lang,
              'مشاركة عبر التطبيقات',
              'Share via Apps',
              'Uygulamalarla Paylaş'
            )}
          </span>
          {hasNativeShare && (
            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex items-center gap-1 py-1 px-2.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 text-[11px] font-extrabold transition cursor-pointer"
            >
              <Share2 className="w-3 h-3" />
              <span>{pickLang(lang, 'قائمة الهاتف', 'System Share', 'Telefon Menüsü')}</span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-3.5 py-1" dir="ltr">
          {shareChannels.map((ch) => (
            <a
              key={ch.id}
              href={ch.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1 group"
            >
              <span
                className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-slate-200 flex items-center justify-center transition"
                style={{ color: ch.color }}
              >
                <BrandIcon platform={ch.id} className="w-4.5 h-4.5" />
              </span>
              <span className="text-[10px] font-bold text-slate-500">{ch.label}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
