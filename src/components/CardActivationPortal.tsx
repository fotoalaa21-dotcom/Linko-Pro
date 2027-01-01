import React, { useEffect, useState } from 'react';
import { Nfc, CheckCircle2, Sparkles, Loader2, LogOut, AlertCircle, Link2, ArrowRight } from 'lucide-react';
import { useFirebaseAuth } from '../firebase/authContext';
import {
  claimNfcCardForOwner,
  fetchMyTenant,
  NfcCardDoc,
  TenantDoc,
} from '../firebase/saasService';
import { LoginPortal } from './LoginPortal';
import { TenantOnboarding } from './TenantOnboarding';
import { AppLang } from '../utils/i18n';

interface CardActivationPortalProps {
  card: NfcCardDoc;
  lang: AppLang;
  onActivated: (linkedSlug: string) => void;
}

export const CardActivationPortal: React.FC<CardActivationPortalProps> = ({
  card,
  lang,
  onActivated,
}) => {
  const isAr = lang === 'ar';
  const { user, authReady, isVerified, isMasterAdmin, logout } = useFirebaseAuth();

  const [checkingTenant, setCheckingTenant] = useState(false);
  const [existingTenant, setExistingTenant] = useState<TenantDoc | null>(null);
  const [hasCheckedTenant, setHasCheckedTenant] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [activationCode, setActivationCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!authReady || !user || !isVerified) {
        setExistingTenant(null);
        setHasCheckedTenant(false);
        return;
      }
      setCheckingTenant(true);
      try {
        const myTenant = await fetchMyTenant(user.uid);
        if (!active) return;
        setExistingTenant(myTenant);
        setHasCheckedTenant(true);
      } catch {
        if (!active) return;
        setExistingTenant(null);
        setHasCheckedTenant(true);
      } finally {
        if (active) setCheckingTenant(false);
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, [authReady, user, isVerified]);

  const mapActivationError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : '';
    if (/activation code/i.test(raw)) {
      return isAr
        ? 'رمز التفعيل المطبوع على البطاقة غير صحيح أو مطلوب.'
        : 'Invalid or missing card activation code.';
    }
    if (/already activated/i.test(raw)) {
      return isAr
        ? 'تم تفعيل هذه البطاقة وربطها مسبقاً.'
        : 'This NFC card has already been activated.';
    }
    if (/subscription/i.test(raw)) {
      return isAr
        ? 'يجب أن يكون اشتراكك أو تجربتك نشطة لتفعيل البطاقة.'
        : 'An active subscription or trial is required to activate this card.';
    }
    return isAr
      ? 'تعذر تفعيل الكرت الآن. تأكد أن الكرت غير مفعّل مسبقاً وأن حسابك نشط ومفعّل.'
      : 'Could not activate this card. Verify it is unclaimed and your subscription is active.';
  };

  const handleLinkToExistingTenant = async () => {
    if (!user || !existingTenant) return;
    setErrorMsg('');
    setIsActivating(true);
    try {
      await claimNfcCardForOwner(
        user,
        card.cardId,
        existingTenant.slug,
        activationCode.trim() || undefined
      );
      onActivated(existingTenant.slug);
    } catch (err) {
      setErrorMsg(mapActivationError(err));
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 flex flex-col items-center">
      <div className="w-full max-w-2xl space-y-5">
        {/* Physical NFC Card Header */}
        <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-purple-950 text-white p-6 shadow-xl border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30 text-xs font-extrabold">
              <Nfc className="w-4 h-4" />
              <span>{isAr ? 'كرت NFC جاهز للتفعيل لأول مرة' : 'Unclaimed NFC Card Ready to Activate'}</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-white/10 text-white/90 text-xs font-mono font-black" dir="ltr">
              {card.cardId}
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black">
              {isAr ? 'فعّل بطاقتك الرقمية واربطها بصفحتك الآن' : 'Activate & Link Your Smart NFC Card'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {isAr
                ? 'تم مسح هذه البطاقة قبل تفعيلها. أنشئ حسابك أو سجل دخولك وسيتم ربط الكرت بصفحتك فوراً ليفتح ملفك الشخصي عند كل لمسة.'
                : 'This NFC card has not been claimed yet. Sign in or create your page below to bind it permanently.'}
            </p>
          </div>

          {card.batchLabel && (
            <div className="text-[11px] font-bold text-slate-400">
              {isAr ? `الدفعة: ${card.batchLabel}` : `Batch: ${card.batchLabel}`}
            </div>
          )}

          {/* 2-Step Activation Progress */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <div
              className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                user && isVerified
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/10 border-white/20 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isAr ? '1. تسجيل الدخول / الحساب' : '1. Account Sign-In'}</span>
            </div>
            <div
              className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                user && isVerified
                  ? 'bg-pink-500/20 border-pink-400/50 text-pink-100'
                  : 'bg-white/5 border-white/10 text-slate-400'
              }`}
            >
              <Link2 className="w-4 h-4 shrink-0" />
              <span>{isAr ? '2. ربط الكرت وتفعيله' : '2. Claim & Activate'}</span>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 1: Login or Register */}
        {(!authReady || !user || !isVerified) && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <LoginPortal lang={lang} initialMode="register" />
          </div>
        )}

        {/* Step 2: Claim Card for Signed-In User */}
        {authReady && user && isVerified && (
          <div className="space-y-4">
            {isMasterAdmin && (
              <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold flex items-center justify-between gap-3">
                <span>
                  {isAr
                    ? 'أنت مسجّل كمدير المنصة. لتفعيل كرت لعميل، سجّل الخروج أو اربط الكرت من لوحة الماستر.'
                    : 'Signed in as Master Admin. Manage or assign cards from Master Admin, or sign out for client setup.'}
                </span>
                <a
                  href="/master-admin/"
                  className="px-3 py-1.5 rounded-xl bg-purple-600 text-white font-black shrink-0"
                >
                  {isAr ? 'لوحة الماستر' : 'Master Admin'}
                </a>
              </div>
            )}

            {checkingTenant || !hasCheckedTenant ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-3">
                <Loader2 className="w-7 h-7 animate-spin text-pink-600 mx-auto" />
                <p className="text-xs font-bold text-slate-500">
                  {isAr ? 'جاري التحقق من بيانات حسابك...' : 'Checking your workspace...'}
                </p>
              </div>
            ) : existingTenant ? (
              <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تم العثور على صفحتك' : 'Your Bio Page Found'}</span>
                    </span>
                    <h2 className="text-lg font-black text-slate-900">{existingTenant.displayName}</h2>
                    <p className="text-xs font-mono text-slate-500" dir="ltr">
                      /@{existingTenant.slug} • {existingTenant.ownerEmail}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void logout(null)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تبديل الحساب' : 'Switch Account'}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    {isAr
                      ? 'رمز تفعيل البطاقة (اختياري — إذا كان مطبوعاً على الكرت)'
                      : 'Card Activation Code (optional — if printed on card)'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={activationCode}
                    onChange={(e) => setActivationCode(e.target.value)}
                    placeholder="e.g. X7K9-24PQ"
                    maxLength={64}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <button
                  type="button"
                  disabled={isActivating}
                  onClick={() => void handleLinkToExistingTenant()}
                  className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-500 hover:opacity-95 text-white text-sm font-black shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isActivating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>
                    {isActivating
                      ? isAr
                        ? 'جاري ربط وتفعيل البطاقة...'
                        : 'Activating Card...'
                      : isAr
                        ? `تفعيل الكرت وربطه بصفحة (@${existingTenant.slug}) الآن`
                        : `Activate & Link Card to @${existingTenant.slug}`}
                  </span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-extrabold text-slate-700">
                    {isAr
                      ? 'الخطوة الأخيرة: أنشئ صفحتك وسيتم ربط الكرت بها تلقائياً'
                      : 'Final Step: Create your bio page and auto-link this card'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void logout(null)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{isAr ? 'خروج' : 'Sign Out'}</span>
                  </button>
                </div>

                <TenantOnboarding
                  user={user}
                  lang={lang}
                  onCreated={async (createdTenant) => {
                    setIsActivating(true);
                    setErrorMsg('');
                    try {
                      await claimNfcCardForOwner(
                        user,
                        card.cardId,
                        createdTenant.slug,
                        activationCode.trim() || undefined
                      );
                      onActivated(createdTenant.slug);
                    } catch (err) {
                      setErrorMsg(mapActivationError(err));
                    } finally {
                      setIsActivating(false);
                    }
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
