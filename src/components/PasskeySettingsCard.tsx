import React, { useEffect, useState } from 'react';
import { Fingerprint, Trash2, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { useFirebaseAuth } from '../firebase/authContext';
import { AppLang, pickLang } from '../utils/i18n';
import {
  isDevicePasskeySupported,
  listMyPasskeys,
  registerDevicePasskey,
  removeMyPasskeys,
  PasskeySummary,
} from '../utils/passkeyAuth';

interface PasskeySettingsCardProps {
  lang: AppLang;
  onToast?: (msg: string) => void;
}

export const PasskeySettingsCard: React.FC<PasskeySettingsCardProps> = ({ lang, onToast }) => {
  const { user } = useFirebaseAuth();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [passkeys, setPasskeys] = useState<PasskeySummary[]>([]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadList = async () => {
    if (!user) return;
    const token = await user.getIdToken();
    const list = await listMyPasskeys(token);
    setPasskeys(list);
  };

  useEffect(() => {
    let active = true;
    void isDevicePasskeySupported().then((ok) => {
      if (active) setSupported(ok);
    });
    if (user) {
      void loadList();
    }
    return () => {
      active = false;
    };
  }, [user]);

  const handleEnable = async () => {
    if (!user || !user.email) return;
    setBusy(true);
    setFeedback(null);
    try {
      const token = await user.getIdToken();
      const res = await registerDevicePasskey(token, user.email);
      if (!res.ok) {
        setFeedback({
          type: 'err',
          text: pickLang(lang, res.errorAr || '', res.errorEn || '', res.errorTr || ''),
        });
        return;
      }
      const msg = pickLang(
        lang,
        'تم ربط الدخول بالبصمة بنجاح على هذا الجهاز.',
        'Passkey fingerprint sign-in enabled on this device.',
        'Bu cihazda biyometrik giriş etkinleştirildi.'
      );
      setFeedback({ type: 'ok', text: msg });
      onToast?.(msg);
      await loadList();
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAll = async () => {
    if (!user) return;
    setBusy(true);
    setFeedback(null);
    try {
      const token = await user.getIdToken();
      const res = await removeMyPasskeys(token);
      if (!res.ok) {
        setFeedback({
          type: 'err',
          text: pickLang(lang, res.errorAr || '', res.errorEn || '', res.errorTr || ''),
        });
        return;
      }
      const msg = pickLang(
        lang,
        'تمت إزالة البصمات المرتبطة بحسابك.',
        'Linked passkeys removed from your account.',
        'Bağlı geçiş anahtarları kaldırıldı.'
      );
      setFeedback({ type: 'ok', text: msg });
      onToast?.(msg);
      setPasskeys([]);
    } finally {
      setBusy(false);
    }
  };

  if (supported === false) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FFF5F7] border border-pink-100 text-pink-600 flex items-center justify-center shrink-0">
            <Fingerprint className="w-5 h-5" />
          </div>
          <div className="space-y-0.5 text-start">
            <h4 className="text-sm font-bold text-slate-900">
              {pickLang(
                lang,
                'الدخول بالبصمة (Passkey)',
                'Fingerprint / Passkey Sign-In',
                'Parmak İzi / Passkey Girişi'
              )}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              {pickLang(
                lang,
                'اربط بصمة جهازك (Face ID / Touch ID / بصمة Android) لتسجيل الدخول بسرعة وأمان.',
                'Link Face ID, Touch ID, or device biometrics for fast, passwordless sign-in.',
                'Hızlı ve güvenli giriş için cihaz biyometrisini hesabınıza bağlayın.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void handleEnable()}
            disabled={busy || supported === null}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-orange-500 hover:opacity-95 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-all duration-200 shadow-sm"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Fingerprint className="w-3.5 h-3.5" />}
            <span>
              {passkeys.length > 0
                ? pickLang(lang, 'إضافة جهاز آخر', 'Add another device', 'Başka cihaz ekle')
                : pickLang(lang, 'تفعيل البصمة', 'Enable Passkey', 'Biyometriği Etkinleştir')}
            </span>
          </button>

          {passkeys.length > 0 && (
            <button
              type="button"
              onClick={() => void handleRemoveAll()}
              disabled={busy}
              className="min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60 transition-colors"
              title={pickLang(lang, 'إزالة البصمات المرتبطة', 'Remove linked passkeys', 'Kayıtlı anahtarları kaldır')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {passkeys.length > 0 && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
          {passkeys.map((item) => (
            <div
              key={item.id}
              className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{item.deviceLabel}</span>
            </div>
          ))}
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`p-3 rounded-xl text-xs font-bold flex items-start gap-2 text-start ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          )}
          <span className="leading-relaxed">{feedback.text}</span>
        </div>
      )}
    </div>
  );
};
