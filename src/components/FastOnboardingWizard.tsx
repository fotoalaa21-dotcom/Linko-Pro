import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  ImagePlus,
  Loader2,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { INDUSTRY_ACTIVITY_TEMPLATES, IndustryActivityTemplate } from '../data/industryTemplates';
import { INITIAL_TENANT_PROFILE, THEMES_LIST } from '../data/mockData';
import { checkSlugAvailable, createTrialTenant, PlatformSettingsDoc } from '../firebase/saasService';
import { BusinessActivity, LinkItem, PlatformKey, TenantProfile } from '../types';
import { uploadOrCompressProfileImage } from '../utils/cloudinaryUpload';
import { AppLang, pickLang } from '../utils/i18n';
import {
  detectPlatformFromUrl,
  getPublicProfileUrl,
  triggerWebShare,
} from '../utils/mobileIntegrations';
import { sanitizeHref, sanitizeSlug } from '../utils/urlSecurity';
import { BrandIcon } from './BrandIcons';
import { MobilePreviewMockup } from './MobilePreviewMockup';

export interface FastOnboardingWizardProps {
  lang: AppLang;
  mode: 'demo' | 'auth' | 'reconfigure';
  user?: User | null;
  initialProfile?: TenantProfile;
  initialTemplateId?: string;
  platformTemplates?: IndustryActivityTemplate[];
  platformSettings?: PlatformSettingsDoc;
  onCompleteDemo?: (profile: TenantProfile, openTab?: 'overview' | 'nfc_studio') => void;
  onCompleteAuth?: (openTab?: 'overview' | 'nfc_studio') => Promise<void> | void;
  onRequestGoogleSignIn?: () => Promise<void> | void;
  onClose?: () => void;
}

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6;

interface SocialChipConfig {
  key: PlatformKey;
  labelAr: string;
  labelEn: string;
  placeholder: string;
  color: string;
  iconName: string;
  buildUrl: (raw: string) => string;
}

