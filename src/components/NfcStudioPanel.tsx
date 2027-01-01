import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Contact,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Nfc,
  RefreshCw,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { NfcCardStyle, NfcTapMode, TenantProfile } from '../types';
import {
  generateNfcCardPrintPng,
  generateQrCodeDataUrl,
  getNfcTapUrl,
  isWebNfcSupported,
  writeNfcTagUrl,
} from '../utils/mobileIntegrations';
import { AppLang } from '../utils/i18n';

interface NfcStudioPanelProps {
  tenant: TenantProfile;
  lang: AppLang;
  onChangeTenant: (updater: (prev: TenantProfile) => TenantProfile) => void;
  onSimulateTap?: (nfcUrl: string) => void;
}

const TAP_MODES: Array<{
  id: NfcTapMode;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  icon: 'bio' | 'vcard' | 'whatsapp';
}> = [
  {
    id: 'bio_page',
    titleAr: 'صفحة الروابط الذكية الكاملة',
    titleEn: 'Full Smart Bio Links',
    descAr: 'يفتح جميع روابطك وملفك الشخصي بتجربة متكاملة',
    descEn: 'Opens your full smart bio page & links',
    icon: 'bio',
  },
  {
    id: 'direct_vcard',
    titleAr: 'حفظ جهة الاتصال فوراً',
    titleEn: 'Instant vCard Save',
    descAr: 'ينزّل بطاقة الهاتف مباشرة فور التماس البطاقة',
    descEn: 'Downloads your phone contact card on tap',
    icon: 'vcard',
  },
  {
    id: 'direct_whatsapp',
    titleAr: 'محادثة واتساب مباشرة',
    titleEn: 'Direct WhatsApp Chat',
    descAr: 'يفتح محادثة الواتساب بلمسة واحدة دون خطوات',
    descEn: 'Jumps straight into a WhatsApp conversation',
    icon: 'whatsapp',
  },
];

const CARD_FINISHES: Array<{
  id: NfcCardStyle;
  nameAr: string;
  nameEn: string;
  bgStyle: string;
  textColor: string;
  accentColor: string;
  swatchClass: string;
}> = [
  {
    id: 'obsidian_gold',
    nameAr: 'أسود ملكي ذهبي',
    nameEn: 'Obsidian Gold',
    bgStyle: 'linear-gradient(135deg, #09090b 0%, #1c1917 100%)',
    textColor: '#fafafa',
    accentColor: '#eab308',
    swatchClass: 'from-zinc-950 via-zinc-900 to-amber-500/40',
  },
  {
    id: 'pearl_minimal',
    nameAr: 'أبيض لؤلؤي نقي',
    nameEn: 'Pearl Minimal',
    bgStyle: 'linear-gradient(135deg, #ffffff 0%, #e2e8f0 100%)',
    textColor: '#0f172a',
    accentColor: '#0f172a',
    swatchClass: 'from-white via-slate-100 to-slate-300',
  },
  {
    id: 'brushed_titanium',
    nameAr: 'تيتانيوم معدني',
    nameEn: 'Brushed Titanium',
    bgStyle: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
    textColor: '#f8fafc',
    accentColor: '#38bdf8',
    swatchClass: 'from-slate-800 via-slate-700 to-sky-500/40',
  },
  {
    id: 'royal_gradient',
    nameAr: 'تدرج ملكي فخم',
    nameEn: 'Royal Gradient',
    bgStyle: 'linear-gradient(135deg, #2e1065 0%, #831843 100%)',
    textColor: '#ffffff',
    accentColor: '#f472b6',
    swatchClass: 'from-violet-950 via-fuchsia-900 to-rose-700',
  },
];

