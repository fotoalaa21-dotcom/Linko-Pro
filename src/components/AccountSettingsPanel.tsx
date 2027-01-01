import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TenantProfile } from '../types';
import { useFirebaseAuth } from '../firebase/authContext';
import { submitAccountDeletionRequest } from '../firebase/saasService';
import { AppLang } from '../utils/i18n';
import { sanitizeSlug } from '../utils/urlSecurity';
import {
  getPageSettingsStorageKey,
  PersistedPageSettings,
  readPersistedPageSettings,
  savePersistedPageSettings,
} from '../utils/pageSettingsStorage';
import {
  Eye,
  EyeOff,
  KeyRound,
  AlertTriangle,
  Crown,
  QrCode,
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  Smartphone,
  Check,
  Sparkles,
  Mail,
} from 'lucide-react';

export { getPageSettingsStorageKey, readPersistedPageSettings, savePersistedPageSettings };
export type { PersistedPageSettings };

export type AccountSubTab = 'my_account' | 'page_settings' | 'password' | 'delete';

export const ACCOUNT_ACTIVITY_CATEGORIES = [
  'صانع محتوى، مؤثر أو شخصية عامة',
  'محل أو متجر إلكتروني',
  'مقدم خدمات (عيادة/صالون/ورشة...)',
  'مطعم أو كوفي',
  'مؤسسة تعليمية',
  'المجال العقاري',
  'التسويق',
  'مؤسسة غير ربحية',
  'صفحة شخصية أو عائلية',
  'أخرى',
] as const;

const DELETE_REASONS = [
  'لم أعد أحتاج إلى الصفحة',
  'السعر أو الباقات غير مناسبة لي حالياً',
  'هناك مميزات أحتاجها وغير متوفرة',
  'واجهت مشاكل تقنية أثناء الاستخدام',
  'أرغب في إنشاء حساب جديد برابط مختلف',
  'سبب آخر',
] as const;

const ALLOWED_FAVICON_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/x-icon',
  'image/vnd.microsoft.icon',
];

function evaluatePasswordStrength(pwd: string): {
  score: 0 | 1 | 2 | 3 | 4;
  labelAr: string;
  labelEn: string;
  colorClass: string;
  textClass: string;
} {
  if (!pwd) {
    return {
      score: 0,
      labelAr: 'قوة كلمة المرور',
      labelEn: 'Password strength',
      colorClass: 'bg-slate-200',
      textClass: 'text-slate-400',
    };
  }
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^a-zA-Z0-9]/.test(pwd)) score += 1;

  if (score <= 1) {
    return {
      score: 1,
      labelAr: 'ضعيفة',
      labelEn: 'Weak',
      colorClass: 'bg-rose-500',
      textClass: 'text-rose-600',
    };
  }
  if (score === 2) {
    return {
      score: 2,
      labelAr: 'متوسطة',
      labelEn: 'Fair',
      colorClass: 'bg-amber-500',
      textClass: 'text-amber-600',
    };
  }
  if (score === 3) {
    return {
      score: 3,
      labelAr: 'جيدة',
      labelEn: 'Good',
      colorClass: 'bg-sky-500',
      textClass: 'text-sky-600',
    };
  }
  return {
    score: 4,
    labelAr: 'قوية جداً',
    labelEn: 'Very Strong',
    colorClass: 'bg-emerald-500',
    textClass: 'text-emerald-600',
  };
}

function generateStrongPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*_-+=';
  const all = upper + lower + digits + symbols;

  const pick = (charset: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return charset[arr[0] % charset.length];
  };

  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }
  // Fisher-Yates shuffle using crypto RNG
  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

