import React, { useEffect, useRef, useState } from 'react';
import { isWebNfcSupported, scanNfcTagUrl } from '../utils/mobileIntegrations';
import { pickLang, AppLang } from '../utils/i18n';
import { AlertCircle, CheckCircle2, Nfc, X } from 'lucide-react';

interface WebNfcConnectButtonProps {
  lang: AppLang;
  className?: string;
  labelAr?: string;
  labelEn?: string;
  onDetectedUrl?: (url: string) => void;
}

export const WebNfcConnectButton: React.FC<WebNfcConnectButtonProps> = ({
  lang,
  className,
  labelAr = 'الاتصال عبر NFC',
  labelEn = 'Connect via NFC',
  onDetectedUrl,
}) => {
  const isAr = lang === 'ar';
  const [supported] = useState<boolean>(() => isWebNfcSupported());
  const [modalOpen, setModalOpen] = useState(false);
  const [status, setStatus] = useState<'scanning' | 'success' | 'error'>('scanning');
  const [message, setMessage] = useState('');
  const [detectedUrl, setDetectedUrl] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Only render when the browser actually supports Web NFC (e.g. Chrome on Android over HTTPS, not inside an iframe)
  if (!supported) return null;

  const stopScan = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setModalOpen(false);
  };

  const handleStartScan = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setModalOpen(true);
    setStatus('scanning');
    setDetectedUrl('');
    setMessage(
      pickLang(
        lang,
        'قرّب موبايلك من بطاقة NFC متوافقة الآن...',
        'Hold your phone near a compatible NFC card...',
        'Telefonunuzu uyumlu bir NFC kartına yaklaştırın...'
      )
    );

    const res = await scanNfcTagUrl(controller.signal);
    if (controller.signal.aborted) return;

    if (res.ok && res.url) {
      setStatus('success');
      setDetectedUrl(res.url);
      setMessage(
        pickLang(
          lang,
          'تمت قراءة البطاقة بنجاح! جاري فتح الصفحة...',
          'Card read! Opening link...',
          'Kart okundu! Bağlantı açılıyor...'
        )
      );

      if (onDetectedUrl) {
        window.setTimeout(() => {
          setModalOpen(false);
          onDetectedUrl(res.url!);
        }, 700);
      } else {
        window.setTimeout(() => {
          window.location.assign(res.url!);
        }, 700);
      }
      return;
    }

    setStatus('error');
    if (res.errorCode === 'permission') {
      setMessage(
        pickLang(
          lang,
          'يرجى السماح بصلاحية NFC في المتصفح ثم المحاولة مجدداً.',
          'Please grant NFC permission in your browser and try again.',
          'Tarayıcıdan NFC izni verip tekrar deneyin.'
        )
      );
    } else if (res.errorCode === 'disabled_or_missing') {
      setMessage(
        pickLang(
          lang,
          'خدمة NFC متوقفة في إعدادات الجهاز أو غير مدعومة على هذا الهاتف.',
          'NFC is disabled in device settings or not supported on this phone.',
          'NFC cihaz ayarlarında kapalı veya bu telefonda desteklenmiyor.'
        )
      );
    } else if (res.errorCode === 'iframe_blocked') {
      setMessage(
        pickLang(
          lang,
          'لا يمكن تشغيل NFC داخل إطار مضمّن. افتح الصفحة مباشرة في Chrome.',
          'NFC cannot run inside an embedded frame. Open the page directly in Chrome.',
          'NFC gömülü pencerede çalışmaz. Sayfayı doğrudan Chrome’da açın.'
        )
      );
    } else if (res.errorCode === 'busy') {
      setMessage(
        pickLang(
          lang,
          'توجد عملية NFC أخرى قيد التشغيل. انتظر لحظة ثم أعد المحاولة.',
          'Another NFC scan is already running. Please try again shortly.',
          'Başka bir NFC taraması zaten sürüyor. Kısa süre sonra tekrar deneyin.'
        )
      );
    } else if (res.errorCode === 'empty') {
      setMessage(
        pickLang(
          lang,
          'هذه البطاقة لا تحتوي على رابط صالح.',
          'This NFC card does not contain a valid web link.',
          'Bu NFC kartı geçerli bir web bağlantısı içermiyor.'
        )
      );
    } else {
      setMessage(
        pickLang(
          lang,
          'تعذرت قراءة البطاقة. تأكد من تفعيل NFC في الجهاز وحاول مرة أخرى.',
          'Could not read the NFC card. Check that NFC is enabled and try again.',
          'NFC kartı okunamadı. NFC’nin açık olduğundan emin olup tekrar deneyin.'
        )
      );
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleStartScan()}
        className={
          className ||
          'w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs'
        }
      >
        <Nfc className="w-4 h-4 shrink-0" />
        <span>{isAr ? labelAr : labelEn}</span>
      </button>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={stopScan}
        >
          <div
            className="bg-white rounded-3xl max-w-xs w-full p-6 space-y-4 border border-slate-200 shadow-2xl relative text-center text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={stopScan}
              aria-label={isAr ? 'إلغاء' : 'Close'}
              className="absolute top-3.5 start-3.5 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="pt-2 flex flex-col items-center gap-3">
              {status === 'scanning' && (
                <div className="relative w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-300 flex items-center justify-center text-emerald-600">
                  <span className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-40" />
                  <Nfc className="w-8 h-8 relative z-10" />
                </div>
              )}
              {status === 'success' && (
                <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-300 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
              )}
              {status === 'error' && (
                <div className="w-16 h-16 rounded-full bg-rose-50 border-2 border-rose-200 flex items-center justify-center text-rose-600">
                  <AlertCircle className="w-8 h-8" />
                </div>
              )}

              <h4 className="text-sm font-black">
                {status === 'scanning'
                  ? isAr ? 'جاهز لقراءة بطاقة NFC' : 'Ready to Scan NFC'
                  : status === 'success'
                    ? isAr ? 'تم الاتصال بنجاح' : 'Connected!'
                    : isAr ? 'لم يتم المسح' : 'Scan Failed'}
              </h4>

              <p className="text-xs text-slate-600 leading-relaxed">{message}</p>

              {detectedUrl && (
                <div
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700 truncate"
                  dir="ltr"
                >
                  {detectedUrl}
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              {status === 'error' && (
                <button
                  type="button"
                  onClick={() => void handleStartScan()}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                >
                  {isAr ? 'إعادة المحاولة' : 'Try Again'}
                </button>
              )}
              <button
                type="button"
                onClick={stopScan}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