export const NfcStudioPanel: React.FC<NfcStudioPanelProps> = ({
  tenant,
  lang,
  onChangeTenant,
}) => {
  const isAr = lang === 'ar';
  const currentMode: NfcTapMode = tenant.nfcMode || 'bio_page';
  const currentStyle: NfcCardStyle = tenant.nfcCardStyle || 'obsidian_gold';

  const nfcUrl = getNfcTapUrl(tenant.slug, currentMode);
  const webNfcReady = isWebNfcSupported();
  const activeFinish = CARD_FINISHES.find((f) => f.id === currentStyle) || CARD_FINISHES[0];

  const [cardSide, setCardSide] = useState<'front' | 'back'>('front');
  const [qrFallbackUrl, setQrFallbackUrl] = useState<string>('');
  const [copiedNfcUrl, setCopiedNfcUrl] = useState(false);
  const [writeState, setWriteState] = useState<'idle' | 'waiting' | 'success' | 'error'>('idle');
  const [writeNote, setWriteNote] = useState<string>('');
  const [exportingPng, setExportingPng] = useState(false);

  useEffect(() => {
    let active = true;
    void generateQrCodeDataUrl(nfcUrl, '#0f172a', '#ffffff', 280).then((dataUrl) => {
      if (active) setQrFallbackUrl(dataUrl);
    });
    return () => {
      active = false;
    };
  }, [nfcUrl]);

  const handleWritePhysicalTag = async () => {
    setWriteState('waiting');
    setWriteNote(
      isAr
        ? 'قرّب بطاقة أو ملصق NFC من ظهر الهاتف الآن...'
        : 'Hold your NFC card or tag near the back of your phone now...'
    );
    const res = await writeNfcTagUrl(nfcUrl);
    if (res.ok) {
      setWriteState('success');
      setWriteNote(
        isAr
          ? 'تمت برمجة بطاقة NFC بنجاح! جاهزة للاستخدام باللمس فوراً.'
          : 'NFC card programmed successfully! Ready for instant tap.'
      );
    } else {
      setWriteState('error');
      setWriteNote(
        res.errorCode === 'unsupported'
          ? isAr
            ? 'الكتابة المباشرة من المتصفح متاحة على Chrome Android فقط. انسخ الرابط أعلاه واستخدم تطبيق NFC Tools على iOS.'
            : 'Direct browser NFC write requires Chrome on Android. Copy the NDEF URL above for iOS NFC Tools.'
          : res.message || (isAr ? 'تعذر إتمام الكتابة، تأكد من تفعيل NFC في إعدادات الهاتف.' : 'Failed to write tag.')
      );
    }
  };

  const handleCopyNfcUrl = () => {
    navigator.clipboard.writeText(nfcUrl);
    setCopiedNfcUrl(true);
    setTimeout(() => setCopiedNfcUrl(false), 2000);
  };

  const handleExportPrintCard = async () => {
    setExportingPng(true);
    try {
      const pngDataUrl = await generateNfcCardPrintPng({
        displayName: tenant.displayName,
        tagline: tenant.tagline || 'Smart NFC Profile',
        slug: tenant.slug,
        nfcUrl,
        cardStyle: currentStyle,
        companyFooter: 'ALAA REKLAM · LINKIN PRO SMART NFC',
      });
      if (pngDataUrl) {
        const a = document.createElement('a');
        a.href = pngDataUrl;
        a.download = `linkinpro_nfc_card_${tenant.slug}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
            <Nfc className="w-5 h-5 text-pink-600" />
            <span>{isAr ? 'استوديو NFC الذكي (Smart Tap)' : 'Smart NFC Tap Studio'}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAr
              ? 'صمّم بطاقة NFC الخاصة بك، حدد سلوك اللمسة، وبرمج البطاقة مباشرة من هاتفك'
              : 'Customize your physical NFC card, tap action, and program NTAG chips directly'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={nfcUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-pink-600 shrink-0" />
            <span>{isAr ? 'محاكاة لمسة NFC' : 'Simulate NFC Tap'}</span>
          </a>
        </div>
      </div>

      {/* Physical Card Designer + Interactive Preview */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-extrabold text-slate-700">
            {isAr ? 'معاينة البطاقة الفيزيائية (CR80 / الستاند)' : 'Physical Card Preview (CR80)'}
          </span>
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setCardSide('front')}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                cardSide === 'front' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {isAr ? 'الأمام' : 'Front'}
            </button>
            <button
              type="button"
              onClick={() => setCardSide('back')}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                cardSide === 'back' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {isAr ? 'الظهر + QR' : 'Back + QR'}
            </button>
          </div>
        </div>

        {/* 16:9 / CR80 Card Preview */}
        <div className="max-w-md mx-auto">
          <div
            className="aspect-[1.68/1] w-full rounded-2xl p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden shadow-xl border transition-all duration-300"
            style={{
              background: activeFinish.bgStyle,
              color: activeFinish.textColor,
              borderColor: `${activeFinish.accentColor}40`,
            }}
          >
            {/* Ambient gleam */}
            <div
              className="pointer-events-none absolute -top-12 -end-12 w-40 h-40 rounded-full blur-2xl opacity-20"
              style={{ backgroundColor: activeFinish.accentColor }}
            />

            {cardSide === 'front' ? (
              <>
                <div className="flex items-center justify-between relative z-10">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-7 h-7 rounded-lg flex items-center justify-center border"
                      style={{
                        borderColor: `${activeFinish.accentColor}55`,
                        color: activeFinish.accentColor,
                      }}
                    >
                      <Nfc className="w-4 h-4" />
                    </span>
                    <span
                      className="text-[10px] font-black tracking-widest uppercase"
                      style={{ color: activeFinish.accentColor }}
                    >
                      NFC SMART CARD
                    </span>
                  </div>
                  <Wifi
                    className="w-5 h-5 rotate-90"
                    style={{ color: activeFinish.accentColor }}
                  />
                </div>

                <div className="relative z-10 space-y-1 text-start">
                  <h3 className="text-lg sm:text-xl font-bold truncate">{tenant.displayName}</h3>
                  <p className="text-[11px] opacity-75 truncate">{tenant.tagline}</p>
                </div>

                <div className="flex items-center justify-between relative z-10 pt-2 border-t border-current/15">
                  <span className="text-[11px] font-mono font-bold opacity-85" dir="ltr">
                    linko.alaareklam.com/@{tenant.slug}
                  </span>
                  <span
                    className="text-[9px] font-bold tracking-wider uppercase"
                    style={{ color: activeFinish.accentColor }}
                  >
                    ALAA REKLAM · LINKO PRO
                  </span>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-between gap-4 relative z-10">
                <div className="flex-1 space-y-2 text-start">
                  <span
                    className="text-[10px] font-black tracking-widest uppercase block"
                    style={{ color: activeFinish.accentColor }}
                  >
                    TAP OR SCAN
                  </span>
                  <p className="text-xs font-extrabold leading-relaxed">
                    {isAr
                      ? 'قرّب البطاقة من أعلى الهاتف أو امسح الكود للاتصال الفوري'
                      : 'Tap near phone top or scan QR for instant connection'}
                  </p>
                  <span className="text-[10px] font-mono opacity-75 block" dir="ltr">
                    NTAG215 · @{tenant.slug}
                  </span>
                </div>
                {qrFallbackUrl && (
                  <div className="p-2 rounded-xl bg-white shadow-md shrink-0">
                    <img
                      src={qrFallbackUrl}
                      alt="NFC QR Fallback"
                      loading="lazy"
                      decoding="async"
                      className="w-24 h-24 sm:w-28 sm:h-28"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Finish Swatches + Print Download */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 flex-wrap">
            {CARD_FINISHES.map((fin) => {
              const selected = fin.id === currentStyle;
              return (
                <button
                  type="button"
                  key={fin.id}
                  onClick={() =>
                    onChangeTenant((prev) => ({
                      ...prev,
                      nfcCardStyle: fin.id,
                    }))
                  }
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                    selected
                      ? 'bg-pink-50 border-pink-400 text-pink-800 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className={`w-4 h-4 rounded-full bg-gradient-to-br ${fin.swatchClass} border border-slate-300`} />
                  <span>{isAr ? fin.nameAr : fin.nameEn}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={exportingPng}
            onClick={() => void handleExportPrintCard()}
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-black flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            {exportingPng ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{isAr ? 'تحميل تصميم الطباعة PNG' : 'Download Print PNG'}</span>
          </button>
        </div>
      </div>

      {/* Tap Behavior Selector (4 Smart Modes) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
        <h3 className="text-xs font-extrabold text-slate-700">
          {isAr ? 'ماذا يحدث عند لمس البطاقة؟ (سلوك اللمسة الذكية)' : 'What happens on NFC Tap?'}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {TAP_MODES.map((m) => {
            const active = currentMode === m.id;
            return (
              <button
                type="button"
                key={m.id}
                onClick={() =>
                  onChangeTenant((prev) => ({
                    ...prev,
                    nfcMode: m.id,
                  }))
                }
                className={`p-3.5 rounded-xl border text-start transition cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'bg-pink-50 border-pink-400 text-slate-900 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-pink-600 text-white' : 'bg-white border border-slate-200 text-slate-500'
                  }`}
                >
                  {m.icon === 'bio' && <Sparkles className="w-4 h-4" />}
                  {m.icon === 'vcard' && <Contact className="w-4 h-4" />}
                  {m.icon === 'whatsapp' && <MessageCircle className="w-4 h-4" />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900">{isAr ? m.titleAr : m.titleEn}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {isAr ? m.descAr : m.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hardware Web NFC Writer + Universal NDEF Copy */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-extrabold text-slate-900">
              {isAr ? 'برمجة البطاقة الفيزيائية (NTAG213 / 215 / 216)' : 'Write to Physical NFC Tag'}
            </h3>
          </div>
          <span className="text-[11px] font-bold text-slate-500">
            {webNfcReady
              ? isAr
                ? 'جهازك يدعم الكتابة المباشرة Web NFC'
                : 'Web NFC Hardware Ready'
              : isAr
                ? 'نسخ رابط NDEF لأجهزة iOS والكمبيوتر'
                : 'NDEF Link Ready (iOS / Desktop)'}
          </span>
        </div>

        {/* Encoded NDEF URL Box */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[11px] font-mono text-slate-700 truncate" dir="ltr">
            {nfcUrl}
          </span>
          <button
            type="button"
            onClick={handleCopyNfcUrl}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer shrink-0"
          >
            {copiedNfcUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedNfcUrl ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ NDEF' : 'Copy NDEF')}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            disabled={writeState === 'waiting'}
            onClick={() => void handleWritePhysicalTag()}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:opacity-95 text-white text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60 min-h-[44px]"
          >
            {writeState === 'waiting' ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{isAr ? 'بانتظار تقريب بطاقة NFC...' : 'Waiting for NFC Card...'}</span>
              </>
            ) : (
              <>
                <Nfc className="w-4 h-4" />
                <span>
                  {isAr ? 'اكتب الرابط على بطاقة NFC الآن (Android Chrome)' : 'Write Directly to NFC Card'}
                </span>
              </>
            )}
          </button>
        </div>

        {writeNote && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-start gap-2 border ${
              writeState === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : writeState === 'waiting'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {writeState === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />}
            <span>{writeNote}</span>
          </div>
        )}
      </div>
    </div>
  );
};