interface ToggleSwitchProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  disabled = false,
  onChange,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
      disabled
        ? 'bg-slate-200 opacity-50 cursor-not-allowed justify-start'
        : checked
          ? 'bg-slate-900 justify-end cursor-pointer'
          : 'bg-slate-300 justify-start cursor-pointer'
    }`}
  >
    <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
  </button>
);

interface AccountSettingsPanelProps {
  tenant: TenantProfile;
  setTenant: React.Dispatch<React.SetStateAction<TenantProfile>>;
  lang: AppLang;
  isFreePlan: boolean;
  isProOrHigher: boolean;
  canHideBranding: boolean;
  onGoToBilling: () => void;
  onLogout?: () => void;
  onToast: (msg?: string) => void;
}

export const AccountSettingsPanel: React.FC<AccountSettingsPanelProps> = ({
  tenant,
  setTenant,
  lang,
  isFreePlan,
  isProOrHigher,
  canHideBranding,
  onGoToBilling,
  onLogout,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const { user, changePassword, sendResetEmail } = useFirebaseAuth();

  const [subTab, setSubTab] = useState<AccountSubTab>('my_account');

  // Sub-Tab 1: My Account
  const persisted = useMemo(() => readPersistedPageSettings(tenant.slug), [tenant.slug]);
  const [accountName, setAccountName] = useState(tenant.displayName);
  const [accountEmail, setAccountEmail] = useState(tenant.ownerEmail);
  const [accountWhatsapp, setAccountWhatsapp] = useState(tenant.contactInfo.whatsapp || '');
  const [accountSlug, setAccountSlug] = useState(tenant.slug);
  const [accountCategory, setAccountCategory] = useState<string>(
    persisted.category || ACCOUNT_ACTIVITY_CATEGORIES[0]
  );

  // Sub-Tab 2: Page Settings
  const [enablePageSearch, setEnablePageSearch] = useState<boolean>(
    Boolean(tenant.enablePageSearch ?? persisted.enablePageSearch)
  );
  const [showDesktopQr, setShowDesktopQr] = useState<boolean>(
    Boolean(tenant.showDesktopQr ?? persisted.showDesktopQr)
  );
  const [faviconUrl, setFaviconUrl] = useState<string>(
    tenant.faviconUrl || persisted.faviconUrl || ''
  );
  const [enablePwaInstall, setEnablePwaInstall] = useState<boolean>(
    Boolean(tenant.enablePwaInstall ?? persisted.enablePwaInstall)
  );
  const [faviconError, setFaviconError] = useState('');
  const [faviconName, setFaviconName] = useState('');
  const faviconInputRef = useRef<HTMLInputElement | null>(null);

  // Sub-Tab 3: Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [copiedGenerated, setCopiedGenerated] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Sub-Tab 4: Delete Account
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteFeedback, setDeleteFeedback] = useState('');
  const [isSubmittingDelete, setIsSubmittingDelete] = useState(false);

  useEffect(() => {
    setAccountName(tenant.displayName);
    setAccountEmail(tenant.ownerEmail);
    setAccountWhatsapp(tenant.contactInfo.whatsapp || '');
    setAccountSlug(tenant.slug);
    setEnablePageSearch(Boolean(tenant.enablePageSearch ?? persisted.enablePageSearch));
    setShowDesktopQr(Boolean(tenant.showDesktopQr ?? persisted.showDesktopQr));
    setFaviconUrl(tenant.faviconUrl || persisted.faviconUrl || '');
    setEnablePwaInstall(Boolean(tenant.enablePwaInstall ?? persisted.enablePwaInstall));
  }, [tenant.slug, tenant.enablePageSearch, tenant.showDesktopQr, tenant.faviconUrl, tenant.enablePwaInstall]);

  const strength = useMemo(() => evaluatePasswordStrength(newPassword), [newPassword]);
  const isPaidPlan = !isFreePlan;
  const requiredDeletePhrase = isAr ? 'احذف حسابي' : 'DELETE MY ACCOUNT';
  const canConfirmDelete =
    Boolean(deleteReason) && deleteConfirmText.trim() === requiredDeletePhrase;

  const handleSaveMyAccount = () => {
    const cleanSlug = sanitizeSlug(accountSlug, tenant.slug);
    setAccountSlug(cleanSlug);
    savePersistedPageSettings(cleanSlug, { category: accountCategory });
    setTenant((prev) => ({
      ...prev,
      displayName: accountName.trim() || prev.displayName,
      ownerEmail: accountEmail.trim() || prev.ownerEmail,
      slug: cleanSlug,
      contactInfo: {
        ...prev.contactInfo,
        whatsapp: accountWhatsapp.trim(),
      },
    }));
    onToast(isAr ? 'تم حفظ بيانات الحساب بنجاح' : 'Account details saved');
  };

  const handleFaviconSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFaviconError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_FAVICON_TYPES.includes(file.type)) {
      setFaviconError(
        isAr
          ? 'صيغة غير مدعومة. الصيغ المسموحة: PNG, JPEG, JPG, WebP, ICO'
          : 'Unsupported format. Allowed: PNG, JPEG, JPG, WebP, ICO'
      );
      return;
    }

    if (file.size > 1024 * 1024) {
      setFaviconError(
        isAr
          ? 'حجم الملف كبير جداً (الحد الأقصى 1 ميجابايت).'
          : 'File is too large (max 1 MB).'
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;

      // Validate dimensions cleanly
      const img = new Image();
      img.onload = () => {
        if (img.width < 48 || img.height < 48) {
          setFaviconError(
            isAr
              ? `أبعاد الصورة (${img.width}×${img.height}) أقل من الحد الأدنى المطلوب 48×48 بكسل.`
              : `Image size (${img.width}×${img.height}) is smaller than the 48×48 minimum.`
          );
          return;
        }
        if (img.width > 1024 || img.height > 1024) {
          setFaviconError(
            isAr
              ? `أبعاد الصورة (${img.width}×${img.height}) تتجاوز الحد الأقصى 1024×1024 بكسل.`
              : `Image size (${img.width}×${img.height}) exceeds the 1024×1024 maximum.`
          );
          return;
        }
        let finalDataUrl = dataUrl;
        if (finalDataUrl.length > 15000) {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, 64, 64);
              finalDataUrl = canvas.toDataURL('image/png');
            }
          } catch {
            // fallback to original check below
          }
        }
        if (finalDataUrl.length > 15500) {
          setFaviconError(
            isAr
              ? 'حجم الأيقونة بعد الضغط لا يزال كبيراً. اختر صورة أبسط أو أصغر حجماً.'
              : 'Favicon image is still too large after compression. Choose a simpler image.'
          );
          return;
        }
        setFaviconUrl(finalDataUrl);
        setFaviconName(file.name);
        setFaviconError('');
      };
      img.onerror = () => {
        setFaviconError(isAr ? 'تعذر قراءة ملف الصورة.' : 'Could not read image file.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSavePageSettings = () => {
    const nextSettings: PersistedPageSettings = {
      enablePageSearch,
      showDesktopQr: isPaidPlan ? showDesktopQr : false,
      faviconUrl: isPaidPlan ? faviconUrl : '',
      enablePwaInstall: isProOrHigher ? enablePwaInstall : false,
    };
    savePersistedPageSettings(tenant.slug, nextSettings);
    setTenant((prev) => ({
      ...prev,
      enablePageSearch: nextSettings.enablePageSearch,
      showDesktopQr: nextSettings.showDesktopQr,
      faviconUrl: nextSettings.faviconUrl,
      enablePwaInstall: nextSettings.enablePwaInstall,
    }));
    onToast(isAr ? 'تم حفظ إعدادات الصفحة بنجاح' : 'Page settings saved');
  };

  const handleGeneratePassword = () => {
    const generated = generateStrongPassword(14);
    setNewPassword(generated);
    setConfirmNewPassword(generated);
    setShowPasswords(true);
    setPasswordFeedback({
      type: 'success',
      text: isAr
        ? 'تم توليد كلمة مرور قوية وتعبئتها. احفظها في مكان آمن!'
        : 'Strong password generated and filled in. Save it securely!',
    });
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(generated).then(() => {
        setCopiedGenerated(true);
        window.setTimeout(() => setCopiedGenerated(false), 2000);
      });
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordFeedback({
        type: 'error',
        text: isAr ? 'يرجى تعبئة جميع حقول كلمة المرور.' : 'Please fill out all password fields.',
      });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordFeedback({
        type: 'error',
        text: isAr
          ? 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.'
          : 'New password must be at least 8 characters.',
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({
        type: 'error',
        text: isAr ? 'كلمتا المرور الجديدتان غير متطابقتين.' : 'New passwords do not match.',
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await changePassword(currentPassword, newPassword);
      if (!res.ok) {
        setPasswordFeedback({
          type: 'error',
          text: isAr
            ? res.errorAr || 'تعذر تحديث كلمة المرور'
            : res.errorEn || 'Could not update password',
        });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordFeedback({
        type: 'success',
        text: isAr
          ? 'تم تحديث كلمة المرور بنجاح وتشفيرها!'
          : 'Password updated securely!',
      });
      onToast(isAr ? 'تم تحديث كلمة المرور بنجاح!' : 'Password updated!');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleForgotPassword = async () => {
    setPasswordFeedback(null);
    const targetEmail = (user?.email || accountEmail || '').trim();
    if (!targetEmail) {
      setPasswordFeedback({
        type: 'error',
        text: isAr ? 'لا يوجد بريد إلكتروني مرتبط بهذا الحساب.' : 'No email associated with this account.',
      });
      return;
    }
    setIsSendingReset(true);
    try {
      const res = await sendResetEmail(targetEmail);
      if (res.ok) {
        setPasswordFeedback({
          type: 'success',
          text: isAr
            ? `تم إرسال رابط إعادة تعيين كلمة المرور إلى ${targetEmail}`
            : `Password reset link sent to ${targetEmail}`,
        });
      } else {
        setPasswordFeedback({
          type: 'error',
          text: isAr
            ? res.errorAr || 'تعذر إرسال رابط إعادة التعيين حالياً.'
            : res.errorEn || 'Failed to send reset link.',
        });
      }
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (!canConfirmDelete) {
      setDeleteFeedback(
        isAr
          ? `يرجى اختيار سبب الحذف وكتابة "${requiredDeletePhrase}" للمتابعة.`
          : `Select a reason and type "${requiredDeletePhrase}" to continue.`
      );
      return;
    }
    if (isSubmittingDelete) return;
    setDeleteFeedback('');
    setIsSubmittingDelete(true);
    try {
      await submitAccountDeletionRequest({
        tenantId: tenant.id,
        slug: tenant.slug,
        reason: deleteReason,
      });
      onToast(
        isAr
          ? 'تم حفظ طلب حذف الحساب النهائي في قاعدة البيانات وتسجيل الخروج بأمان.'
          : 'Account deletion request recorded and signed out.'
      );
      onLogout?.();
    } catch {
      setDeleteFeedback(
        isAr
          ? 'تعذّر تسجيل طلب حذف الحساب حالياً. يرجى المحاولة لاحقاً أو التواصل مع الدعم.'
          : 'Could not submit account deletion request right now. Please try again later.'
      );
    } finally {
      setIsSubmittingDelete(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden text-start">
      {/* Header */}
      <div className="px-6 py-5 bg-slate-50/70 border-b border-slate-100 text-center">
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 rtl:leading-[1.4]">
          {isAr ? 'إعدادات الحساب' : 'Account Settings'}
        </h2>
      </div>

      {/* Sub-Tabs */}
      <div className="px-6 pt-3 flex border-b border-slate-200 text-xs font-bold gap-2 overflow-x-auto justify-start sm:justify-center">
        {([
          { id: 'my_account', labelAr: 'حسابي', labelEn: 'My Account' },
          { id: 'page_settings', labelAr: 'إعدادات الصفحة', labelEn: 'Page Settings' },
          { id: 'password', labelAr: 'تغيير كلمة المرور', labelEn: 'Password' },
          { id: 'delete', labelAr: 'حذف حسابي', labelEn: 'Delete Account' },
        ] as const).map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setSubTab(st.id)}
            className={`px-4 py-2.5 border-b-2 font-bold transition cursor-pointer shrink-0 ${
              subTab === st.id
                ? 'border-pink-600 text-pink-700'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            {isAr ? st.labelAr : st.labelEn}
          </button>
        ))}
      </div>

      <div className="p-5 sm:p-7">
        {/* =================================================================
            SUB-TAB 1: حسابي
            ================================================================= */}
        {subTab === 'my_account' && (
          <div className="space-y-4 max-w-xl mx-auto">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAr ? 'اسم المستخدم:' : 'Display Name:'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAr ? 'البريد الإلكتروني:' : 'Email:'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAr ? 'رقم التواصل لبطاقة vCard (مع رمز الدولة):' : 'vCard Contact Phone:'}
              </label>
              <input
                type="tel"
                dir="ltr"
                value={accountWhatsapp}
                onChange={(e) => setAccountWhatsapp(e.target.value)}
                placeholder="+90 500 000 0000"
                className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-pink-500 text-start font-mono"
              />
              <span className="text-[10px] text-slate-600 block mt-1">
                {isAr
                  ? 'يُعرض هذا الرقم فقط للزوار في صفحتك وبطاقة الاتصال الرقمية (vCard).'
                  : 'Shown to visitors inside your public bio page and vCard contact.'}
              </span>
            </div>

            {/* Full 10 Activity Options matching user screenshot */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAr ? 'أي خيار يمثلك؟' : 'Which option best describes you?'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <select
                value={accountCategory}
                onChange={(e) => setAccountCategory(e.target.value)}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:outline-none focus:border-pink-500"
              >
                {ACCOUNT_ACTIVITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAr ? 'رابط الصفحة:' : 'Page Slug:'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                dir="ltr"
                value={accountSlug}
                onChange={(e) => setAccountSlug(e.target.value)}
                maxLength={30}
                className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-mono font-bold focus:outline-none focus:border-pink-500 text-start"
              />
              <div className="flex justify-between text-[10px] text-slate-600 mt-1 tabular-nums">
                <span>
                  {accountSlug.length}/30 {isAr ? 'حرف' : 'chars'}
                </span>
                <span dir="ltr">linko.alaareklam.com/@{sanitizeSlug(accountSlug, tenant.slug)}</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleSaveMyAccount}
                className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs transition cursor-pointer shadow-xs"
              >
                {isAr ? 'حفظ التغييرات' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}

        {/* =================================================================
            SUB-TAB 2: إعدادات الصفحة
            ================================================================= */}
        {subTab === 'page_settings' && (
          <div className="space-y-6 max-w-xl mx-auto">
            {/* 1. تفعيل شريط البحث في الصفحة */}
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-slate-600" />
                  <span>{isAr ? 'تفعيل شريط البحث في الصفحة' : 'Enable Page Search Bar'}</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {isAr
                    ? 'يُتيح للزوار البحث السريع داخل روابطك وأزرار صفحتك.'
                    : 'Allows visitors to quickly search across your bio links.'}
                </p>
              </div>
              <ToggleSwitch
                checked={enablePageSearch}
                onChange={setEnablePageSearch}
                ariaLabel={isAr ? 'تفعيل شريط البحث في الصفحة' : 'Enable page search bar'}
              />
            </div>

            {/* 2. عرض رمز QR على أجهزة الكمبيوتر (Paid Plans) */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div
                    className={`text-xs font-extrabold flex items-center gap-1.5 ${
                      isPaidPlan ? 'text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? 'عرض رمز QR في صفحتك (يظهر على أجهزة الكمبيوتر)'
                        : 'Show QR Code on Desktop View'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {isAr
                      ? 'يمكّن هذا الرمز زوارك من مسح الرمز وزيارة صفحتك على الجوال بسرعة وسهولة.'
                      : 'Lets desktop visitors scan and open your page on mobile instantly.'}
                  </p>
                </div>
                <ToggleSwitch
                  checked={isPaidPlan && showDesktopQr}
                  disabled={!isPaidPlan}
                  onChange={setShowDesktopQr}
                  ariaLabel={isAr ? 'عرض رمز QR على أجهزة الكمبيوتر' : 'Show desktop QR'}
                />
              </div>

              {!isPaidPlan && (
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                    <span>
                      {isAr
                        ? 'ميزة مدفوعة — متاحة لمشتركي الباقة الأساسية أو PRO.'
                        : 'Paid feature — available on Starter or PRO plans.'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={onGoToBilling}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold transition cursor-pointer shrink-0"
                  >
                    {isAr ? 'احصل على رمز QR' : 'Upgrade Plan'}
                  </button>
                </div>
              )}
            </div>

            {/* 3. رفع أيقونة المتصفح (Favicon) */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <div className="text-xs font-extrabold text-slate-900">
                {isAr ? 'رفع أيقونة المتصفح (Favicon):' : 'Upload Browser Favicon:'}
              </div>

              {!isPaidPlan && (
                <div className="px-3.5 py-2.5 rounded-xl border border-amber-200 bg-amber-50/60 text-xs font-bold text-amber-800 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>
                    {isAr
                      ? 'هذه الميزة متاحة للباقات المدفوعة فقط'
                      : 'This feature is available on paid plans only'}
                  </span>
                </div>
              )}

              <p className="text-[11px] text-slate-600">
                {isAr
                  ? 'الأيقونة الصغيرة التي تظهر في تبويب المتصفح بجانب اسم صفحتك.'
                  : 'The small icon displayed in the browser tab beside your page title.'}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={faviconInputRef}
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.ico,image/png,image/jpeg,image/webp,image/x-icon"
                  disabled={!isPaidPlan}
                  onChange={handleFaviconSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={!isPaidPlan}
                  onClick={() => faviconInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-extrabold transition flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isAr ? 'اختيار ملف' : 'Choose File'}</span>
                </button>
                <span className="text-[11px] text-slate-600 font-semibold truncate max-w-[200px]">
                  {faviconName ||
                    (faviconUrl
                      ? isAr
                        ? 'تم اختيار أيقونة مخصصة'
                        : 'Custom favicon set'
                      : isAr
                        ? 'لم يتم اختيار أي ملف'
                        : 'No file chosen')}
                </span>
                {faviconUrl && isPaidPlan && (
                  <div className="flex items-center gap-2 ms-auto">
                    <img
                      src={faviconUrl}
                      alt="Favicon preview"
                      loading="lazy"
                      decoding="async"
                      className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setFaviconUrl('');
                        setFaviconName('');
                      }}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      aria-label={isAr ? 'حذف الأيقونة' : 'Remove favicon'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {faviconError && (
                <p className="text-[11px] font-bold text-rose-600">{faviconError}</p>
              )}

              <div className="text-[10px] text-slate-600 leading-relaxed">
                {isAr ? (
                  <>
                    الحد الأدنى: 48×48 بكسل · المستحسن: 512×512 بكسل · الحد الأقصى: 1024×1024 بكسل
                    <br />
                    الصيغ المدعومة: PNG, JPEG, JPG, WebP, ICO
                  </>
                ) : (
                  'Min: 48×48px · Recommended: 512×512px · Max: 1024×1024px · PNG, JPEG, JPG, WebP, ICO'
                )}
              </div>
            </div>

            {/* 4. السماح للزوار بتثبيت صفحتك كتطبيق (PWA - PRO only) */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div
                    className={`text-xs font-extrabold flex items-center gap-1.5 ${
                      isProOrHigher ? 'text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? 'السماح للزوار بتثبيت صفحتك كتطبيق'
                        : 'Allow Visitors to Install Page as App'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {isAr
                      ? 'عند التفعيل يمكن لزوار صفحتك إضافتها إلى الشاشة الرئيسية وفتحها كتطبيق مستقل بأيقونته الخاصة.'
                      : 'Allows visitors to add your page to their home screen as a standalone app.'}
                  </p>
                </div>
                <ToggleSwitch
                  checked={isProOrHigher && enablePwaInstall}
                  disabled={!isProOrHigher}
                  onChange={setEnablePwaInstall}
                  ariaLabel={isAr ? 'تثبيت الصفحة كتطبيق' : 'Allow PWA install'}
                />
              </div>

              {!isProOrHigher && (
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                    <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>
                      {isAr
                        ? 'ميزة حصرية لمشتركي PRO — حوّل صفحتك إلى تطبيق يثبّته زوارك بنقرة واحدة.'
                        : 'Exclusive to PRO — turn your page into an installable web app.'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={onGoToBilling}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold transition cursor-pointer shrink-0"
                  >
                    {isAr ? 'ترقية إلى PRO' : 'Upgrade to PRO'}
                  </button>
                </div>
              )}
            </div>

            {/* 5. Existing core toggles */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              {[
                {
                  key: 'enableVCard' as const,
                  title: isAr
                    ? 'تفعيل زر حفظ جهة الاتصال (vCard 3.0)'
                    : 'Enable vCard 3.0 Contact Save',
                  desc: isAr
                    ? 'يسمح للزائر بحفظ رقمك وبياناتك في دفتر الهاتف بضغطة واحدة.'
                    : 'Lets visitors save your contact card with one tap.',
                  checked: tenant.enableVCard !== false,
                },
                {
                  key: 'enableWebShare' as const,
                  title: isAr
                    ? 'تفعيل زر مشاركة الصفحة ورمز QR'
                    : 'Enable Share Button & QR Modal',
                  desc: isAr
                    ? 'يُظهر زر المشاركة السريعة ورمز QR للزوار في صفحتك العامة.'
                    : 'Shows quick share and QR code popup on your public page.',
                  checked: tenant.enableWebShare !== false,
                },
                {
                  key: 'enableAnimations' as const,
                  title: isAr
                    ? 'تأثيرات الإضاءة والحركة التفاعلية'
                    : 'Ambient Glow & Motion Effects',
                  desc: isAr
                    ? 'تفعيل الإضاءة المحيطة الناعمة والحركات التفاعلية على صفحتك.'
                    : 'Subtle ambient glow and interactive animations on your page.',
                  checked: tenant.enableAnimations !== false,
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-extrabold text-slate-900 block">
                      {item.title}
                    </span>
                    <span className="text-[11px] text-slate-500">{item.desc}</span>
                  </div>
                  <ToggleSwitch
                    checked={item.checked}
                    onChange={(next) => setTenant((prev) => ({ ...prev, [item.key]: next }))}
                    ariaLabel={item.title}
                  />
                </div>
              ))}

              {/* Hide Platform Branding */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-extrabold text-slate-900 block">
                    {isAr
                      ? 'إخفاء شعار المنصة (Alaa Reklam · Linko Pro)'
                      : 'Hide Company Branding Footer'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {!canHideBranding
                      ? isAr
                        ? 'في خطتك الحالية يظهر شعار المنصة أسفل صفحتك بشكل دائم.'
                        : 'Platform branding footer is displayed on your current plan.'
                      : isAr
                        ? 'متاح لإخفاء شريط العلامة التجارية أسفل صفحتك العامة.'
                        : 'Hide the footer branding on your public page.'}
                  </span>
                </div>
                <ToggleSwitch
                  checked={canHideBranding && Boolean(tenant.hideBranding)}
                  disabled={!canHideBranding}
                  onChange={(next) => setTenant((prev) => ({ ...prev, hideBranding: next }))}
                  ariaLabel={isAr ? 'إخفاء شعار المنصة' : 'Hide branding'}
                />
              </div>
            </div>

            <div className="flex justify-start pt-2">
              <button
                type="button"
                onClick={handleSavePageSettings}
                className="w-full sm:w-auto px-7 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs transition cursor-pointer"
              >
                {isAr ? 'حفظ التغييرات' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}

        {/* =================================================================
            SUB-TAB 3: تغيير كلمة المرور
            ================================================================= */}
        {subTab === 'password' && (
          <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md mx-auto">
            {passwordFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold border flex items-start gap-2 ${
                  passwordFeedback.type === 'error'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {passwordFeedback.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{passwordFeedback.text}</span>
              </div>
            )}

            {/* Current Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAr ? 'كلمة المرور الحالية:' : 'Current Password:'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPasswords ? 'text' : 'password'}
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>

            {/* New Password + Strength Meter + Generate + Show/Hide */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">
                {isAr ? 'كلمة المرور الجديدة:' : 'New Password:'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:outline-none focus:border-slate-900"
              />

              {/* 4-Segment Strength Bar */}
              <div className="grid grid-cols-4 gap-1.5" dir="ltr">
                {[1, 2, 3, 4].map((seg) => (
                  <div
                    key={seg}
                    className={`h-1.5 rounded-full transition-colors ${
                      strength.score >= seg ? strength.colorClass : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className={`font-extrabold ${strength.textClass}`}>
                  {isAr ? strength.labelAr : strength.labelEn}
                </span>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="font-bold text-slate-800 hover:text-pink-600 transition flex items-center gap-1 cursor-pointer"
                  >
                    {copiedGenerated ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isAr ? 'توليد كلمة مرور قوية' : 'Generate Strong Password'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="font-bold text-slate-600 hover:text-slate-900 transition flex items-center gap-1 cursor-pointer"
                  >
                    {showPasswords ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إخفاء' : 'Hide'}</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إظهار' : 'Show'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <p className="text-[10px] text-slate-600">
                {isAr
                  ? 'استخدم 8 أحرف على الأقل، وامزج بين حروف كبيرة وصغيرة وأرقام ورموز.'
                  : 'Use at least 8 characters mixing uppercase, lowercase, numbers, and symbols.'}
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {isAr ? 'تأكيد كلمة المرور:' : 'Confirm Password:'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <input
                type={showPasswords ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="pt-1 flex flex-col gap-2.5">
              <button
                type="submit"
                disabled={isUpdatingPassword}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-extrabold text-xs transition cursor-pointer flex items-center justify-center gap-2"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>
                  {isUpdatingPassword
                    ? isAr
                      ? 'جاري التحديث...'
                      : 'Updating...'
                    : isAr
                      ? 'تغيير كلمة المرور'
                      : 'Change Password'}
                </span>
              </button>

              <button
                type="button"
                disabled={isSendingReset}
                onClick={handleForgotPassword}
                className="text-xs font-bold text-slate-600 hover:text-slate-900 underline underline-offset-4 transition cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>
                  {isSendingReset
                    ? isAr
                      ? 'جاري إرسال الرابط...'
                      : 'Sending reset link...'
                    : isAr
                      ? 'نسيت كلمة المرور؟'
                      : 'Forgot password?'}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* =================================================================
            SUB-TAB 4: حذف حسابي
            ================================================================= */}
        {subTab === 'delete' && (
          <div className="space-y-4 max-w-lg mx-auto">
            <h3 className="text-sm font-black text-slate-900">
              {isAr ? 'هل تريد حقاً حذف حسابك؟' : 'Do you really want to delete your account?'}
            </h3>

            {/* Detailed 5-point warning alert */}
            <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 border border-rose-200 space-y-2.5 text-rose-900">
              <div className="flex items-center gap-2 text-xs font-black text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  {isAr
                    ? 'تنبيه مهم: حذف الحساب إجراء نهائي ولا يمكن التراجع عنه.'
                    : 'Important warning: Account deletion is permanent and cannot be undone.'}
                </span>
              </div>
              <ul className="list-disc list-inside space-y-1.5 text-[11px] leading-relaxed font-semibold text-rose-800">
                <li>
                  {isAr
                    ? 'ستفقد كل ما يتعلق بحسابك نهائياً: صفحتك، الروابط، المحتوى، الصور، الإحصائيات، والإعدادات.'
                    : 'You will permanently lose your page, links, content, images, analytics, and settings.'}
                </li>
                <li>
                  {isAr
                    ? 'ستفقد شارة التوثيق إن كان حسابك موثّقاً.'
                    : 'You will lose your verification badge if verified.'}
                </li>
                <li>
                  {isAr
                    ? 'سيتم إلغاء اشتراكك الحالي إن كنت مشتركاً في أي باقة، دون استرداد أي مبالغ مدفوعة.'
                    : 'Any active subscription will be cancelled without refund.'}
                </li>
                <li>
                  {isAr
                    ? 'لن تتمكن من استرجاع حسابك نهائياً بعد الحذف.'
                    : 'You will not be able to recover your account after deletion.'}
                </li>
                <li>
                  {isAr
                    ? 'بتأكيدك حذف الحساب فإنك تتنازل عن حقك في أي مطالبات تتعلق بهذا الحساب.'
                    : 'By confirming, you waive any future claims tied to this account.'}
                </li>
              </ul>
            </div>

            {deleteFeedback && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {deleteFeedback}
              </div>
            )}

            {/* Required Reason Select */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr ? 'سبب حذف الحساب:' : 'Reason for deleting:'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <select
                value={deleteReason}
                onChange={(e) => {
                  setDeleteReason(e.target.value);
                  setDeleteFeedback('');
                }}
                className="w-full py-2.5 px-3 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:outline-none focus:border-rose-500"
              >
                <option value="">{isAr ? '-- اختر السبب --' : '-- Select a reason --'}</option>
                {DELETE_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Required exact confirmation phrase */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr
                  ? `لتأكيد الحذف، يرجى كتابة "${requiredDeletePhrase}":`
                  : `To confirm, please type "${requiredDeletePhrase}":`}
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => {
                  setDeleteConfirmText(e.target.value);
                  setDeleteFeedback('');
                }}
                placeholder={requiredDeletePhrase}
                className="w-full py-2.5 px-3 text-xs rounded-xl bg-white border border-slate-300 text-slate-900 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex justify-start pt-1">
              <button
                type="button"
                disabled={!canConfirmDelete || isSubmittingDelete}
                onClick={() => void handleConfirmDeleteAccount()}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 disabled:cursor-not-allowed text-white font-extrabold text-xs transition cursor-pointer"
              >
                {isSubmittingDelete
                  ? isAr
                    ? 'جاري تسجيل الطلب...'
                    : 'Submitting...'
                  : isAr
                    ? 'حذف الحساب'
                    : 'Delete Account'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
