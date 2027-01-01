import React, { useEffect, useMemo, useState } from 'react';
import {
  createRenewalRequest,
  DEFAULT_PLATFORM_SETTINGS,
  fetchTenantBillingProfile,
  formatTimestampDate,
  getDaysRemaining,
  isTenantSubscriptionActive,
  PaymentMethodId,
  PlatformPlanConfig,
  PlatformSettingsDoc,
  RenewalRequestDoc,
  SaasPlanId,
  saveTenantBillingProfile,
  TenantDoc,
} from '../firebase/saasService';
import { AppLang, formatAlaaPrice, pickLang, sanitizeTryRate } from '../utils/i18n';
import {
  Crown,
  Clock,
  Check,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ReceiptText,
  Building2,
  UserCheck,
  ShieldCheck,
  Send,
  CreditCard,
  Gift,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

type BillingStep = 1 | 2;
type DurationMonths = 1 | 3 | 6 | 12;
type InvoiceEntityType = 'individual' | 'company';

interface TaxInvoiceFormState {
  entityType: InvoiceEntityType;
  country: string;
  firstName: string;
  lastName: string;
  companyName: string;
  taxNumber: string;
  taxOffice: string;
  address: string;
  addressLine2: string;
  city: string;
  region: string;
  postalCode: string;
  phoneCode: string;
  phoneNumber: string;
  extraNote: string;
}

const COUNTRY_OPTIONS: { code: string; nameAr: string; nameEn: string; dial: string; flag: string }[] = [
  { code: 'TR', nameAr: 'تركيا', nameEn: 'Turkey', dial: '+90', flag: '🇹🇷' },
  { code: 'SA', nameAr: 'السعودية', nameEn: 'Saudi Arabia', dial: '+966', flag: '🇸🇦' },
  { code: 'AE', nameAr: 'الإمارات', nameEn: 'UAE', dial: '+971', flag: '🇦🇪' },
  { code: 'KW', nameAr: 'الكويت', nameEn: 'Kuwait', dial: '+965', flag: '🇰🇼' },
  { code: 'QA', nameAr: 'قطر', nameEn: 'Qatar', dial: '+974', flag: '🇶🇦' },
  { code: 'BH', nameAr: 'البحرين', nameEn: 'Bahrain', dial: '+973', flag: '🇧🇭' },
  { code: 'OM', nameAr: 'عُمان', nameEn: 'Oman', dial: '+968', flag: '🇴🇲' },
  { code: 'JO', nameAr: 'الأردن', nameEn: 'Jordan', dial: '+962', flag: '🇯🇴' },
  { code: 'EG', nameAr: 'مصر', nameEn: 'Egypt', dial: '+20', flag: '🇪🇬' },
  { code: 'IQ', nameAr: 'العراق', nameEn: 'Iraq', dial: '+964', flag: '🇮🇶' },
  { code: 'SY', nameAr: 'سوريا', nameEn: 'Syria', dial: '+963', flag: '🇸🇾' },
  { code: 'LB', nameAr: 'لبنان', nameEn: 'Lebanon', dial: '+961', flag: '🇱🇧' },
  { code: 'NL', nameAr: 'هولندا', nameEn: 'Netherlands', dial: '+31', flag: '🇳🇱' },
  { code: 'DE', nameAr: 'ألمانيا', nameEn: 'Germany', dial: '+49', flag: '🇩🇪' },
  { code: 'GB', nameAr: 'المملكة المتحدة', nameEn: 'United Kingdom', dial: '+44', flag: '🇬🇧' },
  { code: 'FR', nameAr: 'فرنسا', nameEn: 'France', dial: '+33', flag: '🇫🇷' },
  { code: 'SE', nameAr: 'السويد', nameEn: 'Sweden', dial: '+46', flag: '🇸🇪' },
  { code: 'US', nameAr: 'الولايات المتحدة', nameEn: 'United States', dial: '+1', flag: '🇺🇸' },
];

const DEFAULT_INVOICE_FORM: TaxInvoiceFormState = {
  entityType: 'individual',
  country: 'TR',
  firstName: '',
  lastName: '',
  companyName: '',
  taxNumber: '',
  taxOffice: '',
  address: '',
  addressLine2: '',
  city: '',
  region: '',
  postalCode: '',
  phoneCode: '+90',
  phoneNumber: '',
  extraNote: '',
};

interface BillingPanelProps {
  tenantDoc?: TenantDoc | null;
  tenantPlanRaw?: SaasPlanId;
  tenantDisplayName?: string;
  platformSettings?: PlatformSettingsDoc;
  renewalRequests: RenewalRequestDoc[];
  lang: AppLang;
  isDemoMode?: boolean;
  isRefreshingStatus?: boolean;
  onCheckSubscriptionStatus?: () => void;
  onRefreshRequests?: () => void;
  onToast?: (msg: string) => void;
}

function computePlanPrice(
  plan: PlatformPlanConfig,
  duration: DurationMonths
): {
  total: number;
  baseTotal: number;
  savings: number;
  savingsPct: number;
  monthlyEquivalent: number;
} {
  const monthly = Math.max(0, Number(plan.priceMonthly) || 0);
  const annualMonthly =
    Number(plan.priceAnnual) > 0 && Number(plan.priceAnnual) < monthly
      ? Number(plan.priceAnnual)
      : monthly;
  const baseTotal = monthly * duration;

  let total = baseTotal;
  if (duration === 12) {
    total = annualMonthly * 12;
  } else if (duration === 6) {
    // Fair proportional discount (halfway between monthly and annual rate)
    const sixMoRate = monthly - (monthly - annualMonthly) * 0.5;
    total = Math.round(sixMoRate * 6);
  } else if (duration === 3) {
    // Light quarterly discount (25% of annual savings spread)
    const threeMoRate = monthly - (monthly - annualMonthly) * 0.25;
    total = Math.round(threeMoRate * 3);
  }

  const savings = Math.max(0, Math.round(baseTotal - total));
  const savingsPct = baseTotal > 0 ? Math.round((savings / baseTotal) * 100) : 0;
  const monthlyEquivalent = Math.round((total / duration) * 100) / 100;

  return { total, baseTotal, savings, savingsPct, monthlyEquivalent };
}

function buildCompactInvoiceNote(
  planName: string,
  duration: DurationMonths,
  total: number,
  currency: string,
  form: TaxInvoiceFormState
): string {
  const countryObj = COUNTRY_OPTIONS.find((c) => c.code === form.country);
  const countryLabel = countryObj ? `${countryObj.nameAr} (${countryObj.code})` : form.country;
  const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
  const phone = `${form.phoneCode}${form.phoneNumber.trim()}`;
  const parts: string[] = [
    `[فاتورة ضريبية - ${planName} | ${duration}ش | ${total} ${currency}]`,
    `النوع: ${form.entityType === 'company' ? 'شركة' : 'فرد'}`,
    `الاسم: ${fullName}`,
  ];
  if (form.entityType === 'company') {
    if (form.companyName.trim()) parts.push(`الشركة: ${form.companyName.trim()}`);
    if (form.taxNumber.trim()) parts.push(`الرقم الضريبي: ${form.taxNumber.trim()}`);
    if (form.taxOffice.trim()) parts.push(`الدائرة: ${form.taxOffice.trim()}`);
  }
  const addr = [
    form.address.trim(),
    form.addressLine2.trim(),
    form.city.trim(),
    form.region.trim(),
    form.postalCode.trim(),
    countryLabel,
  ]
    .filter(Boolean)
    .join(', ');
  if (addr) parts.push(`العنوان: ${addr}`);
  if (phone) parts.push(`الهاتف: ${phone}`);
  if (form.extraNote.trim()) parts.push(`ملاحظة: ${form.extraNote.trim()}`);

  return parts.join(' | ').slice(0, 500);
}

export const BillingPanel: React.FC<BillingPanelProps> = ({
  tenantDoc,
  tenantPlanRaw,
  tenantDisplayName,
  platformSettings,
  renewalRequests,
  lang,
  isDemoMode = false,
  isRefreshingStatus = false,
  onCheckSubscriptionStatus,
  onRefreshRequests,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const tryRate = sanitizeTryRate(platformSettings?.tryExchangeRate);

  const plans = useMemo(() => {
    const raw = platformSettings?.plans;
    return raw && raw.length > 0 ? raw : DEFAULT_PLATFORM_SETTINGS.plans;
  }, [platformSettings?.plans]);

  const defaultPlanId: 'starter' | 'pro' | 'enterprise' = useMemo(() => {
    const proExists = plans.some((p) => p.id === 'pro');
    if (proExists) return 'pro';
    return plans[0]?.id || 'pro';
  }, [plans]);

  const [step, setStep] = useState<BillingStep>(1);
  const [selectedPlanId, setSelectedPlanId] = useState<'starter' | 'pro' | 'enterprise'>(
    defaultPlanId
  );
  const [duration, setDuration] = useState<DurationMonths>(12);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('alaa_reklam_store');
  const [showFullComparison, setShowFullComparison] = useState(false);

  const [invoiceForm, setInvoiceForm] = useState<TaxInvoiceFormState>(() => DEFAULT_INVOICE_FORM);

  useEffect(() => {
    let active = true;
    const applyDisplayFallback = () => {
      if (!tenantDisplayName) return;
      const chunks = tenantDisplayName.trim().split(/\s+/);
      setInvoiceForm((prev) => ({
        ...prev,
        firstName: prev.firstName || chunks[0] || '',
        lastName: prev.lastName || chunks.slice(1).join(' ') || '',
      }));
    };

    if (!tenantDoc?.id || isDemoMode) {
      applyDisplayFallback();
      return () => {
        active = false;
      };
    }

    void fetchTenantBillingProfile(tenantDoc.id)
      .then((profile) => {
        if (!active) return;
        if (!profile) {
          applyDisplayFallback();
          return;
        }
        const matchedCountry = COUNTRY_OPTIONS.find((c) => c.code === profile.country);
        const dial = matchedCountry?.dial || '+90';
        const rawPhone = (profile.phone || '').trim();
        const phoneWithoutDial = rawPhone.startsWith(dial)
          ? rawPhone.slice(dial.length).trim()
          : rawPhone;
        setInvoiceForm((prev) => ({
          ...prev,
          entityType: profile.isCorporate ? 'company' : 'individual',
          country: profile.country || prev.country,
          phoneCode: dial,
          phoneNumber: phoneWithoutDial || prev.phoneNumber,
          firstName: profile.firstName || prev.firstName,
          lastName: profile.lastName || prev.lastName,
          companyName: profile.companyName || '',
          taxOffice: profile.taxOffice || '',
          taxNumber: profile.taxNumber || '',
          address: profile.addressLine || '',
          city: profile.city || '',
          region: profile.district || '',
        }));
      })
      .catch(() => {
        if (active) applyDisplayFallback();
      });

    return () => {
      active = false;
    };
  }, [tenantDoc?.id, tenantDisplayName, isDemoMode]);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) || plans[0],
    [plans, selectedPlanId]
  );

  const selectedPricing = useMemo(
    () => computePlanPrice(selectedPlan, duration),
    [selectedPlan, duration]
  );

  const annualMaxSavingsPct = useMemo(() => {
    const pcts = plans.map((p) => computePlanPrice(p, 12).savingsPct);
    return Math.max(...pcts, 0);
  }, [plans]);

  const subActive = tenantDoc ? isTenantSubscriptionActive(tenantDoc) : true;
  const daysRemaining = tenantDoc ? getDaysRemaining(tenantDoc) : 7;
  const currentPlanId: SaasPlanId = tenantDoc?.plan || tenantPlanRaw || 'trial';
  const matchedCurrentPlan = plans.find((p) => p.id === currentPlanId);

  const planLabelMap: Record<SaasPlanId, string> = {
    trial: isAr ? 'تجربة مجانية (7 أيام)' : '7-Day Free Trial',
    starter: isAr ? 'الباقة الأساسية (Starter)' : 'Starter Plan',
    pro: isAr ? 'الباقة الاحترافية (PRO)' : 'PRO Plan',
    enterprise: isAr ? 'باقة الشركات (Enterprise)' : 'Enterprise Plan',
  };

  const durationLabelMap: Record<DurationMonths, string> = {
    1: isAr ? 'شهر واحد' : '1 Month',
    3: isAr ? '3 أشهر' : '3 Months',
    6: isAr ? '6 أشهر' : '6 Months',
    12: isAr ? 'سنة كاملة (12 شهر)' : 'Full Year (12 Months)',
  };

  const featureFlagsMatrix = platformSettings?.planFeatureFlags;
  const comparisonRows = useMemo(
    () => [
      { key: 'analytics' as const, labelAr: 'إحصائيات الزيارات والدول والمصادر', labelEn: 'Live Analytics, Sources & Countries' },
      { key: 'qrStudio' as const, labelAr: 'استوديو رمز QR قابل للطباعة', labelEn: 'Printable QR Code Studio' },
      { key: 'nfcStudio' as const, labelAr: 'استوديو بطاقات NFC الذكية', labelEn: 'Smart NFC Card Studio' },
      { key: 'customerInbox' as const, labelAr: 'صندوق رسائل وطلبات الزبائن', labelEn: 'Customer Messages & Inquiries Inbox' },
      { key: 'nicheWidgets' as const, labelAr: 'بطاقات التخصص (خريطة، ساعات عمل، معرض)', labelEn: 'Niche Widgets (Map, Hours, Gallery)' },
      { key: 'customDomain' as const, labelAr: 'ربط دومين / نطاق مخصص', labelEn: 'Custom Domain Connection' },
      { key: 'hideBranding' as const, labelAr: 'إخفاء شعار المنصة (White-Label)', labelEn: 'Hide Platform Branding' },
    ],
    []
  );

  const updateFormField = <K extends keyof TaxInvoiceFormState>(
    field: K,
    value: TaxInvoiceFormState[K]
  ) => {
    setInvoiceForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleCountryChange = (code: string) => {
    const matched = COUNTRY_OPTIONS.find((c) => c.code === code);
    setInvoiceForm((prev) => ({
      ...prev,
      country: code,
      phoneCode: matched?.dial || prev.phoneCode,
    }));
  };

  const validateInvoiceForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!invoiceForm.firstName.trim()) {
      errs.firstName = isAr ? 'الاسم الأول مطلوب' : 'First name is required';
    }
    if (!invoiceForm.lastName.trim()) {
      errs.lastName = isAr ? 'الاسم الأخير مطلوب' : 'Last name is required';
    }
    if (invoiceForm.entityType === 'company') {
      if (!invoiceForm.companyName.trim()) {
        errs.companyName = isAr ? 'اسم الشركة مطلوب للفاتورة الضريبية' : 'Company name is required';
      }
      if (!invoiceForm.taxNumber.trim()) {
        errs.taxNumber = isAr ? 'الرقم الضريبي مطلوب' : 'Tax ID number is required';
      }
    }
    if (!invoiceForm.address.trim()) {
      errs.address = isAr ? 'العنوان مطلوب لإصدار الفاتورة' : 'Street address is required';
    }
    if (!invoiceForm.city.trim()) {
      errs.city = isAr ? 'المدينة مطلوبة' : 'City is required';
    }
    if (!invoiceForm.region.trim()) {
      errs.region = isAr ? 'المنطقة / الولاية مطلوبة' : 'State / Region is required';
    }
    const cleanPhone = invoiceForm.phoneNumber.replace(/\D/g, '');
    if (cleanPhone.length < 7) {
      errs.phoneNumber = isAr ? 'يرجى إدخال رقم هاتف / واتساب صحيح' : 'Enter a valid phone / WhatsApp number';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!validateInvoiceForm()) {
      setFeedback({
        type: 'error',
        text: isAr
          ? 'يرجى إكمال الحقول المطلوبة لإصدار الفاتورة الضريبية بشكل صحيح.'
          : 'Please fill in all required tax invoice fields.',
      });
      return;
    }

    if (!tenantDoc || isDemoMode) {
      setFeedback({
        type: 'error',
        text: isAr
          ? 'حفظ بيانات الفاتورة الضريبية وإرسال طلب التفعيل متاحان للحسابات المسجلة بعد تسجيل الدخول.'
          : 'Saving tax invoice details and submitting orders require a signed-in account.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const fullAddressLine = [
        invoiceForm.address.trim(),
        invoiceForm.addressLine2.trim(),
        invoiceForm.postalCode.trim(),
      ]
        .filter(Boolean)
        .join(', ');

      await saveTenantBillingProfile(tenantDoc.id, {
        isCorporate: invoiceForm.entityType === 'company',
        firstName: invoiceForm.firstName.trim(),
        lastName: invoiceForm.lastName.trim(),
        phone: `${invoiceForm.phoneCode}${invoiceForm.phoneNumber.trim()}`,
        email: tenantDoc.ownerEmail || '',
        country: invoiceForm.country,
        city: invoiceForm.city.trim(),
        district: invoiceForm.region.trim(),
        addressLine: fullAddressLine,
        companyName: invoiceForm.entityType === 'company' ? invoiceForm.companyName.trim() : '',
        taxOffice: invoiceForm.entityType === 'company' ? invoiceForm.taxOffice.trim() : '',
        taxNumber: invoiceForm.entityType === 'company' ? invoiceForm.taxNumber.trim() : '',
      });

      const compactNote = buildCompactInvoiceNote(
        isAr ? selectedPlan.nameAr : selectedPlan.nameEn,
        duration,
        selectedPricing.total,
        selectedPlan.currency || 'USD',
        invoiceForm
      );

      await createRenewalRequest(tenantDoc, {
        requestedPlan: selectedPlan.id,
        paymentMethod,
        note: compactNote,
        billingCycle: duration === 12 ? 'yearly' : 'monthly',
        amount: selectedPricing.total,
      });

      setInvoiceForm((prev) => ({ ...prev, extraNote: '' }));
      setFeedback({
        type: 'success',
        text: isAr
          ? 'تم حفظ معلومات الفاتورة الضريبية وإرسال طلب الاشتراك للإدارة بنجاح. سيتم إصدار الفاتورة وتفعيل الباقة فور المراجعة.'
          : 'Tax invoice details saved and subscription request sent! Activation will follow review.',
      });
      onToast?.(
        isAr ? 'تم إرسال طلب الاشتراك مع بيانات الفاتورة الضريبية' : 'Order & tax invoice request submitted'
      );
      onRefreshRequests?.();
    } catch {
      setFeedback({
        type: 'error',
        text: isAr
          ? 'تعذر إرسال الطلب حالياً. يرجى المحاولة مرة أخرى.'
          : 'Unable to submit request right now. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectAnnualPromo = () => {
    const proExists = plans.some((p) => p.id === 'pro');
    setSelectedPlanId(proExists ? 'pro' : plans[0].id);
    setDuration(12);
    setStep(1);
    const el = document.getElementById('billing-order-summary');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const currency = selectedPlan.currency || 'USD';
  const showTryApprox = !currency || currency === 'USD';

  return (
    <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6 text-start">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 rtl:leading-[1.4]">
            {isAr ? 'الاشتراك والتجديد والفاتورة الضريبية' : 'Subscription, Renewal & Tax Invoice'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {isAr
              ? 'قارن الباقات واختر مدة الاشتراك وأكمل معلومات الفاتورة الضريبية بخطوتين فقط'
              : 'Compare plans, pick your duration, and submit tax invoice details in 2 simple steps'}
          </p>
        </div>

        {/* Clean 2-Step Indicator */}
        <div className="flex items-center gap-2 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition cursor-pointer ${
              step === 1
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-black ${
                step === 1 ? 'bg-white text-slate-900' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {step === 2 ? <Check className="w-3 h-3" /> : '1'}
            </span>
            <span>{isAr ? 'اختيار الباقة' : 'Choose Plan'}</span>
          </button>

          <span className="w-5 h-px bg-slate-200 hidden sm:block" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setStep(2)}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition cursor-pointer ${
              step === 2
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <span
              className={`w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-black ${
                step === 2 ? 'bg-white text-slate-900' : 'bg-slate-200 text-slate-600'
              }`}
            >
              2
            </span>
            <span>{isAr ? 'الفاتورة وإتمام الطلب' : 'Tax Invoice'}</span>
          </button>
        </div>
      </div>

      {/* Kept from existing design: Live Current Subscription Status Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400 shrink-0" />
            <span className="text-sm font-extrabold">
              {isAr ? 'الباقة الحالية:' : 'Current Plan:'} {planLabelMap[currentPlanId]}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-extrabold ${
                tenantDoc?.status === 'suspended'
                  ? 'text-rose-300'
                  : !subActive
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              {tenantDoc?.status === 'suspended'
                ? isAr
                  ? 'موقوف من الإدارة'
                  : 'Suspended'
                : !subActive
                  ? isAr
                    ? 'منتهي الصلاحية'
                    : 'Expired'
                  : tenantDoc?.status === 'trial'
                    ? isAr
                      ? `تجربة نشطة · ${daysRemaining} يوم متبقي`
                      : `Active Trial · ${daysRemaining}d left`
                    : isAr
                      ? `اشتراك نشط · ${daysRemaining} يوم متبقي`
                      : `Active · ${daysRemaining}d left`}
            </span>
            {onCheckSubscriptionStatus && !isDemoMode && (
              <button
                type="button"
                disabled={isRefreshingStatus}
                onClick={onCheckSubscriptionStatus}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold border border-white/15 transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 shrink-0 ${isRefreshingStatus ? 'animate-spin' : ''}`} />
                <span>
                  {isRefreshingStatus
                    ? pickLang(lang, 'جاري التحديث...', 'Checking...', 'Kontrol ediliyor...')
                    : pickLang(lang, 'تحديث الحالة', 'Check Status', 'Durumu Güncelle')}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
          <span className="text-slate-300 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {isAr ? 'تاريخ انتهاء الاشتراك:' : 'Expires On:'}{' '}
              <strong className="text-white tabular-nums">
                {tenantDoc
                  ? formatTimestampDate(tenantDoc.expiresAt, lang)
                  : isAr
                    ? 'حساب تجريبي'
                    : 'Demo Mode'}
              </strong>
            </span>
          </span>
          <span className="font-mono font-bold text-rose-300" dir="ltr">
            {matchedCurrentPlan ? (
              <>
                {formatAlaaPrice(matchedCurrentPlan.priceMonthly, matchedCurrentPlan.currency)}
                {(!matchedCurrentPlan.currency || matchedCurrentPlan.currency === 'USD') &&
                  matchedCurrentPlan.priceMonthly > 0 && (
                    <span className="text-slate-300 ms-2 text-[11px]">
                      (≈{' '}
                      {formatAlaaPrice(
                        matchedCurrentPlan.priceMonthly,
                        'TRY',
                        tryRate,
                        true
                      )}
                      )
                    </span>
                  )}{' '}
                / {pickLang(lang, 'شهرياً', 'mo', 'ay')}
              </>
            ) : currentPlanId === 'trial' ? (
              pickLang(lang, 'مجاني لمدة 7 أيام', '7-Day Free Trial', '7 Gün Ücretsiz')
            ) : (
              currentPlanId.toUpperCase()
            )}
          </span>
        </div>
      </div>

      {/* =====================================================================
          STEP 1: PROMO BANNER + PLAN COMPARISON + DURATION + ORDER SUMMARY
          ===================================================================== */}
      {step === 1 && (
        <div className="space-y-8">
          {/* Annual PRO Free Design Gift Banner */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-bold">
                <Gift className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'عرض هدية محدودة للاشتراك السنوي' : 'Limited Annual Plan Gift'}</span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 rtl:leading-[1.4] leading-snug">
                {isAr
                  ? 'اشترك في باقة PRO لمدة سنة وصفحتك نصممها لك مجاناً'
                  : 'Subscribe to PRO annually and we design your page for free'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isAr
                  ? 'فريق علاء ريكلام يبني لك صفحة متكاملة مطابقة لهوية نشاطك: الألوان، الخطوط، الصور، والروابط الذكية — جاهزة للنشر على حسابك.'
                  : 'Our design team builds a turnkey bio page matching your brand identity, colors, imagery, and smart links.'}
              </p>
              <ul className="space-y-1.5 text-xs font-bold text-slate-700 pt-1">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'تصميم احترافي يناسب نشاطك وهويتك' : 'Bespoke design tailored to your brand'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'صفحة جاهزة للنشر ومربوطة بحسابك مباشرة' : 'Ready to publish directly on your account'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{isAr ? 'تعديل حر من لوحة التحكم في أي وقت' : 'Full editing freedom from your dashboard anytime'}</span>
                </li>
              </ul>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSelectAnnualPromo}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-bold transition cursor-pointer flex items-center gap-2 shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5 text-rose-100" />
                  <span>
                    {isAr ? 'اشترك سنة واحصل على التصميم مجاناً' : 'Choose Annual + Free Design'}
                  </span>
                </button>
              </div>
            </div>

            {/* Dual angled real template phone previews */}
            <div className="md:col-span-5 h-52 md:h-full min-h-[210px] bg-slate-100 relative flex items-center justify-center p-4 overflow-hidden">
              <div className="w-28 h-48 rounded-2xl bg-slate-900 p-1.5 shadow-xl transform -rotate-12 -translate-x-4 translate-y-2 border border-slate-700 overflow-hidden">
                <img
                  src="/assets/templates/law-office.webp"
                  alt=""
                  width={224}
                  height={384}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
              <div className="w-28 h-48 rounded-2xl bg-slate-900 p-1.5 shadow-2xl transform rotate-6 translate-x-3 -translate-y-1 border border-slate-700 overflow-hidden z-10">
                <img
                  src="/assets/templates/specialty-coffee.webp"
                  alt=""
                  width={224}
                  height={384}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Side-by-Side Plan Comparison */}
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-slate-900 rtl:leading-[1.4]">
                {isAr ? 'مقارنة الخطط' : 'Compare Plans'}
              </h3>
              <div className="w-10 h-0.5 bg-slate-900 mx-auto" />
            </div>

            {/* Monthly / Annual Switch */}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDuration(1)}
                className={`text-xs font-bold transition cursor-pointer ${
                  duration !== 12 ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isAr ? 'الخطة الشهرية' : 'Monthly'}
              </button>

              <button
                type="button"
                dir="ltr"
                role="switch"
                aria-checked={duration === 12}
                aria-label={isAr ? 'تبديل بين الخطة الشهرية والسنوية' : 'Toggle monthly or annual billing'}
                onClick={() => setDuration((prev) => (prev === 12 ? 1 : 12))}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex items-center ${
                  duration === 12 ? 'bg-pink-600 justify-end' : 'bg-slate-300 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
              </button>

              <button
                type="button"
                onClick={() => setDuration(12)}
                className={`text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                  duration === 12 ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{isAr ? 'الخطة السنوية' : 'Annual'}</span>
                {annualMaxSavingsPct > 0 && (
                  <span className="text-emerald-700 font-bold tabular-nums">
                    {isAr ? `· وفّر حتى ${annualMaxSavingsPct}%` : `· Save up to ${annualMaxSavingsPct}%`}
                  </span>
                )}
              </button>
            </div>

            {/* Plan Cards Grid */}
            <div
              className={`grid grid-cols-1 gap-4 ${
                plans.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              {plans.map((plan) => {
                const isSelected = plan.id === selectedPlanId;
                const priceInfo = computePlanPrice(plan, duration === 12 ? 12 : 1);
                const featuresList = isAr ? plan.featuresAr : plan.featuresEn;
                const planCurrency = plan.currency || 'USD';
                const planIsUsd = !planCurrency || planCurrency === 'USD';

                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-5 flex flex-col justify-between transition border-2 ${
                      isSelected
                        ? 'border-slate-900 bg-white shadow-sm'
                        : plan.popular
                          ? 'border-pink-400 bg-pink-50/40'
                          : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="text-center space-y-1">
                        {plan.popular && (
                          <div className="text-[11px] font-bold text-pink-700">
                            {isAr ? 'الأكثر طلباً' : 'Most Popular'}
                          </div>
                        )}
                        <h4 className="text-base font-bold text-slate-900">
                          {isAr ? plan.nameAr : plan.nameEn}
                        </h4>
                        <div className="flex items-baseline justify-center gap-1.5 pt-1" dir="ltr">
                          <span className="text-3xl font-bold text-slate-900 tabular-nums">
                            {formatAlaaPrice(priceInfo.monthlyEquivalent, planCurrency)}
                          </span>
                          <span className="text-xs font-bold text-slate-600">
                            / {isAr ? 'شهرياً' : 'mo'}
                          </span>
                        </div>
                        {duration === 12 && priceInfo.savingsPct > 0 && (
                          <div className="text-[11px] text-slate-600 font-bold" dir="ltr">
                            <span className="line-through me-1.5">
                              {formatAlaaPrice(plan.priceMonthly, planCurrency)}
                            </span>
                            <span className="text-emerald-700 font-bold">
                              {isAr ? `توفير ${priceInfo.savingsPct}%` : `Save ${priceInfo.savingsPct}%`}
                            </span>
                          </div>
                        )}
                        {planIsUsd && priceInfo.monthlyEquivalent > 0 && (
                          <div className="text-[11px] text-slate-600 font-mono tabular-nums" dir="ltr">
                            ≈ {formatAlaaPrice(priceInfo.monthlyEquivalent, 'TRY', tryRate, true)} /{' '}
                            {isAr ? 'شهرياً' : 'mo'}
                          </div>
                        )}
                        <p className="text-[11px] text-slate-600 leading-relaxed pt-1">
                          {isAr ? plan.descriptionAr : plan.descriptionEn}
                        </p>
                      </div>

                      <div className="border-t border-slate-200/80 pt-3.5 space-y-2">
                        {featuresList.map((feat, idx) => (
                          <div key={idx} className="flex items-start gap-2 text-xs text-slate-700 font-semibold">
                            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`mt-5 w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-300 text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {isSelected
                        ? isAr
                          ? '✓ الباقة المختارة'
                          : '✓ Selected Plan'
                        : isAr
                          ? 'اختر هذه الباقة'
                          : 'Select Plan'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Expandable Full Comparison Matrix */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowFullComparison((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold transition cursor-pointer"
              >
                <span>
                  {showFullComparison
                    ? isAr
                      ? 'إخفاء المقارنة التفصيلية'
                      : 'Hide Detailed Comparison'
                    : isAr
                      ? 'عرض مقارنة المميزات بشكل مفصل'
                      : 'Show Detailed Feature Comparison'}
                </span>
                {showFullComparison ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {showFullComparison && featureFlagsMatrix && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-4 text-start font-extrabold text-slate-700">
                        {isAr ? 'الميزة' : 'Feature'}
                      </th>
                      {plans.map((p) => (
                        <th key={p.id} className="py-3 px-3 text-center font-black text-slate-900">
                          {p.id.toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {comparisonRows.map((row) => (
                      <tr key={row.key} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-semibold text-slate-700">
                          {isAr ? row.labelAr : row.labelEn}
                        </td>
                        {plans.map((p) => {
                          const enabled = Boolean(featureFlagsMatrix[p.id]?.[row.key]);
                          return (
                            <td key={p.id} className="py-2.5 px-3 text-center">
                              {enabled ? (
                                <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                              ) : (
                                <span className="text-slate-300 font-bold">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Duration Picker + Order Summary */}
          <div
            id="billing-order-summary"
            className="pt-6 border-t border-slate-200 space-y-6"
          >
            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold text-slate-900 rtl:leading-[1.4]">
                {isAr ? 'اختر مدة الاشتراك' : 'Choose Subscription Duration'}
              </h3>
              <p className="text-xs text-slate-600">
                {isAr
                  ? 'كلما طالت مدة الاشتراك، زادت نسبة التوفير في السعر الإجمالي'
                  : 'Longer billing periods unlock bigger savings automatically'}
              </p>
            </div>

            {/* Segmented Duration Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
              {([1, 3, 6, 12] as DurationMonths[]).map((d) => {
                const active = duration === d;
                const dInfo = computePlanPrice(selectedPlan, d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDuration(d)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex flex-col items-center gap-0.5 ${
                      active
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>
                      {d === 1
                        ? isAr
                          ? 'شهر واحد'
                          : '1 Month'
                        : d === 3
                          ? isAr
                            ? '3 أشهر'
                            : '3 Months'
                          : d === 6
                            ? isAr
                              ? '6 أشهر'
                              : '6 Months'
                            : isAr
                              ? 'سنة كاملة'
                              : '1 Year'}
                    </span>
                    {dInfo.savingsPct > 0 ? (
                      <span className="text-[10px] font-bold text-emerald-700 tabular-nums">
                        {isAr ? `وفّر ${dInfo.savingsPct}%` : `Save ${dInfo.savingsPct}%`}
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-600">
                        {isAr ? 'السعر الأساسي' : 'Standard'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Order Summary & Payment Method */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 space-y-3">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-slate-600" />
                  <span>{isAr ? 'طريقة الدفع / التفعيل' : 'Payment / Activation Method'}</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('alaa_reklam_store')}
                    className={`p-3.5 rounded-xl border-2 text-start transition cursor-pointer space-y-1 ${
                      paymentMethod === 'alaa_reklam_store'
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 bg-white hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">
                      {isAr ? 'متجر علاء ريكلام الرئيسي' : 'Alaa Reklam Store'}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {isAr
                        ? 'دفع عبر المتجر مع فاتورة ضريبية رسمية'
                        : 'Pay via store with official tax invoice'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('master_direct')}
                    className={`p-3.5 rounded-xl border-2 text-start transition cursor-pointer space-y-1 ${
                      paymentMethod === 'master_direct'
                        ? 'border-slate-900 bg-slate-50'
                        : 'border-slate-200 bg-white hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">
                      {isAr ? 'تحويل بنكي / تفعيل مباشر' : 'Bank Transfer / Direct Activation'}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {isAr
                        ? 'تحويل مباشر وتفعيل فوري عبر الإدارة'
                        : 'Direct transfer reviewed by platform admin'}
                    </div>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2.5">
                  <ReceiptText className="w-4 h-4 text-slate-700" />
                  <span>{isAr ? 'ملخص الطلب' : 'Order Summary'}</span>
                </h4>

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 font-semibold">
                      {isAr ? 'الباقة المختارة' : 'Selected Plan'}
                    </span>
                    <span className="font-bold text-slate-900">
                      {isAr ? selectedPlan.nameAr : selectedPlan.nameEn}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 font-semibold">{isAr ? 'المدة' : 'Duration'}</span>
                    <span className="font-bold text-slate-900">
                      {durationLabelMap[duration]}
                    </span>
                  </div>
                  {selectedPricing.savings > 0 && (
                    <div className="flex items-center justify-between gap-2 text-emerald-700">
                      <span className="font-semibold">{isAr ? 'قيمة التوفير' : 'Discount Saved'}</span>
                      <span className="font-bold tabular-nums" dir="ltr">
                        -{formatAlaaPrice(selectedPricing.savings, currency)}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-slate-200 pt-2.5 flex items-baseline justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      {isAr ? 'المجموع الإجمالي' : 'Total Due'}
                    </span>
                    <div className="text-end" dir="ltr">
                      <div className="text-lg font-bold text-slate-900 tabular-nums">
                        {formatAlaaPrice(selectedPricing.total, currency)}
                      </div>
                      {showTryApprox && selectedPricing.total > 0 && (
                        <div className="text-[11px] font-mono text-slate-600">
                          ≈ {formatAlaaPrice(selectedPricing.total, 'TRY', tryRate, true)}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-semibold pt-1">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {isAr
                      ? 'تُصدر فاتورة ضريبية رسمية بناءً على البيانات في الخطوة التالية'
                      : 'An official tax invoice is prepared using your Step 2 billing details'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setStep(2);
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>
                    {isAr ? 'متابعة لمعلومات الفاتورة الضريبية' : 'Continue to Tax Invoice'}
                  </span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          STEP 2: TAX INVOICE BILLING DETAILS FORM
          ===================================================================== */}
      {step === 2 && (
        <div className="space-y-5 max-w-2xl mx-auto w-full">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5"
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{isAr ? 'العودة لاختيار الباقة' : 'Back to Plans'}</span>
            </button>
          </div>

          {/* Selected Plan Bar */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-slate-500">
                {isAr ? 'الباقة المختارة' : 'Selected Plan'}
              </div>
              <div className="text-sm font-black text-slate-900">
                {isAr ? selectedPlan.nameAr : selectedPlan.nameEn} · {durationLabelMap[duration]}
              </div>
            </div>
            <div className="text-end" dir="ltr">
              <div className="text-[11px] font-bold text-slate-500">
                {isAr ? 'المجموع' : 'Total'}
              </div>
              <div className="text-lg font-black text-slate-900 tabular-nums">
                {formatAlaaPrice(selectedPricing.total, currency)}
              </div>
            </div>
          </div>

          {/* Tax Invoice Form */}
          <form
            onSubmit={handleSubmitOrder}
            className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-5"
          >
            <div className="text-center space-y-1.5 pb-2 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900 flex items-center justify-center gap-2 rtl:leading-[1.4]">
                <ReceiptText className="w-5 h-5 text-slate-700" />
                <span>{isAr ? 'معلومات الفاتورة الضريبية' : 'Tax Invoice Billing Details'}</span>
              </h3>
              <p className="text-xs text-slate-600">
                {isAr
                  ? 'أدخل بيانات الفوترة الرسمية لإصدار الفاتورة الضريبية وتفعيل اشتراكك'
                  : 'Provide official billing details to generate your tax invoice and activate your plan'}
              </p>
            </div>

            {feedback && (
              <div
                className={`p-3.5 rounded-xl text-xs font-bold border flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            {/* Invoice Type: Individual vs Company */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => updateFormField('entityType', 'individual')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  invoiceForm.entityType === 'individual'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                <span>{isAr ? 'فردي (شخصي)' : 'Individual'}</span>
              </button>
              <button
                type="button"
                onClick={() => updateFormField('entityType', 'company')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  invoiceForm.entityType === 'company'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="w-4 h-4" />
                <span>{isAr ? 'شركة (فاتورة ضريبية)' : 'Company / Tax ID'}</span>
              </button>
            </div>

            {/* Country */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr ? 'الدولة' : 'Country'} <span className="text-rose-500">*</span>
              </label>
              <select
                value={invoiceForm.country}
                onChange={(e) => handleCountryChange(e.target.value)}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {isAr ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </select>
            </div>

            {/* First & Last Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  {isAr ? 'الاسم الأول' : 'First Name'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={invoiceForm.firstName}
                  onChange={(e) => updateFormField('firstName', e.target.value)}
                  placeholder={isAr ? 'الاسم الأول' : 'First name'}
                  className={`w-full py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                    fieldErrors.firstName
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                {fieldErrors.firstName && (
                  <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.firstName}</p>
                )}
              </div>
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  {isAr ? 'الاسم الأخير' : 'Last Name'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={invoiceForm.lastName}
                  onChange={(e) => updateFormField('lastName', e.target.value)}
                  placeholder={isAr ? 'الاسم الأخير' : 'Last name'}
                  className={`w-full py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                    fieldErrors.lastName
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                {fieldErrors.lastName && (
                  <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.lastName}</p>
                )}
              </div>
            </div>

            {/* Company Tax Fields */}
            {invoiceForm.entityType === 'company' && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">
                    {isAr ? 'اسم الشركة / المؤسسة' : 'Company Name'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={invoiceForm.companyName}
                    onChange={(e) => updateFormField('companyName', e.target.value)}
                    placeholder={isAr ? 'الاسم الرسمي المسجّل للشركة' : 'Official registered company name'}
                    className={`w-full py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                      fieldErrors.companyName
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-slate-200 focus:border-slate-900'
                    }`}
                  />
                  {fieldErrors.companyName && (
                    <p className="text-[11px] font-bold text-rose-600 mt-1">
                      {fieldErrors.companyName}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      {isAr ? 'الرقم الضريبي / Vergi No' : 'Tax ID / VAT Number'}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={invoiceForm.taxNumber}
                      onChange={(e) => updateFormField('taxNumber', e.target.value)}
                      placeholder="1234567890"
                      className={`w-full py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                        fieldErrors.taxNumber
                          ? 'border-rose-400 focus:border-rose-500'
                          : 'border-slate-200 focus:border-slate-900'
                      }`}
                    />
                    {fieldErrors.taxNumber && (
                      <p className="text-[11px] font-bold text-rose-600 mt-1">
                        {fieldErrors.taxNumber}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1">
                      {isAr ? 'دائرة الضريبة (اختياري)' : 'Tax Office (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={invoiceForm.taxOffice}
                      onChange={(e) => updateFormField('taxOffice', e.target.value)}
                      placeholder={isAr ? 'مثال: Şişli Vergi Dairesi' : 'e.g. Local Tax Office'}
                      className="w-full py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Street Address */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr ? 'العنوان' : 'Street Address'} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={invoiceForm.address}
                onChange={(e) => updateFormField('address', e.target.value)}
                placeholder={isAr ? 'الشارع، رقم المبنى' : 'Street, building number'}
                className={`w-full py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                  fieldErrors.address
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-slate-200 focus:border-slate-900'
                }`}
              />
              {fieldErrors.address && (
                <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.address}</p>
              )}
            </div>

            {/* Optional Address Line 2 */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr ? 'العنوان الإضافي' : 'Apartment / Suite'}{' '}
                <span className="text-slate-400 font-semibold">
                  ({isAr ? 'اختياري' : 'optional'})
                </span>
              </label>
              <input
                type="text"
                value={invoiceForm.addressLine2}
                onChange={(e) => updateFormField('addressLine2', e.target.value)}
                placeholder={isAr ? 'شقة، مكتب، جناح، طابق' : 'Apt, suite, floor'}
                className="w-full py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            {/* City & Region */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  {isAr ? 'المدينة' : 'City'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={invoiceForm.city}
                  onChange={(e) => updateFormField('city', e.target.value)}
                  placeholder={isAr ? 'المدينة' : 'City'}
                  className={`w-full py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                    fieldErrors.city
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                {fieldErrors.city && (
                  <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.city}</p>
                )}
              </div>
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  {isAr ? 'المنطقة / الولاية' : 'Region / State'}{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={invoiceForm.region}
                  onChange={(e) => updateFormField('region', e.target.value)}
                  placeholder={isAr ? 'المنطقة' : 'State / Province'}
                  className={`w-full py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                    fieldErrors.region
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                {fieldErrors.region && (
                  <p className="text-[11px] font-bold text-rose-600 mt-1">{fieldErrors.region}</p>
                )}
              </div>
            </div>

            {/* Postal Code */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr ? 'الرمز البريدي' : 'Postal Code'}{' '}
                <span className="text-slate-400 font-semibold">
                  ({isAr ? 'اختياري' : 'optional'})
                </span>
              </label>
              <input
                type="text"
                dir="ltr"
                value={invoiceForm.postalCode}
                onChange={(e) => updateFormField('postalCode', e.target.value)}
                placeholder="34000"
                className="w-full py-2.5 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            {/* Phone / WhatsApp */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr ? 'رقم الجوال / واتساب' : 'Phone / WhatsApp'}{' '}
                <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-stretch gap-2" dir="ltr">
                <select
                  value={invoiceForm.phoneCode}
                  onChange={(e) => updateFormField('phoneCode', e.target.value)}
                  className="px-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.dial}>
                      {c.flag} {c.dial}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={invoiceForm.phoneNumber}
                  onChange={(e) => updateFormField('phoneNumber', e.target.value)}
                  placeholder="500 000 0000"
                  className={`flex-1 py-2.5 px-3 rounded-xl bg-white border text-xs text-slate-900 focus:outline-none ${
                    fieldErrors.phoneNumber
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
              </div>
              {fieldErrors.phoneNumber && (
                <p className="text-[11px] font-bold text-rose-600 mt-1">
                  {fieldErrors.phoneNumber}
                </p>
              )}
            </div>

            {/* Extra Note / Reference */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1">
                {isAr ? 'رقم الحوالة أو ملاحظة إضافية' : 'Order Reference / Notes'}{' '}
                <span className="text-slate-400 font-semibold">
                  ({isAr ? 'اختياري' : 'optional'})
                </span>
              </label>
              <textarea
                rows={2}
                maxLength={200}
                value={invoiceForm.extraNote}
                onChange={(e) => updateFormField('extraNote', e.target.value)}
                placeholder={
                  isAr
                    ? 'رقم الطلب من المتجر أو رقم إيصال التحويل إن وجد...'
                    : 'Store order number or bank transfer receipt reference...'
                }
                className="w-full py-2 px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || isDemoMode}
              className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>
                {submitting
                  ? isAr
                    ? 'جاري حفظ الفاتورة وإرسال الطلب...'
                    : 'Saving & Submitting...'
                  : isAr
                    ? 'حفظ معلومات الفاتورة وإرسال طلب الاشتراك'
                    : 'Save Tax Invoice & Submit Order'}
              </span>
            </button>
          </form>
        </div>
      )}

      {/* Kept from existing design: Real Renewal Requests History */}
      <div className="space-y-3 pt-4 border-t border-slate-200">
        <h3 className="text-xs font-bold text-slate-900">
          {isAr
            ? 'سجل طلبات الاشتراك والتجديد السابقة:'
            : 'Your Renewal Requests History:'}
        </h3>
        {renewalRequests.length === 0 ? (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 font-bold text-center">
            {isAr
              ? 'لا توجد طلبات تجديد مسجلة حتى الآن.'
              : 'No renewal requests submitted yet.'}
          </div>
        ) : (
          <div className="space-y-2">
            {renewalRequests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-slate-900 uppercase">
                      {req.requestedPlan}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 font-mono">
                      {formatTimestampDate(req.createdAt, lang)}
                    </span>
                  </div>
                  {req.note && (
                    <p className="text-[11px] text-slate-600 leading-relaxed break-words">
                      {req.note}
                    </p>
                  )}
                  {req.adminReply && (
                    <p className="text-[11px] font-bold text-purple-700">
                      {isAr ? 'رد الإدارة:' : 'Admin Reply:'} {req.adminReply}
                    </p>
                  )}
                </div>
                <span
                  className={`text-[11px] font-extrabold w-fit shrink-0 ${
                    req.requestStatus === 'approved'
                      ? 'text-emerald-700'
                      : req.requestStatus === 'rejected'
                        ? 'text-pink-700'
                        : 'text-amber-700'
                  }`}
                >
                  {req.requestStatus === 'approved'
                    ? isAr
                      ? '✓ مُفعّل'
                      : '✓ Approved'
                    : req.requestStatus === 'rejected'
                      ? isAr
                        ? '✕ مرفوض'
                        : '✕ Rejected'
                      : isAr
                        ? '⏳ قيد المراجعة'
                        : '⏳ Pending'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