const SOCIAL_OPTIONS: SocialChipConfig[] = [
  {
    key: 'instagram',
    labelAr: 'إنستغرام',
    labelEn: 'Instagram',
    placeholder: '@username or instagram.com/...',
    color: '#E1306C',
    iconName: 'Instagram',
    buildUrl: (raw) => {
      const v = raw.trim();
      if (/^https?:\/\//i.test(v)) return v;
      return `https://instagram.com/${v.replace(/^@/, '')}`;
    },
  },
  {
    key: 'whatsapp',
    labelAr: 'واتساب',
    labelEn: 'WhatsApp',
    placeholder: '+9665XXXXXXXX',
    color: '#25D366',
    iconName: 'MessageCircle',
    buildUrl: (raw) => {
      const v = raw.trim();
      if (/^https?:\/\//i.test(v)) return v;
      const digits = v.replace(/[^0-9]/g, '');
      return `https://wa.me/${digits}`;
    },
  },
  {
    key: 'tiktok',
    labelAr: 'تيك توك',
    labelEn: 'TikTok',
    placeholder: '@username',
    color: '#111827',
    iconName: 'Video',
    buildUrl: (raw) => {
      const v = raw.trim();
      if (/^https?:\/\//i.test(v)) return v;
      return `https://tiktok.com/@${v.replace(/^@/, '')}`;
    },
  },
  {
    key: 'twitter',
    labelAr: 'منصة X',
    labelEn: 'X / Twitter',
    placeholder: '@handle',
    color: '#0F1419',
    iconName: 'Twitter',
    buildUrl: (raw) => {
      const v = raw.trim();
      if (/^https?:\/\//i.test(v)) return v;
      return `https://x.com/${v.replace(/^@/, '')}`;
    },
  },
  {
    key: 'youtube',
    labelAr: 'يوتيوب',
    labelEn: 'YouTube',
    placeholder: 'youtube.com/@channel',
    color: '#FF0000',
    iconName: 'Youtube',
    buildUrl: (raw) => (/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://youtube.com/@${raw.trim().replace(/^@/, '')}`),
  },
  {
    key: 'snapchat',
    labelAr: 'سناب شات',
    labelEn: 'Snapchat',
    placeholder: '@username',
    color: '#EAB308',
    iconName: 'Ghost',
    buildUrl: (raw) => (/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://snapchat.com/add/${raw.trim().replace(/^@/, '')}`),
  },
  {
    key: 'linkedin',
    labelAr: 'لينكدإن',
    labelEn: 'LinkedIn',
    placeholder: 'linkedin.com/in/...',
    color: '#0A66C2',
    iconName: 'Linkedin',
    buildUrl: (raw) => (/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://linkedin.com/in/${raw.trim()}`),
  },
  {
    key: 'telegram',
    labelAr: 'تيليغرام',
    labelEn: 'Telegram',
    placeholder: '@channel',
    color: '#229ED9',
    iconName: 'Send',
    buildUrl: (raw) => (/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://t.me/${raw.trim().replace(/^@/, '')}`),
  },
  {
    key: 'email',
    labelAr: 'البريد',
    labelEn: 'Email',
    placeholder: 'name@company.com',
    color: '#6366F1',
    iconName: 'Mail',
    buildUrl: (raw) => (raw.trim().startsWith('mailto:') ? raw.trim() : `mailto:${raw.trim()}`),
  },
  {
    key: 'store',
    labelAr: 'متجر',
    labelEn: 'Store',
    placeholder: 'https://yourstore.com',
    color: '#D97706',
    iconName: 'ShoppingBag',
    buildUrl: (raw) => (/^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`),
  },
];

const CURATED_SHOWCASE_ORDER = [
  'creator',
  'photography',
  'ecommerce',
  'wedding',
  'beauty_creator',
  'gamer',
  'agency',
  'real_estate',
  'medical',
  'restaurant',
  'musician',
  'developer_portfolio',
];

export const FastOnboardingWizard: React.FC<FastOnboardingWizardProps> = ({
  lang,
  mode,
  user,
  initialProfile,
  initialTemplateId,
  platformTemplates,
  platformSettings,
  onCompleteDemo,
  onCompleteAuth,
  onRequestGoogleSignIn,
  onClose,
}) => {
  const isAr = lang === 'ar';
  const requestedTemplate = (initialTemplateId || initialProfile?.templateId || '').trim().toLowerCase();
  const templatesPool = useMemo(() => {
    const src = platformTemplates && platformTemplates.length > 0 ? platformTemplates : INDUSTRY_ACTIVITY_TEMPLATES;
    const sorted = [...src].sort((a, b) => {
      if (requestedTemplate) {
        const aReq = String(a.id).toLowerCase() === requestedTemplate;
        const bReq = String(b.id).toLowerCase() === requestedTemplate;
        if (aReq && !bReq) return -1;
        if (bReq && !aReq) return 1;
      }
      const idxA = CURATED_SHOWCASE_ORDER.indexOf(String(a.id));
      const idxB = CURATED_SHOWCASE_ORDER.indexOf(String(b.id));
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return 0;
    });
    return sorted.slice(0, 12);
  }, [platformTemplates, requestedTemplate]);

  const [step, setStep] = useState<WizardStep>(mode === 'reconfigure' ? 2 : 1);
  const [slug, setSlug] = useState<string>(
    initialProfile?.slug || (mode === 'demo' ? `brand${Math.floor(100 + Math.random() * 899)}` : '')
  );
  const [slugStatus, setSlugStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(() => {
    const matched = templatesPool.find((t) => String(t.id).toLowerCase() === requestedTemplate);
    return matched ? String(matched.id) : initialProfile?.templateId || String(templatesPool[0]?.id || 'creator');
  });
  const [displayName, setDisplayName] = useState<string>(initialProfile?.displayName || '');
  const [tagline, setTagline] = useState<string>(initialProfile?.tagline || '');
  const [avatarUrl, setAvatarUrl] = useState<string>(initialProfile?.avatarUrl || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [selectedSocials, setSelectedSocials] = useState<PlatformKey[]>(['instagram', 'whatsapp', 'tiktok']);
  const [socialInputs, setSocialInputs] = useState<Record<string, string>>({});
  const [showAllSocials, setShowAllSocials] = useState(false);

  const [customLinks, setCustomLinks] = useState<Array<{ id: string; title: string; url: string }>>([]);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedLiveUrl, setCopiedLiveUrl] = useState(false);
  const [createdProfile, setCreatedProfile] = useState<TenantProfile | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const selectedTemplate = useMemo(
    () => templatesPool.find((t) => t.id === selectedTemplateId) || templatesPool[0],
    [templatesPool, selectedTemplateId]
  );

  // Live debounced slug check when authenticated / claiming slug
  useEffect(() => {
    const clean = sanitizeSlug(slug, '');
    if (clean.length < 3) {
      setSlugStatus('idle');
      return;
    }
    if (mode === 'reconfigure' && clean === initialProfile?.slug) {
      setSlugStatus('available');
      return;
    }
    let active = true;
    setSlugStatus('checking');
    const timer = window.setTimeout(async () => {
      try {
        const res = await checkSlugAvailable(clean);
        if (active) setSlugStatus(res.available ? 'available' : 'taken');
      } catch {
        if (active) setSlugStatus('available');
      }
    }, 360);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [slug, mode, initialProfile?.slug]);

  const scrollCarousel = (dir: 'prev' | 'next') => {
    if (!carouselRef.current) return;
    const delta = dir === 'next' ? 280 : -280;
    carouselRef.current.scrollBy({ left: isAr ? -delta : delta, behavior: 'smooth' });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setErrorMsg('');
    const res = await uploadOrCompressProfileImage(file, {
      target: 'avatar',
      slug: sanitizeSlug(slug || initialProfile?.slug || 'wizard', 'wizard'),
      scope: 'tenants',
      cloudinary: {
        cloudName: platformSettings?.cloudinaryCloudName,
        uploadPreset: platformSettings?.cloudinaryUploadPreset,
        baseFolder: platformSettings?.cloudinaryBaseFolder,
      },
    });
    setUploadingAvatar(false);
    if (res.ok && res.url) {
      setAvatarUrl(res.url);
    } else {
      setErrorMsg(
        pickLang(
          lang,
          res.errorAr || 'تعذر تجهيز الصورة.',
          res.errorEn || 'Could not process image.',
          res.errorTr || 'Görsel işlenemedi.'
        )
      );
    }
  };

  const toggleSocial = (key: PlatformKey) => {
    setSelectedSocials((prev) => {
      if (prev.includes(key)) {
        return prev.filter((item) => item !== key);
      }
      if (prev.length >= 8) return prev;
      return [...prev, key];
    });
  };

  const handleAddQuickLink = () => {
    const rawUrl = newLinkUrl.trim();
    if (!rawUrl) return;
    const detected = detectPlatformFromUrl(rawUrl);
    if (detected.cleanUrl === '#') {
      setErrorMsg(isAr ? 'يرجى إدخال رابط صحيح يبدأ بـ https://' : 'Please enter a valid URL.');
      return;
    }
    setErrorMsg('');
    setCustomLinks((prev) => [
      ...prev,
      {
        id: `wiz_${Date.now()}_${prev.length}`,
        title: newLinkTitle.trim() || (isAr ? detected.titleAr : detected.titleEn),
        url: detected.cleanUrl,
      },
    ]);
    setNewLinkTitle('');
    setNewLinkUrl('');
  };

  const buildCombinedLinks = (): LinkItem[] => {
    const socialBuilt: LinkItem[] = selectedSocials
      .map((key, idx) => {
        const val = (socialInputs[key] || '').trim();
        if (!val) return null;
        const cfg = SOCIAL_OPTIONS.find((s) => s.key === key);
        if (!cfg) return null;
        const builtUrl = sanitizeHref(cfg.buildUrl(val), true);
        if (!builtUrl || builtUrl === '#') return null;
        return {
          id: `soc_${key}_${idx}`,
          platformKey: key,
          title: isAr ? cfg.labelAr : cfg.labelEn,
          url: builtUrl,
          iconName: cfg.iconName,
          color: cfg.color,
          isActive: true,
          isPinned: idx === 0,
          clicks: 0,
        } as LinkItem;
      })
      .filter((x): x is LinkItem => Boolean(x));

    const extraBuilt: LinkItem[] = customLinks.map((c, idx) => {
      const detected = detectPlatformFromUrl(c.url);
      return {
        id: c.id,
        platformKey: detected.platformKey,
        title: c.title,
        url: detected.cleanUrl,
        iconName: detected.iconName,
        color: detected.color,
        isActive: true,
        isPinned: socialBuilt.length === 0 && idx === 0,
        clicks: 0,
      };
    });

    const combined = [...socialBuilt, ...extraBuilt];
    if (combined.length > 0) return combined;
    return (selectedTemplate?.sampleLinks || []).slice(0, 4).map((l, i) => ({
      ...l,
      id: `tpl_${i}_${Date.now()}`,
      clicks: 0,
    }));
  };

  const buildDraftProfile = (): TenantProfile => {
    const tpl = selectedTemplate;
    const cleanSlug = sanitizeSlug(slug, '') || `brand${Math.floor(100 + Math.random() * 899)}`;
    const cleanName = displayName.trim() || tpl?.sampleName || 'حسابي الذكي';
    const links = buildCombinedLinks();
    const waRaw = (socialInputs['whatsapp'] || '').replace(/[^0-9]/g, '');

    return {
      ...(initialProfile || INITIAL_TENANT_PROFILE),
      id: initialProfile?.id || `wiz-${cleanSlug}`,
      ownerEmail: user?.email || initialProfile?.ownerEmail || 'demo@alaareklam.com',
      slug: cleanSlug,
      displayName: cleanName,
      tagline: tagline.trim() || tpl?.sampleTagline || (isAr ? 'صفحة روابط وبطاقة NFC ذكية' : 'Smart Bio & NFC Card'),
      bio: tpl?.sampleBio || INITIAL_TENANT_PROFILE.bio,
      avatarUrl: avatarUrl || tpl?.sampleAvatar || INITIAL_TENANT_PROFILE.avatarUrl,
      coverUrl: tpl?.sampleCover || INITIAL_TENANT_PROFILE.coverUrl,
      templateId: String(tpl?.id || 'creator'),
      businessActivity: (tpl?.id as BusinessActivity) || 'creator',
      themeId: tpl?.themeId || 'minimal-white',
      layoutStyle: tpl?.layoutStyle || 'classic_list',
      fontFamily: tpl?.meta?.fontVariant || 'cairo',
      nfcMode: 'bio_page',
      nfcCardStyle: 'obsidian_gold',
      hideBranding: false,
      customTheme: {
        accentColor: tpl?.accentColor || '#e1306c',
        ...(tpl?.meta?.bgCustom ? { background: tpl.meta.bgCustom } : {}),
        ...(tpl?.meta?.textCustom ? { textColor: tpl.meta.textCustom } : {}),
        ...(tpl?.meta?.cardCustom ? { cardBg: tpl.meta.cardCustom } : {}),
      },
      contactInfo: {
        ...(initialProfile?.contactInfo || INITIAL_TENANT_PROFILE.contactInfo),
        company: cleanName,
        whatsapp: waRaw ? `+${waRaw}` : initialProfile?.contactInfo?.whatsapp || '',
        phone: waRaw ? `+${waRaw}` : initialProfile?.contactInfo?.phone || '',
      },
      links,
      totalViews: initialProfile?.totalViews || 0,
      totalClicks: initialProfile?.totalClicks || 0,
    };
  };

  const handlePublish = async () => {
    setErrorMsg('');
    const draft = buildDraftProfile();
    setCreatedProfile(draft);

    if (mode === 'demo' || mode === 'reconfigure' || !user) {
      setStep(6);
      return;
    }

    setPublishing(true);
    try {
      await createTrialTenant(user, {
        displayName: draft.displayName,
        slug: draft.slug,
        contactPhone: draft.contactInfo.whatsapp || draft.contactInfo.phone,
        tagline: draft.tagline,
        themeId: draft.themeId,
        accentColor: draft.customTheme?.accentColor,
        layoutStyle: draft.layoutStyle,
        businessActivity: draft.businessActivity,
        avatarUrl: draft.avatarUrl,
        coverUrl: draft.coverUrl,
        fontFamily: draft.fontFamily,
        nfcMode: draft.nfcMode,
        nfcCardStyle: draft.nfcCardStyle,
        starterLinks: draft.links.map((l) => ({
          title: l.title,
          url: l.url,
          platformKey: l.platformKey,
          iconName: l.iconName,
          color: l.color,
        })),
      });
      setStep(6);
    } catch (err) {
      const msg = (err as Error)?.message || '';
      if (msg === 'SLUG_TAKEN') {
        setErrorMsg(isAr ? 'عذراً، هذا المعرف مستخدم بالفعل. اختر اسماً آخر.' : 'This username is already taken.');
        setStep(1);
      } else {
        setErrorMsg(isAr ? 'حدث خطأ أثناء نشر الصفحة السحابية، حاول مجدداً.' : 'Could not publish your page. Please try again.');
      }
    } finally {
      setPublishing(false);
    }
  };

  const finishWizard = async (openTab: 'overview' | 'nfc_studio' = 'overview') => {
    const profileToUse = createdProfile || buildDraftProfile();
    if (mode === 'auth' && user && onCompleteAuth) {
      await onCompleteAuth(openTab);
      return;
    }
    onCompleteDemo?.(profileToUse, openTab);
  };

  const handleCopyLiveUrl = () => {
    const p = createdProfile || buildDraftProfile();
    const url = getPublicProfileUrl(p.slug);
    navigator.clipboard.writeText(url);
    setCopiedLiveUrl(true);
    setTimeout(() => setCopiedLiveUrl(false), 2000);
  };

  const handleShareLive = async () => {
    const p = createdProfile || buildDraftProfile();
    await triggerWebShare(p.displayName, p.tagline, getPublicProfileUrl(p.slug));
  };

  const progressRatio = (step / 6) * 100;
  const visibleSocials = showAllSocials ? SOCIAL_OPTIONS : SOCIAL_OPTIONS.slice(0, 8);
  const draftForPreview = useMemo(() => createdProfile || buildDraftProfile(), [createdProfile, slug, selectedTemplateId, displayName, tagline, avatarUrl, selectedSocials, socialInputs, customLinks]);

  const ArrowNextIcon = isAr ? ArrowLeft : ArrowRight;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] bg-[#141414] text-white flex flex-col overflow-hidden"
    >
      {/* Subtle Ambient Background Texture */}
      <div
        className="pointer-events-none fixed inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(236,72,153,0.16), transparent 45%), radial-gradient(circle at 80% 80%, rgba(99,102,241,0.16), transparent 45%)',
        }}
      />

      {/* Minimal Top Bar */}
      <header className="relative z-10 px-4 sm:px-8 py-4 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          {step > 1 && step < 6 ? (
            <button
              onClick={() => setStep((s) => Math.max(1, s - 1) as WizardStep)}
              className="px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer min-h-[40px]"
            >
              {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              <span>{isAr ? 'رجوع' : 'BACK'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-xs font-black tracking-wide text-white/80">
              <span className="w-7 h-7 rounded-xl bg-gradient-to-tr from-pink-500 to-amber-500 flex items-center justify-center text-white">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span>Alaa Reklam · Linko Pro</span>
            </div>
          )}
        </div>

        <span className="text-[11px] font-extrabold tracking-widest uppercase text-white/60">
          {step === 1 && (isAr ? 'إنشاء صفحتك الذكية' : 'CREATE A FREE BIO SITE')}
          {step === 2 && (isAr ? 'اختر أسلوب القالب' : 'CHOOSE YOUR STYLE')}
          {step === 3 && (isAr ? 'الملف الشخصي' : 'PROFILE')}
          {step === 4 && (isAr ? 'إضافة الشبكات' : 'ADD SOCIALS')}
          {step === 5 && (isAr ? 'إضافة الروابط' : 'ADD LINKS')}
          {step === 6 && (isAr ? 'جاهز للبث واللمس NFC' : 'LIVE & NFC READY')}
        </span>

        {onClose ? (
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <div className="w-10" />
        )}
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 overflow-y-auto px-4 py-6 flex flex-col items-center justify-center">
        {errorMsg && (
          <div className="mb-4 max-w-md w-full px-4 py-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-bold text-center">
            {errorMsg}
          </div>
        )}

        {/* ================= STEP 1: CLAIM USERNAME ================= */}
        {step === 1 && (
          <div className="w-full max-w-lg text-center space-y-6 my-auto">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              {isAr ? 'احجز رابطك المجاني الآن' : 'Claim your free username'}
            </h1>
            <p className="text-xs sm:text-sm text-white/60">
              {isAr
                ? 'اختر اسم المستخدم القصير ليظهر في رابط صفحتك وبطاقة NFC الذكية'
                : 'Choose a short username for your Bio Site URL & NFC Smart Card'}
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = sanitizeSlug(slug, '');
                if (clean.length < 3) {
                  setErrorMsg(isAr ? 'اكتب 3 أحرف إنجليزية على الأقل.' : 'Enter at least 3 characters.');
                  return;
                }
                if (slugStatus === 'taken') {
                  setErrorMsg(isAr ? 'هذا الرابط محجوز، جرّب اسماً آخر.' : 'This username is taken.');
                  return;
                }
                setErrorMsg('');
                setSlug(clean);
                setStep(2);
              }}
              className="relative flex items-center bg-white/5 border border-white/25 focus-within:border-white rounded-full px-5 py-2.5 transition"
            >
              <span className="text-base sm:text-lg font-bold text-white shrink-0 select-none" dir="ltr">
                linko.alaareklam.com/@
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlug(sanitizeSlug(e.target.value, ''));
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="username"
                autoFocus
                dir="ltr"
                className="flex-1 bg-transparent text-base sm:text-lg font-bold text-white placeholder:text-white/35 focus:outline-none px-1 min-w-0"
              />
              <button
                type="submit"
                disabled={sanitizeSlug(slug, '').length < 3 || slugStatus === 'taken'}
                className="w-11 h-11 rounded-full bg-white text-black hover:scale-105 disabled:opacity-35 disabled:hover:scale-100 flex items-center justify-center transition cursor-pointer shrink-0"
                aria-label={isAr ? 'التالي' : 'Next'}
              >
                <ArrowNextIcon className="w-5 h-5" />
              </button>
            </form>

            <div className="min-h-[24px] flex items-center justify-center gap-2 text-xs font-bold">
              {slugStatus === 'checking' && (
                <span className="text-white/60 flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {isAr ? 'جاري فحص التوفر...' : 'Checking availability...'}
                </span>
              )}
              {slugStatus === 'available' && (
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {isAr ? `الرابط @${slug} متاح مجاناً!` : `@${slug} is available!`}
                </span>
              )}
              {slugStatus === 'taken' && (
                <span className="text-rose-400">
                  {isAr ? `المعرف @${slug} محجوز بالفعل` : `@${slug} is already claimed`}
                </span>
              )}
            </div>
          </div>
        )}

        {/* ================= STEP 2: INTERACTIVE CAROUSEL TEMPLATES ================= */}
        {step === 2 && (
          <div className="w-full max-w-6xl space-y-6 my-auto">
            <div className="text-center space-y-2">
              <h2 className="text-xl sm:text-2xl font-black">
                {isAr
                  ? `@${slug || 'you'}، اختر قالب التصميم الأقرب لنشاطك`
                  : `@${slug || 'you'}, pick a bio template that matches your style`}
              </h2>
              <p className="text-xs text-white/55">
                {isAr
                  ? 'يمكنك التبديل بين جميع القوالب في أي وقت دون فقدان روابطك'
                  : 'Switch templates anytime later without losing any links'}
              </p>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => scrollCarousel('prev')}
                className="hidden md:flex absolute start-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/75 border border-white/20 items-center justify-center hover:bg-white hover:text-black transition cursor-pointer"
                aria-label="Scroll previous"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel('next')}
                className="hidden md:flex absolute end-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/75 border border-white/20 items-center justify-center hover:bg-white hover:text-black transition cursor-pointer"
                aria-label="Scroll next"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div
                ref={carouselRef}
                className="flex items-stretch gap-4 overflow-x-auto pb-4 px-2 sm:px-10 snap-x snap-mandatory scrollbar-hide"
              >
                {templatesPool.map((tpl) => {
                  const active = tpl.id === selectedTemplateId;
                  const th = THEMES_LIST.find((t) => t.id === tpl.themeId) || THEMES_LIST[0];
                  const cardBg = tpl.meta?.bgCustom || th.background;
                  const cardText = tpl.meta?.textCustom || th.textColor;
                  const itemBg = tpl.meta?.cardCustom || th.cardBg;

                  return (
                    <button
                      type="button"
                      key={tpl.id}
                      onClick={() => setSelectedTemplateId(String(tpl.id))}
                      className={`snap-center shrink-0 w-[215px] h-[365px] rounded-[26px] overflow-hidden border-2 transition-all duration-300 flex flex-col text-center relative cursor-pointer ${
                        active
                          ? 'border-white scale-[1.03] shadow-[0_0_32px_rgba(255,255,255,0.22)]'
                          : 'border-white/15 opacity-75 hover:opacity-100'
                      }`}
                      style={{ background: cardBg, color: cardText }}
                    >
                      <div className="h-24 w-full relative shrink-0 bg-black/30 overflow-hidden">
                        {tpl.sampleCover && (
                          <img
                            src={tpl.sampleCover}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/40" />
                      </div>
                      <div className="-mt-8 px-3 relative z-10 flex-1 flex flex-col items-center">
                        {tpl.sampleAvatar && (
                          <img
                            src={tpl.sampleAvatar}
                            alt={tpl.sampleName}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 rounded-full object-cover border-2 border-white shadow-md bg-slate-800"
                          />
                        )}
                        <span className="mt-2 font-black text-xs line-clamp-1">{tpl.sampleName}</span>
                        <span className="text-[10px] opacity-70 line-clamp-1 mt-0.5">
                          {isAr ? tpl.badgeAr : tpl.badgeEn}
                        </span>

                        <div className="w-full mt-3 space-y-1.5">
                          {(tpl.sampleLinks || []).slice(0, 3).map((lnk) => (
                            <div
                              key={lnk.id}
                              className="w-full py-1.5 px-2.5 rounded-lg text-[10px] font-bold truncate"
                              style={{ background: itemBg, border: th.cardBorder, color: cardText }}
                            >
                              {lnk.title}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-2.5 bg-black/60 backdrop-blur-sm text-white text-[10px] font-black">
                        {isAr ? tpl.titleAr.split('(')[0] : tpl.titleEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-8 py-3.5 rounded-xl bg-white text-black hover:bg-white/90 text-xs sm:text-sm font-black tracking-wide transition shadow-lg cursor-pointer min-h-[46px]"
              >
                {isAr ? 'جرّب هذا القالب الآن' : 'TRY THIS TEMPLATE'}
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: PROFILE PHOTO & DISPLAY NAME ================= */}
        {step === 3 && (
          <div className="w-full max-w-md text-center space-y-6 my-auto">
            <h2 className="text-xl sm:text-2xl font-black leading-snug">
              {isAr
                ? 'أضف صورتك واسم العرض لتخصيص صفحتك'
                : 'Add your name and image to make your site more you'}
            </h2>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mx-auto w-28 h-28 rounded-full bg-white/15 hover:bg-white/25 border-2 border-dashed border-white/30 flex flex-col items-center justify-center overflow-hidden transition cursor-pointer relative group"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt="Profile"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : uploadingAvatar ? (
                  <Loader2 className="w-7 h-7 animate-spin text-white/80" />
                ) : (
                  <>
                    <ImagePlus className="w-6 h-6 text-white/80" />
                    <span className="text-[10px] font-bold text-white/60 mt-1">
                      {isAr ? 'رفع صورة' : 'Upload Photo'}
                    </span>
                  </>
                )}
              </button>

              <div className="space-y-3">
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={isAr ? 'أضف اسمك أو اسم متجرك هنا' : 'Add your name here'}
                  className="w-full py-3.5 px-4 rounded-xl bg-white/15 border border-white/15 focus:border-white text-center text-sm font-bold text-white placeholder:text-white/50 focus:outline-none"
                />
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder={isAr ? 'وصف مختصر أو المسمى الوظيفي (اختياري)' : 'Short bio or tagline (optional)'}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/10 border border-white/10 focus:border-white/50 text-center text-xs font-medium text-white placeholder:text-white/40 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 4: TAP SOCIAL HANDLES ================= */}
        {step === 4 && (
          <div className="w-full max-w-md space-y-6 my-auto">
            <div className="text-center space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-black">
                {isAr
                  ? 'أضف حسابات التواصل الاجتماعي بلمسة واحدة'
                  : 'Great! Add social handles so people can follow your accounts'}
              </h2>
            </div>

            {/* Active handle inputs */}
            <div className="space-y-2.5">
              {selectedSocials.map((key) => {
                const cfg = SOCIAL_OPTIONS.find((s) => s.key === key);
                if (!cfg) return null;
                return (
                  <div
                    key={key}
                    className="flex items-center gap-2.5 bg-white/10 border border-white/10 focus-within:border-white/40 rounded-xl px-3.5 py-2.5"
                  >
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cfg.color }}
                    >
                      <BrandIcon platform={cfg.key} className="w-4 h-4 text-white" />
                    </span>
                    <input
                      type="text"
                      value={socialInputs[key] || ''}
                      onChange={(e) => setSocialInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                      placeholder={cfg.placeholder}
                      dir="ltr"
                      className="flex-1 bg-transparent text-xs font-semibold text-white placeholder:text-white/35 focus:outline-none min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() => toggleSocial(key)}
                      className="text-white/40 hover:text-rose-400 p-1 transition cursor-pointer"
                      aria-label={isAr ? 'إزالة' : 'Remove'}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Circular Icon Picker Grid */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/60">
                <span>
                  {isAr
                    ? `اختر المنصات (${selectedSocials.length} / 8)`
                    : `ADD SOCIAL LINKS ${selectedSocials.length} / 8`}
                </span>
                <button
                  type="button"
                  onClick={() => setShowAllSocials((v) => !v)}
                  className="text-white hover:underline cursor-pointer"
                >
                  {showAllSocials ? (isAr ? 'عرض أقل' : 'SHOW LESS') : (isAr ? 'عرض الكل' : 'SHOW ALL')}
                </button>
              </div>

              <div className="grid grid-cols-5 gap-3">
                {visibleSocials.map((cfg) => {
                  const isPicked = selectedSocials.includes(cfg.key);
                  return (
                    <button
                      type="button"
                      key={cfg.key}
                      onClick={() => toggleSocial(cfg.key)}
                      className={`relative h-12 rounded-full flex items-center justify-center transition cursor-pointer border ${
                        isPicked
                          ? 'bg-white/20 border-white text-white scale-105'
                          : 'bg-white/5 border-white/10 text-white/55 hover:bg-white/10 hover:text-white'
                      }`}
                      title={isAr ? cfg.labelAr : cfg.labelEn}
                    >
                      <BrandIcon platform={cfg.key} className="w-5 h-5" />
                      {isPicked && (
                        <span className="absolute -top-1 -end-1 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center text-[9px] font-black">
                          <X className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 5: QUICK ADD LINKS ================= */}
        {step === 5 && (
          <div className="w-full max-w-md space-y-5 my-auto">
            <div className="text-center space-y-2">
              <h2 className="text-xl sm:text-2xl font-black leading-snug">
                {isAr
                  ? 'أضف روابطك المهمة أو عروضك المباشرة'
                  : 'Add links to get clicks on your content, websites, services, and more'}
              </h2>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold tracking-wide uppercase">
                  {isAr ? 'إضافة رابط مباشر' : 'ADD LINKS'}
                </span>
                <Plus className="w-4 h-4 text-white/70" />
              </div>

              <input
                type="text"
                value={newLinkTitle}
                onChange={(e) => setNewLinkTitle(e.target.value)}
                placeholder={isAr ? 'عنوان الزر (مثلاً: تصفح المتجر / احجز الآن)' : 'Button title (e.g. Visit Store)'}
                className="w-full py-2.5 px-3.5 rounded-xl bg-black/30 border border-white/10 text-xs font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-white/40"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  placeholder="https://example.com"
                  dir="ltr"
                  className="flex-1 py-2.5 px-3.5 rounded-xl bg-black/30 border border-white/10 text-xs font-semibold text-white placeholder:text-white/40 focus:outline-none focus:border-white/40 min-w-0"
                />
                <button
                  type="button"
                  onClick={handleAddQuickLink}
                  className="px-4 py-2.5 rounded-xl bg-white text-black text-xs font-black hover:bg-white/90 transition cursor-pointer shrink-0"
                >
                  {isAr ? 'إضافة' : 'Add'}
                </button>
              </div>
            </div>

            {customLinks.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {customLinks.map((lnk) => (
                  <div
                    key={lnk.id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{lnk.title}</p>
                      <p className="text-[10px] text-white/45 truncate" dir="ltr">
                        {lnk.url}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomLinks((prev) => prev.filter((item) => item.id !== lnk.id))}
                      className="text-white/40 hover:text-rose-400 p-1.5 cursor-pointer"
                      aria-label={isAr ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {mode === 'auth' && !user && (
              <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-center space-y-2">
                <p className="text-[11px] font-bold text-amber-200">
                  {isAr
                    ? 'سجّل بحساب Google لحفظ صفحتك سحابياً أو جرّبها فوراً في الوضع التجريبي'
                    : 'Sign in with Google to save in the cloud, or launch instant preview'}
                </p>
                {onRequestGoogleSignIn && (
                  <button
                    type="button"
                    onClick={() => void onRequestGoogleSignIn()}
                    className="px-4 py-2 rounded-xl bg-white text-black text-xs font-black cursor-pointer"
                  >
                    {isAr ? 'تسجيل سريع عبر Google' : 'Continue with Google'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================= STEP 6: YOUR SITE IS NOW LIVE! ================= */}
        {step === 6 && (
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center my-auto">
            {/* Live Phone Mockup Column */}
            <div className="flex justify-center relative">
              <div
                className="w-72 h-72 rounded-full absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 blur-3xl opacity-30 pointer-events-none"
                style={{ background: 'linear-gradient(135deg, #a855f7, #ec4899, #3b82f6)' }}
              />
              <div className="relative z-10 w-full max-w-[300px]">
                <MobilePreviewMockup
                  tenant={draftForPreview}
                  lang={lang}
                  platformTemplates={platformTemplates}
                  heightClass="h-[460px]"
                />
              </div>
            </div>

            {/* Celebration + Share + NFC Column */}
            <div className="space-y-5 text-start">
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-black">
                  {isAr ? 'صفحتك أصبحت مباشرة الآن!' : 'Your site is now live!'}
                </h2>
                <p className="text-xs sm:text-sm text-white/65 leading-relaxed">
                  {isAr
                    ? 'شارك رابطك في البايو أو اكتب الرابط على بطاقة NFC الذكية للوصول بلمسة واحدة.'
                    : 'Share your Bio Site link everywhere or program it onto your Smart NFC card.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-white/10 border border-white/15">
                <span className="text-xs font-mono font-bold text-white/90 truncate" dir="ltr">
                  linko.alaareklam.com/@{draftForPreview.slug}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLiveUrl}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer shrink-0"
                  aria-label={isAr ? 'نسخ الرابط' : 'Copy link'}
                >
                  {copiedLiveUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => void finishWizard('overview')}
                  className="py-3.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-black transition cursor-pointer min-h-[46px]"
                >
                  {isAr ? 'متابعة التعديل' : 'CONTINUE EDITING'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareLive()}
                  className="py-3.5 px-4 rounded-xl bg-white text-black hover:bg-white/90 text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer min-h-[46px]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مشاركة الصفحة' : 'SHARE YOUR SITE'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Circular Progress Advance Control (Steps 3–5) */}
      {step >= 3 && step <= 5 && (
        <footer className="relative z-10 pb-6 pt-2 flex flex-col items-center gap-2 shrink-0">
          <div className="relative p-1 rounded-full">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2.5" />
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.5"
                strokeDasharray={176}
                strokeDashoffset={176 - (176 * progressRatio) / 100}
                strokeLinecap="round"
                className="transition-all duration-300"
              />
            </svg>
            <button
              type="button"
              disabled={publishing}
              onClick={() => {
                if (step < 5) {
                  setStep((s) => (s + 1) as WizardStep);
                } else {
                  void handlePublish();
                }
              }}
              className="absolute inset-2 rounded-full bg-white text-black hover:scale-105 disabled:opacity-50 flex items-center justify-center shadow-lg transition cursor-pointer"
              aria-label={step === 5 ? (isAr ? 'إنهاء ونشر' : 'Finish') : (isAr ? 'التالي' : 'Next')}
            >
              {publishing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ArrowNextIcon className="w-5 h-5" />
              )}
            </button>
          </div>
          <span className="text-[10px] font-bold text-white/45">
            {step === 5
              ? isAr
                ? 'اضغط للنشر الفوري'
                : 'Tap to publish live'
              : `${step} / 6`}
          </span>
        </footer>
      )}
    </div>
  );
};
