import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Sparkles,
  Globe,
  User as UserIcon,
  Phone,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Clock,
  Zap,
  Loader2,
} from 'lucide-react';
import {
  checkSlugAvailable,
  createTrialTenant,
  fetchMyTenant,
  PlatformSettingsDoc,
  PublicProfileDoc,
  seedStarterContentForSlug,
  TenantDoc,
} from '../firebase/saasService';
import { sanitizeSlug } from '../utils/urlSecurity';
import { FastOnboardingWizard } from './FastOnboardingWizard';
import { AppLang } from '../utils/i18n';

interface TenantOnboardingProps {
  user: User;
  lang: AppLang;
  initialSlug?: string;
  initialTemplateId?: string;
  platformSettings?: PlatformSettingsDoc;
  onCreated: (tenant: TenantDoc, profile: PublicProfileDoc) => void;
}

export const TenantOnboarding: React.FC<TenantOnboardingProps> = ({
  user,
  lang,
  initialSlug = '',
  initialTemplateId = '',
  platformSettings,
  onCreated,
}) => {
  const isAr = lang === 'ar';
  const [useStepWizard, setUseStepWizard] = useState(true);

  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [slug, setSlug] = useState(() => sanitizeSlug(initialSlug, ''));
  const [tagline, setTagline] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (useStepWizard) {
    return (
      <FastOnboardingWizard
        lang={lang}
        mode="auth"
        user={user}
        initialTemplateId={initialTemplateId}
        platformSettings={platformSettings}
        onCompleteAuth={async () => {
          const t = await fetchMyTenant(user.uid);
          if (t) {
            onCreated(t, {
              tenantId: t.id,
              ownerUid: t.ownerUid,
              slug: t.slug,
              displayName: t.displayName,
              tagline: '',
              bio: '',
              avatarUrl: '',
              coverUrl: '',
              themeId: 'instagram-vibe',
              accentColor: '#e1306c',
              layoutStyle: 'classic_list',
              businessActivity: 'creator',
              isVerified: t.isVerified,
              contactPhone: '',
              contactEmail: t.ownerEmail,
              contactWhatsapp: '',
              contactAddress: '',
              contactCompany: t.displayName,
              contactJobTitle: '',
              contactWebsite: '',
              enableVCard: true,
              enableWebShare: true,
            });
          }
        }}
        onClose={() => setUseStepWizard(false)}
      />
    );
  }

  const handleCheckSlug = async (val: string) => {
    const clean = sanitizeSlug(val, '');
    setSlug(clean);
    if (clean.length < 3) {
      setSlugStatus('idle');
      return;
    }
    setSlugStatus('checking');
    const res = await checkSlugAvailable(clean);
    setSlugStatus(res.available ? 'available' : 'taken');
  };

  const handleInstantDemoCreation = async () => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const suffix = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 5) || 'demo1';
      const demoSlug = sanitizeSlug(`demo_${suffix}`, 'demo_studio');
      const created = await createTrialTenant(user, {
        displayName: displayName.trim() || (isAr ? 'حساب تجريبي متكامل' : 'Demo Pro Studio'),
        slug: demoSlug,
        tagline: isAr ? 'روابط ذكية • ملف شخصي • بطاقة تواصل' : 'Smart Links • Profile • Digital Card',
        contactPhone: '+90 500 000 0000',
      });
      await seedStarterContentForSlug(created.profile.slug);
      onCreated(created.tenant, created.profile);
    } catch {
      setErrorMsg(
        isAr
          ? 'تعذر تجهيز الحساب التجريبي الجاهز الآن. تأكد من اتصالك والمحاولة مجدداً.'
          : 'Could not provision the starter demo workspace. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = displayName.trim();
    const cleanSlug = sanitizeSlug(slug, '');
    if (!cleanName) {
      setErrorMsg(isAr ? 'يرجى إدخال اسمك أو اسم نشاطك التجاري.' : 'Please enter your display or brand name.');
      return;
    }
    if (cleanSlug.length < 3) {
      setErrorMsg(isAr ? 'الرابط المخصص يجب أن يتكون من 3 أحرف إنجليزية على الأقل.' : 'Slug must be at least 3 lowercase characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createTrialTenant(user, {
        displayName: cleanName,
        slug: cleanSlug,
        tagline: tagline.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
      });
      onCreated(created.tenant, created.profile);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg === 'SLUG_TAKEN') {
        setSlugStatus('taken');
        setErrorMsg(isAr ? 'هذا الرابط محجوز لمشترك آخر. يرجى اختيار رابط فريد آخر.' : 'This slug is already taken. Please pick another.');
      } else if (msg === 'INVALID_SLUG') {
        setErrorMsg(isAr ? 'الرابط المخصص غير صالح. استخدم حروفاً إنجليزية وأرقاماً فقط.' : 'Invalid slug format.');
      } else {
        setErrorMsg(
          isAr
            ? 'تعذر إنشاء الحساب التجريبي. تأكد من توثيق بريدك الإلكتروني والمحاولة مجدداً.'
            : 'Could not provision trial workspace. Please ensure your email is verified and try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-pink-100 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? 'تفعيل فوري لتجربة مجانية لمدة 7 أيام' : 'Instant 7-Day Free Trial Activation'}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 rtl:leading-[1.4]">
            {isAr ? 'أنشئ صفحتك المستقلة الآن' : 'Create Your Isolated Tenant Page'}
          </h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isAr
              ? `مسجّل الدخول بالحساب: ${user.email}. اختر اسماً ومعرّفاً فريداً لصفحتك العامة لتبدأ فوراً.`
              : `Signed in as ${user.email}. Choose your brand name and unique public slug to launch immediately.`}
          </p>
        </div>

        {/* 1-Click Starter Demo Card */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="space-y-0.5 text-center sm:text-start">
            <div className="text-xs font-bold text-slate-900 flex items-center justify-center sm:justify-start gap-1.5">
              <Zap className="w-4 h-4 text-pink-600" />
              <span>{isAr ? 'حساب تجريبي جاهز بالروابط والبيانات بضغطة زر' : '1-Click Pre-Seeded Starter Demo'}</span>
            </div>
            <p className="text-[11px] text-slate-600">
              {isAr
                ? 'ينشئ لك مساحة جاهزة بروابط ذكية، صور، وبطاقة اتصال لتبدأ التعديل فوراً دون كتابة أي حقول.'
                : 'Instantly creates a workspace with sample smart links, cover images, and contact card.'}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleInstantDemoCreation()}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
            <span>{isAr ? 'تشغيل الحساب الجاهز الآن' : 'Launch Starter Demo'}</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 block">
              {isAr ? 'الاسم المعروض أو اسم النشاط التجاري' : 'Display or Business Name'}
            </label>
            <div className="relative">
              <input
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={isAr ? 'مثال: استوديو الإبداع الرقمي' : 'e.g. Digital Creative Studio'}
                className="w-full py-2.5 px-3.5 pe-10 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white"
              />
              <UserIcon className="w-4 h-4 text-slate-500 absolute top-3 end-3 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label className="font-bold text-slate-700">
                {isAr ? 'الرابط الفريد لصفحتك العامة (Slug)' : 'Unique Public Slug'}
              </label>
              {slugStatus === 'checking' && (
                <span className="text-[11px] text-slate-600 font-bold">
                  {isAr ? 'جاري الفحص...' : 'Checking...'}
                </span>
              )}
              {slugStatus === 'available' && (
                <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'متاح للحجز' : 'Available'}</span>
                </span>
              )}
              {slugStatus === 'taken' && (
                <span className="text-[11px] text-rose-700 font-bold">
                  {isAr ? 'محجوز — اختر اسماً آخر' : 'Already taken'}
                </span>
              )}
            </div>
            <div dir="ltr" className="flex items-center rounded-xl bg-slate-50 border border-slate-200 overflow-hidden focus-within:border-pink-500 focus-within:bg-white">
              <span className="px-3 py-2.5 text-[11px] font-mono font-bold text-slate-600 bg-slate-100 border-e border-slate-200 select-none shrink-0">
                /public-view/?slug=
              </span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={48}
                value={slug}
                onChange={(e) => void handleCheckSlug(e.target.value)}
                placeholder="yourbrand"
                className="w-full py-2.5 px-3 text-xs font-mono font-bold text-slate-900 focus:outline-none text-start"
              />
              <Globe className="w-4 h-4 text-slate-500 mx-2.5 shrink-0" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                {isAr ? 'وصف مختصر (اختياري)' : 'Short Tagline (Optional)'}
              </label>
              <input
                type="text"
                maxLength={140}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder={isAr ? 'خدمات تصميم وتسويق' : 'Design & Marketing'}
                className="w-full py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">
                {isAr ? 'رقم واتساب لبطاقة الاتصال (اختياري)' : 'WhatsApp for Contact Card (Optional)'}
              </label>
              <div className="relative">
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={40}
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+90 500 000 0000"
                  className="w-full py-2.5 px-3.5 pe-9 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white text-start"
                />
                <Phone className="w-3.5 h-3.5 text-slate-500 absolute top-3 end-3 pointer-events-none" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || slugStatus === 'taken'}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-extrabold shadow-md disabled:opacity-50 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-200" />
            <span>
              {isSubmitting
                ? isAr
                  ? 'جاري إنشاء المساحة السحابية...'
                  : 'Provisioning Workspace...'
                : isAr
                  ? 'بدء التجربة المجانية 7 أيام وفتح اللوحة'
                  : 'Launch 7-Day Free Trial'}
            </span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </form>
      </div>
    </div>
  );
};
