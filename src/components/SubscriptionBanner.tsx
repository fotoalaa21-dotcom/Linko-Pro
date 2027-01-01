import React, { useState } from 'react';
import {
  Clock,
  ShieldAlert,
  Crown,
  Save,
  CheckCircle2,
  X,
  Send,
  AlertCircle,
  Lock,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import {
  createRenewalRequest,
  formatTimestampDate,
  getDaysRemaining,
  isTenantSubscriptionActive,
  PaymentMethodId,
  RenewalRequestDoc,
  TenantDoc,
} from '../firebase/saasService';
import { AppLang, pickLang } from '../utils/i18n';

interface SubscriptionBannerProps {
  tenantDoc: TenantDoc;
  lang: AppLang;
  isMasterViewing?: boolean;
  isSaving: boolean;
  isRefreshingStatus?: boolean;
  hasUnsavedChanges?: boolean;
  saveFeedback?: { type: 'success' | 'error'; text: string } | null;
  renewalRequests: RenewalRequestDoc[];
  onSaveToCloud: () => void;
  onRefreshRequests: () => void;
  onCheckSubscriptionStatus?: () => void;
}

export const SubscriptionBanner: React.FC<SubscriptionBannerProps> = ({
  tenantDoc,
  lang,
  isMasterViewing = false,
  isSaving,
  isRefreshingStatus = false,
  saveFeedback,
  renewalRequests,
  onSaveToCloud,
  onRefreshRequests,
  onCheckSubscriptionStatus,
}) => {
  const isAr = lang === 'ar';
  const isActive = isTenantSubscriptionActive(tenantDoc);
  const daysLeft = getDaysRemaining(tenantDoc);
  const canEdit = isMasterViewing || isActive;

  const [showRenewalModal, setShowRenewalModal] = useState(false);
  const [requestedPlan, setRequestedPlan] = useState<'starter' | 'pro' | 'enterprise'>('pro');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('alaa_reklam_store');
  const [note, setNote] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqFeedback, setReqFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const planLabels: Record<TenantDoc['plan'], string> = {
    trial: isAr ? 'تجربة مجانية (7 أيام)' : '7-Day Trial',
    starter: isAr ? 'الأساسية (Starter)' : 'Starter',
    pro: isAr ? 'الاحترافية (PRO)' : 'PRO',
    enterprise: isAr ? 'الشركات (Enterprise)' : 'Enterprise',
  };

  const statusBadge = () => {
    if (tenantDoc.status === 'suspended') {
      return {
        cls: 'bg-rose-100 text-rose-800 border-rose-200',
        label: isAr ? 'موقوف من الإدارة' : 'Suspended',
      };
    }
    if (!isActive) {
      return {
        cls: 'bg-amber-100 text-amber-800 border-amber-200',
        label: isAr ? 'منتهي الصلاحية (قراءة فقط)' : 'Expired (Read-Only)',
      };
    }
    if (tenantDoc.status === 'trial') {
      return {
        cls: 'bg-sky-100 text-sky-800 border-sky-200',
        label: isAr ? `تجربة نشطة • متبقي ${daysLeft} يوم` : `Active Trial • ${daysLeft}d left`,
      };
    }
    return {
      cls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      label: isAr ? `اشتراك نشط • متبقي ${daysLeft} يوم` : `Active • ${daysLeft}d left`,
    };
  };

  const badge = statusBadge();

  const handleSubmitRenewal = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqFeedback(null);
    setSubmittingReq(true);
    try {
      await createRenewalRequest(tenantDoc, {
        requestedPlan,
        paymentMethod,
        note: note.trim(),
      });
      setReqFeedback({
        type: 'success',
        text: isAr
          ? 'تم إرسال طلب التجديد/الترقية بنجاح إلى إدارة المنصة. سيتم تفعيل باقتك فور المراجعة.'
          : 'Your renewal/upgrade request has been sent to platform administration.',
      });
      setNote('');
      onRefreshRequests();
    } catch {
      setReqFeedback({
        type: 'error',
        text: isAr
          ? 'تعذر إرسال الطلب حالياً. تأكد من اتصالك بالإنترنت وأعد المحاولة.'
          : 'Could not submit request. Please try again.',
      });
    } finally {
      setSubmittingReq(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-3">
      {/* Main Subscription + Cloud Save Strip */}
      <div
        className={`rounded-2xl border p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-xs ${
          !canEdit
            ? 'bg-amber-50 border-amber-300'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {isMasterViewing && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-700 text-white text-[11px] font-black shadow-xs whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'تحكم الماستر • كافة الصلاحيات مفعّلة' : 'Master Control • Full Access'}</span>
            </span>
          )}

          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <Crown className="w-4 h-4 text-amber-500 shrink-0" />
            <span>{planLabels[tenantDoc.plan]}</span>
          </div>

          <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${badge.cls}`}>
            {badge.label}
          </span>

          <span className="text-[11px] text-slate-500 flex items-center gap-1 font-bold">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {isAr ? 'تاريخ الانتهاء:' : 'Expires:'} {formatTimestampDate(tenantDoc.expiresAt, lang)}
            </span>
          </span>

          <span className="text-[11px] font-mono text-pink-600 font-bold bg-pink-50 px-2 py-0.5 rounded-lg border border-pink-100">
            @{tenantDoc.slug}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
          {onCheckSubscriptionStatus && (
            <button
              type="button"
              disabled={isRefreshingStatus}
              onClick={onCheckSubscriptionStatus}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isRefreshingStatus ? 'animate-spin' : ''}`} />
              <span>
                {isRefreshingStatus
                  ? pickLang(lang, 'جاري التحديث...', 'Checking...', 'Kontrol ediliyor...')
                  : pickLang(lang, 'تحديث الحالة', 'Check Status', 'Durumu Güncelle')}
              </span>
            </button>
          )}

          {!isMasterViewing && (
            <button
              type="button"
              onClick={() => {
                setReqFeedback(null);
                setShowRenewalModal(true);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 cursor-pointer ${
                !isActive
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md'
                  : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>
                {!isActive
                  ? isAr
                    ? 'طلب تجديد وإعادة التفعيل'
                    : 'Request Renewal'
                  : isAr
                    ? 'ترقية الباقة عبر المنصة'
                    : 'Upgrade Plan'}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={!canEdit || isSaving}
            onClick={onSaveToCloud}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition flex items-center gap-1.5 ${
              canEdit
                ? 'bg-slate-900 hover:bg-slate-800 text-white cursor-pointer shadow-sm disabled:opacity-60'
                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
            }`}
          >
            {canEdit ? <Save className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>
              {isSaving
                ? isAr
                  ? 'جاري الحفظ في Firestore...'
                  : 'Saving to Firestore...'
                : canEdit
                  ? isAr
                    ? 'حفظ التغييرات سحابياً'
                    : 'Save Changes to Cloud'
                  : isAr
                    ? 'وضع القراءة فقط'
                    : 'Read-Only Mode'}
            </span>
          </button>
        </div>
      </div>

      {/* Read-Only Expiry Notice */}
      {!canEdit && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-xs text-rose-800 font-bold">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {isAr
              ? 'انتهت فترة اشتراكك أو تم إيقاف الحساب مؤقتاً: صفحتك العامة متوقفة حالياً عن الزوار، ولوحة التحكم في وضع القراءة فقط (محمي بقواعد Firestore). يمكنك استعراض بياناتك وتقديم طلب تجديد عبر المنصة لإعادة التفعيل فوراً.'
              : 'Your subscription has expired or been paused: your public bio page is paused and your dashboard is read-only (enforced by Firestore rules). Submit an in-platform renewal request to reactivate.'}
          </p>
        </div>
      )}

      {/* Save Toast */}
      {saveFeedback && (
        <div
          className={`rounded-2xl border p-3 text-xs font-bold flex items-center gap-2 ${
            saveFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {saveFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{saveFeedback.text}</span>
        </div>
      )}

      {/* Renewal / Upgrade Modal (In-Platform Only — Zero WhatsApp) */}
      {showRenewalModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">
                  {isAr ? 'ترقية وتجديد الاشتراك عبر متجر علاء ريكلام' : 'Subscription Renewal via Alaa Reklam Store'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {isAr
                    ? 'تتم إدارة الدفع والفوترة حصرياً عبر متجرنا الرئيسي علاء ريكلام (Alaa Reklam) مع تفعيل مباشر من إدارة المنصة.'
                    : 'Billing and payments are managed centrally through Alaa Reklam main store with direct Master Admin activation.'}
                </p>
              </div>
              <button
                type="button"
                aria-label={isAr ? 'إغلاق' : 'Close'}
                onClick={() => setShowRenewalModal(false)}
                className="p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reqFeedback && (
              <div
                className={`p-3 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                  reqFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {reqFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{reqFeedback.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmitRenewal} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  {isAr ? 'اختر الباقة المطلوبة' : 'Select Plan'}
                </label>
                <select
                  value={requestedPlan}
                  onChange={(e) => setRequestedPlan(e.target.value as 'starter' | 'pro' | 'enterprise')}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-pink-500"
                >
                  <option value="starter">Starter</option>
                  <option value="pro">PRO</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  {isAr ? 'قناة التفعيل والدفع' : 'Billing Channel'}
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethodId)}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-pink-500"
                >
                  <option value="alaa_reklam_store">
                    {isAr ? 'متجر علاء ريكلام الرئيسي (Alaa Reklam)' : 'Alaa Reklam Main Store'}
                  </option>
                  <option value="master_direct">
                    {isAr ? 'تفعيل مباشر من إدارة المنصة' : 'Direct Master Admin Activation'}
                  </option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  {isAr ? 'رقم الطلب في متجر علاء ريكلام أو ملاحظاتك' : 'Alaa Reklam Order ID or Notes'}
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={isAr ? 'أدخل رقم طلب الاشتراك من متجر علاء ريكلام الرئيسي أو المدة المطلوبة...' : 'Enter your Alaa Reklam store order reference or desired billing cycle...'}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReq}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 text-white text-xs font-extrabold hover:opacity-95 disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submittingReq
                    ? isAr
                      ? 'جاري إرسال الطلب...'
                      : 'Submitting...'
                    : isAr
                      ? 'إرسال الطلب للإدارة'
                      : 'Submit Request to Admin'}
                </span>
              </button>
            </form>

            {/* Previous Requests History */}
            {renewalRequests.length > 0 && (
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <h4 className="text-xs font-extrabold text-slate-700">
                  {isAr ? 'سجل طلباتك السابقة:' : 'Your Previous Requests:'}
                </h4>
                <div className="space-y-2">
                  {renewalRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-900 uppercase">{req.requestedPlan}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            req.requestStatus === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : req.requestStatus === 'rejected'
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {req.requestStatus === 'approved'
                            ? isAr
                              ? 'تم التفعيل'
                              : 'Approved'
                            : req.requestStatus === 'rejected'
                              ? isAr
                                ? 'مرفوض'
                                : 'Rejected'
                              : isAr
                                ? 'قيد المراجعة'
                                : 'Pending'}
                        </span>
                      </div>
                      {req.note && <p className="text-[11px] text-slate-600">{req.note}</p>}
                      {req.adminReply && (
                        <p className="text-[11px] text-purple-700 font-bold">
                          {isAr ? 'رد الإدارة:' : 'Admin Reply:'} {req.adminReply}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
