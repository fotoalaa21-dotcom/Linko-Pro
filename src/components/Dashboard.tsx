import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { TenantProfile, LinkItem, LayoutStyle, TemplateCategory, FontFamilyOption } from '../types';
import { THEMES_LIST } from '../data/mockData';
import {
  ALL_LAYOUT_STYLES,
  INDUSTRY_ACTIVITY_TEMPLATES,
  IndustryActivityTemplate,
  isTemplateFreeForPlan,
} from '../data/industryTemplates';
import { MobilePreviewMockup } from './MobilePreviewMockup';
import {
  readPersistedPageSettings,
  savePersistedPageSettings,
} from '../utils/pageSettingsStorage';
import {
  PageUrlQuickBar,
  CustomDesignPromoCard,
  FeedbackPromptBanner,
} from './DashboardBanners';
import { BrandIcon } from './BrandIcons';
import { ErrorBoundary } from './ErrorBoundary';

const AnalyticsPanel = lazy(() =>
  import('./AnalyticsPanel').then((m) => ({ default: m.AnalyticsPanel }))
);
const BillingPanel = lazy(() =>
  import('./BillingPanel').then((m) => ({ default: m.BillingPanel }))
);
const AccountSettingsPanel = lazy(() =>
  import('./AccountSettingsPanel').then((m) => ({ default: m.AccountSettingsPanel }))
);
const PasskeySettingsCard = lazy(() =>
  import('./PasskeySettingsCard').then((m) => ({ default: m.PasskeySettingsCard }))
);
const TemplatePickerGrid = lazy(() =>
  import('./TemplatePickerGrid').then((m) => ({ default: m.TemplatePickerGrid }))
);
import {
  buildTabUrl,
  getNavOpenMode,
  handleSmartTabLinkClick,
  NavOpenMode,
  readTabFromSearch,
  saveNavOpenMode,
  syncTabToHistory,
} from '../utils/smartNav';
import {
  detectPlatformFromUrl,
  downloadVCard,
  generateQrCodeDataUrl,
  generateQrCodeSvgString,
  getPublicProfileUrl,
  getAffiliateRefUrl,
  resolveFontFamilyCss,
  triggerWebShare
} from '../utils/mobileIntegrations';
import {
  sanitizeHref,
  sanitizeMediaUrl,
  sanitizeSlug
} from '../utils/urlSecurity';
import { uploadOrCompressProfileImage } from '../utils/cloudinaryUpload';
import {
  AppLang,
  INTERFACE_LANGUAGES,
  InterfaceLangCode,
  formatAlaaPrice,
  getInterfaceLangMeta,
  getSavedInterfaceLang,
  persistLanguage,
  pickLang,
  resolveAppLangFromInterfaceLang,
  saveInterfaceLang,
} from '../utils/i18n';
import { useFirebaseAuth } from '../firebase/authContext';
import {
  createDomainBindingRequest,
  deleteProfileInquiry,
  DomainRequestDoc,
  fetchMyDomainRequests,
  fetchProfileInquiries,
  fetchPublishedPlatformTemplates,
  formatTimestampDate,
  InquiryStatus,
  normalizeDomainInput,
  PlatformSettingsDoc,
  ProfileInquiryDoc,
  RenewalRequestDoc,
  resolveTenantFeatureFlags,
  SaasPlanId,
  subscribeProfileInquiries,
  TenantDoc,
  updateProfileInquiryStatus,
} from '../firebase/saasService';
import {
  Palette,
  QrCode,
  BarChart3,
  CreditCard,
  Globe,
  Settings,
  LogOut,
  Wand2,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  Copy,
  Sparkles,
  Upload,
  Check,
  ExternalLink,
  Phone,
  CheckCircle2,
  Smartphone,
  Download,
  Zap,
  User,
  Star,
  AlertCircle,
  AlertTriangle,
  HelpCircle,
  CheckCircle,
  Info,
  Crown,
  Layers,
  Image as ImageIcon,
  RefreshCw,
  Loader2,
  X,
  Lock,
  Undo2,
  Share2,
  Type,
  Inbox,
  Bell,
  BellRing
} from 'lucide-react';

export type DashboardTab =
  | 'overview'        // 1. لوحة التحكم (الملف الشخصي + الروابط الذكية + بطاقة الاتصال)
  | 'inquiries'       // 2. صندوق رسائل وطلبات وتقييمات الزبائن
  | 'nfc_studio'      // 3. استوديو بطاقة NFC الذكية واللمس المباشر
  | 'themes'          // 4. القوالب والتصاميم والخطوط (مع المعاينة المباشرة)
  | 'qr_studio'       // 6. تصميم رمز QR
  | 'analytics'       // 7. الإحصائيات والتفاعل
  | 'billing'         // 8. الاشتراك والتجديد
  | 'languages'       // 9. إدارة اللغات
  | 'custom_domain'   // 10. ربط نطاق مخصص
  | 'account_settings'// 11. إعدادات الحساب والشعار
  | 'affiliate'       // 12. التسجيل كشريك تسويقي
  | 'logout';         // 13. تسجيل خروج

interface DashboardProps {
  tenant: TenantProfile;
  setTenant: React.Dispatch<React.SetStateAction<TenantProfile>>;
  lang: AppLang;
  setLang?: (next: AppLang) => void;
  userEmail?: string;
  tenantPlanRaw?: SaasPlanId;
  tenantId?: string;
  tenantDoc?: TenantDoc | null;
  renewalRequests?: RenewalRequestDoc[];
  onRefreshRequests?: () => void;
  isRefreshingStatus?: boolean;
  onCheckSubscriptionStatus?: () => void;
  platformSettings?: PlatformSettingsDoc;
  canEdit?: boolean;
  isMasterManaging?: boolean;
  isDemoMode?: boolean;
  initialTab?: DashboardTab;
  onViewPublic?: () => void;
  onLogout?: () => void;
  onRefreshAnalytics?: () => Promise<void> | void;
  onLaunchWizard?: () => void;
  hasUnsavedChanges?: boolean;
}

const FONT_PICKER_OPTIONS: Array<{
  id: FontFamilyOption;
  labelAr: string;
  labelEn: string;
}> = [
  { id: 'cairo', labelAr: 'Cairo عصري', labelEn: 'Cairo' },
  { id: 'tajawal', labelAr: 'Tajawal ناعم', labelEn: 'Tajawal' },
  { id: 'amiri', labelAr: 'Amiri كلاسيكي', labelEn: 'Amiri Serif' },
  { id: 'playfair', labelAr: 'Playfair فاخر', labelEn: 'Playfair' },
  { id: 'outfit', labelAr: 'Outfit حديث', labelEn: 'Outfit' },
  { id: 'sans', labelAr: 'Jakarta نظيف', labelEn: 'Plus Jakarta' },
  { id: 'serif', labelAr: 'Editorial مجلات', labelEn: 'Editorial Serif' },
  { id: 'mono', labelAr: 'Space Mono تقني', labelEn: 'Mono Code' },
];

export const Dashboard: React.FC<DashboardProps> = ({
  tenant,
  setTenant,
  lang,
  setLang,
  tenantPlanRaw,
  tenantDoc = null,
  renewalRequests = [],
  onRefreshRequests,
  isRefreshingStatus = false,
  onCheckSubscriptionStatus,
  platformSettings,
  canEdit = true,
  isMasterManaging = false,
  isDemoMode = false,
  initialTab,
  onLogout,
  onRefreshAnalytics,
  onLaunchWizard,
  hasUnsavedChanges = false
}) => {
  const isAr = lang === 'ar';
  const { isMasterAdmin } = useFirebaseAuth();

  // Main Tab Selection + Mobile Editor/Preview Switch
  const allowedWorkspaceTabs: DashboardTab[] = [
    'overview',
    'inquiries',
    'analytics',
    'themes',
    'qr_studio',
    'nfc_studio',
    'custom_domain',
    'billing',
    'account_settings',
    'languages',
    'affiliate',
  ];
  const isMasterInitialAllowed = Boolean(isMasterManaging || isMasterAdmin);
  const safeInitialTab: DashboardTab =
    initialTab &&
    allowedWorkspaceTabs.includes(initialTab) &&
    (initialTab !== 'nfc_studio' || isMasterInitialAllowed)
      ? initialTab
      : 'overview';
  const [activeTab, setActiveTab] = useState<DashboardTab>(safeInitialTab);
  const [navOpenMode, setNavOpenMode] = useState<NavOpenMode>(() => getNavOpenMode());
  const [mobileStudioView, setMobileStudioView] = useState<'edit' | 'preview'>('edit');

  const navigateToTab = (nextTab: DashboardTab, syncHistory = true) => {
    setActiveTab(nextTab);
    if (syncHistory && !isDemoMode && nextTab !== 'logout') {
      syncTabToHistory(nextTab);
    }
  };

  useEffect(() => {
    if (isDemoMode || typeof window === 'undefined') return;
    const handlePopState = () => {
      const parsed = readTabFromSearch(allowedWorkspaceTabs);
      if (parsed && (parsed !== 'nfc_studio' || isMasterInitialAllowed)) {
        setActiveTab(parsed);
      } else if (!parsed) {
        setActiveTab('overview');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemoMode, isMasterInitialAllowed]);

  // Customer Inquiries & Reviews Inbox State
  const [inquiries, setInquiries] = useState<ProfileInquiryDoc[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all');
  const [inquiryBusyId, setInquiryBusyId] = useState<string | null>(null);
  const [liveInquiryAlert, setLiveInquiryAlert] = useState<ProfileInquiryDoc | null>(null);
  const [notificationPerm, setNotificationPerm] = useState<'default' | 'granted' | 'denied' | 'unsupported'>(() => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });
  const hasLoadedInitialInboxRef = useRef(false);
  const seenInquiryIdsRef = useRef<Set<string>>(new Set());

  // Custom Domain Request State
  const [requestedCustomDomain, setRequestedCustomDomain] = useState('');
  const [submittingDomainReq, setSubmittingDomainReq] = useState(false);
  const [domainRequests, setDomainRequests] = useState<DomainRequestDoc[]>([]);
  const [domainReqFeedback, setDomainReqFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!tenantDoc?.ownerUid || isDemoMode || activeTab !== 'custom_domain') return;
    let active = true;
    void fetchMyDomainRequests(tenantDoc.ownerUid)
      .then((list) => {
        if (active) setDomainRequests(list);
      })
      .catch(() => {
        // ignore non-fatal domain list load failure
      });
    return () => {
      active = false;
    };
  }, [tenantDoc?.ownerUid, isDemoMode, activeTab]);

  const isMasterBypass = Boolean(isMasterManaging || isMasterAdmin);
  const featureFlags = resolveTenantFeatureFlags(
    tenantPlanRaw || tenant.plan,
    platformSettings,
    tenantDoc?.featureOverrides,
    isMasterBypass
  );
  const isFreePlan =
    !isMasterBypass && (tenantPlanRaw ? tenantPlanRaw === 'trial' : tenant.plan === 'free');
  const canHideBranding = isMasterBypass || (!isFreePlan && featureFlags.hideBranding);

  // Niche Templates & Undo State
  const [platformTemplates, setPlatformTemplates] = useState<IndustryActivityTemplate[]>(INDUSTRY_ACTIVITY_TEMPLATES);
  const [nicheCategoryFilter, setNicheCategoryFilter] = useState<'all' | TemplateCategory>('all');
  const [previousThemeSnapshot, setPreviousThemeSnapshot] = useState<TenantProfile | null>(null);
  const [upgradeTemplateNotice, setUpgradeTemplateNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchPublishedPlatformTemplates().then((list) => {
      if (active && list.length > 0) setPlatformTemplates(list);
    });
    return () => {
      active = false;
    };
  }, []);

  // URL Input for magic wand link addition
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastKind, setToastKind] = useState<'success' | 'error'>('success');
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // QR Studio State
  const [qrFormat, setQrFormat] = useState<'PNG' | 'SVG'>('PNG');
  const [qrSize, setQrSize] = useState<string>('1024px');
  const [qrFgColor, setQrFgColor] = useState<string>('#0ea5e9');
  const [qrBgColor, setQrBgColor] = useState<string>('#ffffff');
  const [qrStudioUrl, setQrStudioUrl] = useState<string>('');

  // Language Management State (Personal dashboard language is independent of public bio page languages)
  const [siteLanguage, setSiteLanguage] = useState<InterfaceLangCode>(() => getSavedInterfaceLang(lang));
  const [newLangSelect, setNewLangSelect] = useState<InterfaceLangCode>('en');
  const [showPublicLangSwitcher, setShowPublicLangSwitcher] = useState<boolean>(() => {
    if (typeof tenant.showPublicLangSwitcher === 'boolean') {
      return tenant.showPublicLangSwitcher;
    }
    const saved = readPersistedPageSettings(tenant.slug);
    return Boolean(saved.showPublicLangSwitcher);
  });
  const [publishedLanguages, setPublishedLanguages] = useState<
    Array<{ id: InterfaceLangCode; name: string; flag: string; isDefault: boolean; isPublished: boolean }>
  >(() => {
    const saved = readPersistedPageSettings(tenant.slug);
    const defaultCode: InterfaceLangCode =
      tenant.publicDefaultLang || saved.publicDefaultLang || 'ar';
    const rawExtras = Array.isArray(tenant.publicAdditionalLangs)
      ? tenant.publicAdditionalLangs
      : Array.isArray(saved.publicAdditionalLangs)
        ? saved.publicAdditionalLangs
        : [];
    const extras = rawExtras.filter((c) => c !== defaultCode);
    const defaultMeta = getInterfaceLangMeta(defaultCode);
    const list = [
      { id: defaultMeta.code, name: defaultMeta.nativeLabel, flag: defaultMeta.flag, isDefault: true, isPublished: true },
    ];
    for (const code of extras) {
      const meta = getInterfaceLangMeta(code);
      if (!list.some((item) => item.id === meta.code)) {
        list.push({ id: meta.code, name: meta.nativeLabel, flag: meta.flag, isDefault: false, isPublished: true });
      }
    }
    return list;
  });

  // Affiliate State
  const [affiliateAgreed, setAffiliateAgreed] = useState(false);
  const [isAffiliateRegistered, setIsAffiliateRegistered] = useState(false);
  const [copiedRefLink, setCopiedRefLink] = useState(false);

  // Custom Domain Accordion States
  const [domainAccordionWhat, setDomainAccordionWhat] = useState(false);
  const [domainAccordionSteps, setDomainAccordionSteps] = useState(true);
  const [domainFaqIndex, setDomainFaqIndex] = useState<number | null>(null);

  // Keep language settings synced when switching impersonated tenant or Firestore doc updates
  useEffect(() => {
    const saved = readPersistedPageSettings(tenant.slug);
    const nextSwitcher =
      typeof tenant.showPublicLangSwitcher === 'boolean'
        ? tenant.showPublicLangSwitcher
        : Boolean(saved.showPublicLangSwitcher);
    setShowPublicLangSwitcher(nextSwitcher);
    const defaultCode: InterfaceLangCode =
      tenant.publicDefaultLang || saved.publicDefaultLang || 'ar';
    const rawExtras = Array.isArray(tenant.publicAdditionalLangs)
      ? tenant.publicAdditionalLangs
      : Array.isArray(saved.publicAdditionalLangs)
        ? saved.publicAdditionalLangs
        : [];
    const extras = rawExtras.filter((c) => c !== defaultCode);
    const defaultMeta = getInterfaceLangMeta(defaultCode);
    const nextList = [
      { id: defaultMeta.code, name: defaultMeta.nativeLabel, flag: defaultMeta.flag, isDefault: true, isPublished: true },
    ];
    for (const code of extras) {
      const meta = getInterfaceLangMeta(code);
      if (!nextList.some((item) => item.id === meta.code)) {
        nextList.push({ id: meta.code, name: meta.nativeLabel, flag: meta.flag, isDefault: false, isPublished: true });
      }
    }
    setPublishedLanguages(nextList);
  }, [
    tenant.slug,
    tenant.ownerEmail,
    tenant.displayName,
    tenant.contactInfo.whatsapp,
    tenant.publicDefaultLang,
    tenant.showPublicLangSwitcher,
    JSON.stringify(tenant.publicAdditionalLangs || []),
  ]);

  useEffect(() => {
    if (initialTab && initialTab !== 'logout') {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Load & subscribe in real time to customer inquiries/orders/reviews for this tenant slug
  const loadInquiries = async (slugToLoad: string) => {
    if (isDemoMode || !slugToLoad || slugToLoad.length < 3 || !featureFlags.customerInbox) {
      setInquiries([]);
      return;
    }
    setLoadingInquiries(true);
    try {
      const list = await fetchProfileInquiries(slugToLoad);
      list.forEach((item) => seenInquiryIdsRef.current.add(item.id));
      setInquiries(list);
    } catch {
      setInquiries([]);
    } finally {
      setLoadingInquiries(false);
    }
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      setNotificationPerm('unsupported');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPerm(perm);
      if (perm === 'granted') {
        showToast(isAr ? 'تم تفعيل التنبيهات الفورية لطلبات الزبائن!' : 'Live browser alerts enabled!');
      }
    } catch {
      // Ignore permission rejection
    }
  };

  useEffect(() => {
    hasLoadedInitialInboxRef.current = false;
    seenInquiryIdsRef.current.clear();
    setLiveInquiryAlert(null);

    if (isDemoMode || !tenant.slug || tenant.slug.length < 3 || !featureFlags.customerInbox) {
      setInquiries([]);
      return;
    }

    setLoadingInquiries(true);
    const unsubscribe = subscribeProfileInquiries(
      tenant.slug,
      (list) => {
        setLoadingInquiries(false);
        if (!hasLoadedInitialInboxRef.current) {
          hasLoadedInitialInboxRef.current = true;
          list.forEach((item) => seenInquiryIdsRef.current.add(item.id));
        } else {
          const freshIncoming = list.find(
            (item) => !seenInquiryIdsRef.current.has(item.id) && item.status === 'new'
          );
          list.forEach((item) => seenInquiryIdsRef.current.add(item.id));
          if (freshIncoming) {
            setLiveInquiryAlert(freshIncoming);
            if (typeof window !== 'undefined' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              try {
                new Notification(
                  isAr ? `طلب/رسالة جديدة من ${freshIncoming.senderName}` : `New inquiry from ${freshIncoming.senderName}`,
                  { body: freshIncoming.message.slice(0, 120) }
                );
              } catch {
                // Silent browser notification fallback
              }
            }
          }
        }
        setInquiries(list);
      },
      () => {
        setLoadingInquiries(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [tenant.slug, isDemoMode, featureFlags.customerInbox, isAr]);

  // Update QR Code preview dynamically using live public URL
  useEffect(() => {
    const updateQr = async () => {
      const fullUrl = getPublicProfileUrl(tenant.slug);
      const url = await generateQrCodeDataUrl(fullUrl, qrFgColor, qrBgColor, 512);
      setQrStudioUrl(url);
    };
    updateQr();
  }, [tenant.slug, qrFgColor, qrBgColor]);

  const showToast = (msg?: string | React.MouseEvent) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    const text = typeof msg === 'string' ? msg : '';
    const isError =
      /(غير صالح|غير آمن|تعذر|فشل|خطأ|error|invalid|failed|unsafe|cannot|could not|denied)/i.test(text);
    setToastMessage(text);
    setToastKind(isError ? 'error' : 'success');
    setSaveToast(true);
    if (!isError) {
      toastTimerRef.current = window.setTimeout(() => {
        setSaveToast(false);
        setToastMessage('');
        toastTimerRef.current = null;
      }, 3000);
    }
  };

  // Copy Live Public Link
  const handleCopyLink = () => {
    const fullUrl = getPublicProfileUrl(tenant.slug);
    navigator.clipboard.writeText(fullUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyAffiliateLink = () => {
    const refUrl = getAffiliateRefUrl(tenant.slug);
    navigator.clipboard.writeText(refUrl);
    setCopiedRefLink(true);
    setTimeout(() => setCopiedRefLink(false), 2000);
  };

  // Magic Wand Add Link with auto user/handle extraction & URL safety check
  const handleAddLinkWithMagicWand = () => {
    if (!newLinkUrl.trim()) return;
    const trimmed = newLinkUrl.trim();
    const detected = detectPlatformFromUrl(trimmed);

    if (detected.cleanUrl === '#') {
      showToast(isAr ? 'الرابط غير صالح أو غير آمن. يرجى إدخال رابط يبدأ بـ https://' : 'Invalid or unsafe URL. Please use https://');
      return;
    }

    let smartTitle = isAr ? detected.titleAr : detected.titleEn;
    if (detected.platformKey === 'instagram' && trimmed.includes('instagram.com/')) {
      const username = trimmed.split('instagram.com/')[1]?.split('/')[0]?.split('?')[0];
      if (username) smartTitle = `Instagram (@${username})`;
    } else if (detected.platformKey === 'tiktok' && trimmed.includes('tiktok.com/@')) {
      const username = trimmed.split('tiktok.com/@')[1]?.split('/')[0]?.split('?')[0];
      if (username) smartTitle = `TikTok (@${username})`;
    } else if (detected.platformKey === 'whatsapp') {
      const num = trimmed.replace(/[^0-9]/g, '');
      if (num) smartTitle = `WhatsApp (${num})`;
    } else if (detected.platformKey === 'youtube' && trimmed.includes('@')) {
      const handle = trimmed.split('@')[1]?.split('/')[0];
      if (handle) smartTitle = `YouTube (@${handle})`;
    }

    const newLink: LinkItem = {
      id: `link-${Date.now()}`,
      platformKey: detected.platformKey,
      title: smartTitle,
      url: detected.cleanUrl,
      deepLink: detected.deepLink,
      iconName: detected.iconName,
      color: detected.color,
      badge: detected.badge,
      isActive: true,
      clicks: 0
    };

    setTenant(prev => ({
      ...prev,
      links: [newLink, ...prev.links]
    }));
    setNewLinkUrl('');
    showToast();
  };

  // Move Link Up / Down
  const moveLink = (index: number, direction: 'up' | 'down') => {
    const newLinks = [...tenant.links];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newLinks.length) return;
    const temp = newLinks[index];
    newLinks[index] = newLinks[targetIndex];
    newLinks[targetIndex] = temp;
    setTenant(prev => ({ ...prev, links: newLinks }));
  };

  // Toggle Link Active
  const toggleLinkActive = (id: string) => {
    setTenant(prev => ({
      ...prev,
      links: prev.links.map(l => l.id === id ? { ...l, isActive: !l.isActive } : l)
    }));
  };

  // Toggle Pinned
  const toggleLinkPinned = (id: string) => {
    setTenant(prev => ({
      ...prev,
      links: prev.links.map(l => l.id === id ? { ...l, isPinned: !l.isPinned } : l)
    }));
  };

  // Delete Link
  const deleteLink = (id: string) => {
    setTenant(prev => ({
      ...prev,
      links: prev.links.filter(l => l.id !== id)
    }));
  };

  // Update Link Field
  const updateLinkField = (id: string, field: keyof LinkItem, value: any) => {
    setTenant(prev => ({
      ...prev,
      links: prev.links.map(l => l.id === id ? { ...l, [field]: value } : l)
    }));
  };

  // Add an optional additional language for the public bio page
  const handleAddLanguage = () => {
    if (publishedLanguages.some((l) => l.id === newLangSelect)) return;
    const meta = getInterfaceLangMeta(newLangSelect);
    const nextList = [
      ...publishedLanguages,
      {
        id: meta.code,
        name: meta.nativeLabel,
        flag: meta.flag,
        isDefault: false,
        isPublished: true,
      },
    ];
    setPublishedLanguages(nextList);
    setShowPublicLangSwitcher(true);
    const defaultLang = resolveAppLangFromInterfaceLang(
      nextList.find((l) => l.isDefault)?.id || 'ar'
    );
    const extras = Array.from(
      new Set(
        nextList
          .filter((l) => !l.isDefault && l.isPublished)
          .map((l) => resolveAppLangFromInterfaceLang(l.id))
          .filter((code) => code !== defaultLang)
      )
    );
    setTenant((prev) => ({
      ...prev,
      publicDefaultLang: defaultLang,
      publicAdditionalLangs: extras,
      showPublicLangSwitcher: true,
    }));
    savePersistedPageSettings(tenant.slug, {
      publicDefaultLang: defaultLang,
      publicAdditionalLangs: extras,
      showPublicLangSwitcher: true,
    });
    showToast();
  };

  const handleSavePersonalLanguage = () => {
    saveInterfaceLang(siteLanguage);
    const nextAppLang = resolveAppLangFromInterfaceLang(siteLanguage);
    persistLanguage(nextAppLang);
    if (setLang) {
      setLang(nextAppLang);
    }
    const meta = getInterfaceLangMeta(siteLanguage);
    document.documentElement.dir = meta.dir;
    document.documentElement.lang = meta.code;
    showToast();
  };

  const handleSavePublicLanguages = () => {
    const defaultItem = publishedLanguages.find((l) => l.isDefault) || publishedLanguages[0];
    const defaultAppLang = resolveAppLangFromInterfaceLang(defaultItem.id);
    const extras = Array.from(
      new Set(
        publishedLanguages
          .filter((l) => l.id !== defaultItem.id && l.isPublished)
          .map((l) => resolveAppLangFromInterfaceLang(l.id))
          .filter((code) => code !== defaultAppLang)
      )
    );
    const effectiveSwitcher = extras.length > 0 && showPublicLangSwitcher;
    setTenant((prev) => ({
      ...prev,
      publicDefaultLang: defaultAppLang,
      publicAdditionalLangs: extras,
      showPublicLangSwitcher: effectiveSwitcher,
    }));
    savePersistedPageSettings(tenant.slug, {
      publicDefaultLang: defaultAppLang,
      publicAdditionalLangs: extras,
      showPublicLangSwitcher: effectiveSwitcher,
    });
    setShowPublicLangSwitcher(effectiveSwitcher);
    showToast();
  };

  // Direct File Upload Handler (Uploads to Cloudinary sub-folder when configured, else compresses safely for Firestore; blocks SVG XSS)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'avatar' | 'cover') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const result = await uploadOrCompressProfileImage(file, {
      target,
      slug: tenant.slug,
      scope: 'tenants',
      cloudinary: {
        cloudName: platformSettings?.cloudinaryCloudName,
        uploadPreset: platformSettings?.cloudinaryUploadPreset,
        baseFolder: platformSettings?.cloudinaryBaseFolder,
      },
    });
    if (!result.ok || !result.url) {
      showToast(
        pickLang(
          lang,
          result.errorAr || 'تعذر رفع الصورة.',
          result.errorEn || 'Could not upload image.',
          result.errorTr || 'Görsel yüklenemedi.'
        )
      );
      return;
    }
    if (target === 'avatar') {
      setTenant(prev => ({ ...prev, avatarUrl: result.url! }));
    } else {
      setTenant(prev => ({ ...prev, coverUrl: result.url!, backgroundType: 'image', backgroundMediaUrl: result.url! }));
    }
    if (result.storage === 'cloudinary') {
      showToast(
        pickLang(
          lang,
          `تم رفع الصورة إلى Cloudinary (${result.folder}) — اضغط «حفظ التغييرات» لتثبيتها`,
          `Uploaded to Cloudinary (${result.folder}) — click Save Changes to persist`,
          `Cloudinary klasörüne yüklendi (${result.folder}) — Kaydet'e basın`
        )
      );
    } else {
      showToast(
        pickLang(
          lang,
          `تم تجهيز وضغط الصورة (${result.sizeKb || 0} KB) — اضغط «حفظ التغييرات» لتثبيتها سحابياً`,
          `Image compressed (${result.sizeKb || 0} KB) — click Save Changes to persist`,
          `Görsel sıkıştırıldı (${result.sizeKb || 0} KB) — Değişiklikleri Kaydet'e basın`
        )
      );
    }
  };

  // Real PNG / SVG QR Download respecting chosen resolution and live URL
  const handleDownloadQr = async () => {
    const fullUrl = getPublicProfileUrl(tenant.slug);
    const widthPx = parseInt(qrSize, 10) || 1024;
    const safeFileBase = `qr-${sanitizeSlug(tenant.slug, 'page')}-${widthPx}px`;

    if (qrFormat === 'SVG') {
      const svgStr = await generateQrCodeSvgString(fullUrl, qrFgColor, qrBgColor, widthPx);
      if (!svgStr) return;
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFileBase}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      const pngDataUrl = await generateQrCodeDataUrl(fullUrl, qrFgColor, qrBgColor, widthPx);
      if (!pngDataUrl) return;
      const a = document.createElement('a');
      a.href = pngDataUrl;
      a.download = `${safeFileBase}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    showToast(isAr ? `تم تحميل رمز QR بصيغة ${qrFormat} (${qrSize})` : `Downloaded ${qrFormat} (${qrSize})`);
  };

  const unreadInquiriesCount = inquiries.filter((i) => i.status === 'new').length;

  const isDashboardTabEnabled = (tab: DashboardTab): boolean => {
    if (isMasterBypass) return true;
    switch (tab) {
      case 'inquiries':
        return featureFlags.customerInbox;
      case 'analytics':
        return featureFlags.analytics;
      case 'qr_studio':
        return featureFlags.qrStudio;
      case 'nfc_studio':
        // Smart NFC card linking/programming is reserved for Master Admin only
        return false;
      case 'custom_domain':
        return featureFlags.customDomain;
      default:
        return true;
    }
  };

  const clientSidebarItems: Array<{
    id: DashboardTab;
    labelAr: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeColor?: string;
  }> = ([
    { id: 'overview', labelAr: 'بياناتي والروابط الذكية', labelEn: 'Profile & Links', icon: Layers },
    {
      id: 'inquiries',
      labelAr: 'طلبات ورسائل الزبائن',
      labelEn: 'Customer Inbox',
      icon: Inbox,
      badge: unreadInquiriesCount > 0 ? `${unreadInquiriesCount}` : inquiries.length > 0 ? `${inquiries.length}` : undefined,
      badgeColor: unreadInquiriesCount > 0 ? 'bg-pink-600' : 'bg-slate-400',
    },
    { id: 'analytics', labelAr: 'الإحصائيات والتفاعل', labelEn: 'Analytics', icon: BarChart3 },
    { id: 'themes', labelAr: 'القوالب والستايل والخطوط', labelEn: 'Themes & Design', icon: Palette },
    { id: 'qr_studio', labelAr: 'رابطي وكود QR', labelEn: 'Link & QR Studio', icon: QrCode },
    {
      id: 'custom_domain',
      labelAr: 'النطاق المخصص',
      labelEn: 'Custom Domain',
      icon: Globe,
      badge: tenant.customDomainStatus === 'active' ? 'ON' : undefined,
      badgeColor: 'bg-emerald-600',
    },
    { id: 'billing', labelAr: 'الاشتراك والتجديد', labelEn: 'Subscription & Plan', icon: CreditCard },
    { id: 'account_settings', labelAr: 'إعدادات الحساب', labelEn: 'Account Settings', icon: Settings },
    { id: 'logout', labelAr: 'تسجيل خروج', labelEn: 'Logout', icon: LogOut },
  ] as const).filter((item) => isDashboardTabEnabled(item.id));

  const navItems = clientSidebarItems;

  const handleUpdateInquiryStatus = async (inquiryId: string, nextStatus: InquiryStatus) => {
    if (isDemoMode) return;
    setInquiryBusyId(inquiryId);
    try {
      await updateProfileInquiryStatus(tenant.slug, inquiryId, { status: nextStatus });
      setInquiries((prev) => prev.map((item) => (item.id === inquiryId ? { ...item, status: nextStatus } : item)));
      showToast(isAr ? 'تم تحديث حالة الرسالة' : 'Inquiry status updated');
    } catch {
      showToast(isAr ? 'تعذر التحديث الآن' : 'Update failed');
    } finally {
      setInquiryBusyId(null);
    }
  };

  const handleDeleteInquiry = async (inquiryId: string) => {
    if (isDemoMode) return;
    setInquiryBusyId(inquiryId);
    try {
      await deleteProfileInquiry(tenant.slug, inquiryId);
      setInquiries((prev) => prev.filter((item) => item.id !== inquiryId));
      showToast(isAr ? 'تم حذف الرسالة' : 'Inquiry deleted');
    } catch {
      showToast(isAr ? 'تعذر الحذف الآن' : 'Delete failed');
    } finally {
      setInquiryBusyId(null);
    }
  };

  const handleSubmitDomainRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setDomainReqFeedback(null);
    const cleanDomain = normalizeDomainInput(requestedCustomDomain);
    if (!cleanDomain) {
      setDomainReqFeedback({
        type: 'error',
        text: isAr ? 'يرجى إدخال اسم نطاق صحيح مثل brand.com' : 'Please enter a valid domain like brand.com',
      });
      return;
    }
    if (!tenantDoc || isDemoMode) {
      setDomainReqFeedback({
        type: 'error',
        text: isAr ? 'هذه الميزة متاحة للحسابات المسجلة.' : 'Available for registered accounts.',
      });
      return;
    }
    setSubmittingDomainReq(true);
    try {
      await createDomainBindingRequest(tenantDoc, cleanDomain);
      setRequestedCustomDomain('');
      setDomainReqFeedback({
        type: 'success',
        text: isAr
          ? `تم إرسال طلب ربط النطاق (${cleanDomain}) إلى إدارة المنصة لتفعيله بعد توجيه الـ DNS.`
          : `Custom domain binding request (${cleanDomain}) sent to Master Admin.`,
      });
      const updatedReqs = await fetchMyDomainRequests(tenantDoc.ownerUid).catch(() => []);
      setDomainRequests(updatedReqs);
      onRefreshRequests?.();
    } catch {
      setDomainReqFeedback({
        type: 'error',
        text: isAr ? 'تعذر إرسال طلب النطاق حالياً.' : 'Failed to send domain request.',
      });
    } finally {
      setSubmittingDomainReq(false);
    }
  };

  const handleQuickShareStudio = async () => {
    const fullUrl = getPublicProfileUrl(tenant.slug);
    await triggerWebShare(tenant.displayName, tenant.tagline || tenant.bio, fullUrl);
  };

  return (
    <div className="min-h-screen bg-[#FFF5F7] text-slate-900 pb-24 lg:pb-8">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">

        {/* Real-Time New Inquiry Live Banner */}
        {liveInquiryAlert && (
          <div className="bg-gradient-to-r from-pink-600 to-orange-500 border border-pink-500/40 text-white p-3.5 sm:px-5 rounded-2xl shadow-md flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">
                  {isAr
                    ? `وصلتك رسالة/طلب جديد الآن من: ${liveInquiryAlert.senderName}`
                    : `New live inquiry from: ${liveInquiryAlert.senderName}`}
                </div>
                <p className="text-[11px] text-pink-100 truncate max-w-md">
                  {liveInquiryAlert.message}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('inquiries');
                  setLiveInquiryAlert(null);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-white text-pink-700 text-xs font-bold cursor-pointer hover:bg-pink-50"
              >
                {isAr ? 'عرض الرسالة الآن' : 'Open Inbox'}
              </button>
              <button
                type="button"
                onClick={() => setLiveInquiryAlert(null)}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                aria-label={isAr ? 'إغلاق' : 'Dismiss'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Centered Toast Notification (auto-dismiss success; persistent dismissible error) */}
        {saveToast && (
          <div
            role={toastKind === 'error' ? 'alert' : 'status'}
            aria-live={toastKind === 'error' ? 'assertive' : 'polite'}
            className={`fixed top-1/2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 z-[120] max-w-[90vw] sm:max-w-md px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border text-xs sm:text-sm font-bold ${
              toastKind === 'error'
                ? 'bg-rose-950 text-rose-50 border-rose-500/60'
                : 'bg-slate-900/95 text-white border-emerald-400/40 backdrop-blur-md'
            }`}
          >
            {toastKind === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span className="leading-snug">
              {toastMessage || (isAr ? 'تم حفظ التعديلات بنجاح!' : 'Changes saved successfully!')}
            </span>
            {toastKind === 'error' && (
              <button
                type="button"
                onClick={() => {
                  setSaveToast(false);
                  setToastMessage('');
                }}
                aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss alert'}
                className="ms-1 p-1 rounded-lg text-rose-200 hover:bg-white/10 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Top Clean Light URL + Quick Actions Bar */}
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-pink-100 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <img
              src={sanitizeMediaUrl(tenant.avatarUrl, 'image')}
              alt={tenant.displayName}
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-pink-100 bg-slate-100 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate rtl:leading-[1.4]">
                  {tenant.displayName}
                </h2>
                <span className="text-[11px] font-bold text-pink-600 uppercase">
                  {tenant.plan}
                </span>
                {hasUnsavedChanges && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full whitespace-nowrap"
                    title={isAr ? 'التعديلات محفوظة مؤقتاً أثناء تنقلك بين الأقسام — لا تنسَ الضغط على حفظ' : 'Edits stay in memory while switching tabs — remember to save'}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>{isAr ? 'تعديلات غير محفوظة' : 'Unsaved changes'}</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 font-mono truncate max-w-[230px] sm:max-w-md" dir="ltr">
                linko.alaareklam.com/@{tenant.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 w-full md:w-auto justify-start md:justify-end">
            {/* Mobile Switcher: Editor vs Live Phone Preview */}
            <div className="flex lg:hidden items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setMobileStudioView('edit')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                  mobileStudioView === 'edit' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                {isAr ? 'التعديل' : 'Edit'}
              </button>
              <button
                type="button"
                onClick={() => setMobileStudioView('preview')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center gap-1 ${
                  mobileStudioView === 'preview' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>{isAr ? 'معاينة' : 'Preview'}</span>
              </button>
            </div>

            {onLaunchWizard && (
              <button
                type="button"
                onClick={onLaunchWizard}
                className="px-3 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 border border-pink-200 text-pink-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-600" />
                <span className="hidden sm:inline">{isAr ? 'الإعداد السريع' : 'Quick Setup'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-600" />}
              <span>{copiedLink ? (isAr ? 'نُسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleQuickShareStudio()}
              className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-600" />
              <span>{isAr ? 'مشاركة' : 'Share'}</span>
            </button>

            <a
              href={getPublicProfileUrl(tenant.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'عرض حي' : 'Live'}</span>
            </a>
          </div>
        </div>

        {/* Mobile Full-Screen Preview Mode */}
        {mobileStudioView === 'preview' && (
          <div className="lg:hidden py-4 flex flex-col items-center gap-4">
            <MobilePreviewMockup
              tenant={tenant}
              lang={lang}
              platformTemplates={platformTemplates}
              enableNicheWidgets={featureFlags.nicheWidgets}
              heightClass="h-[540px]"
            />
          </div>
        )}

        {/* Mobile Horizontal Tabs Bar (gives mobile access to all client sidebar items) */}
        <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {navItems.filter((i) => i.id !== 'logout').map((item) => {
            const IconComp = item.icon;
            const isActive = activeTab === item.id;
            const tabHref = buildTabUrl(item.id);
            return (
              <a
                key={`mob-top-${item.id}`}
                href={tabHref}
                target={navOpenMode === 'new_tab' ? '_blank' : undefined}
                rel={navOpenMode === 'new_tab' ? 'noopener noreferrer' : undefined}
                onClick={(e) => {
                  handleSmartTabLinkClick(e, item.id, navOpenMode, () => {
                    setActiveTab(item.id);
                    setMobileStudioView('edit');
                  });
                }}
                className={`px-3 py-2 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 border transition cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-pink-600 to-orange-500 text-white border-transparent shadow-sm'
                    : 'bg-white text-slate-600 border-pink-100'
                }`}
              >
                <IconComp className="w-3.5 h-3.5" />
                <span>{isAr ? item.labelAr : item.labelEn}</span>
                {item.badge && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full text-white ${item.badgeColor || 'bg-pink-600'}`}>
                    {item.badge}
                  </span>
                )}
              </a>
            );
          })}
        </div>

        {/* Main Workspace Grid: Clean Light Sidebar + Editor Workspace */}
        <div className={`grid grid-cols-1 lg:grid-cols-12 gap-5 items-start ${mobileStudioView === 'preview' ? 'hidden lg:grid' : ''}`}>

          {/* Light Navigation Sidebar (3 Cols on Desktop) */}
          <div className="hidden lg:block lg:col-span-3 bg-white p-3 rounded-2xl border border-pink-100 shadow-2xs space-y-1 sticky top-20">
            <span className="text-[11px] font-bold text-slate-600 px-3 py-1.5 block">
              {isAr ? 'بيانات صفحتك' : 'Page Workspace'}
            </span>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const IconComp = item.icon;
                const isActive = activeTab === item.id;
                const isLogout = item.id === 'logout';

                if (isLogout) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (onLogout) onLogout();
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-between cursor-pointer group text-rose-600 hover:bg-rose-50 mt-3 border-t border-slate-100 pt-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <IconComp className="w-4 h-4 shrink-0 text-rose-600" />
                        <span>{isAr ? item.labelAr : item.labelEn}</span>
                      </div>
                    </button>
                  );
                }

                const tabHref = buildTabUrl(item.id);
                return (
                  <div
                    key={item.id}
                    className={`w-full rounded-xl transition flex items-center group ${
                      isActive
                        ? 'bg-pink-50 text-pink-700 border border-pink-200 shadow-2xs'
                        : 'text-slate-600 hover:bg-pink-50/40 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <a
                      href={tabHref}
                      target={navOpenMode === 'new_tab' ? '_blank' : undefined}
                      rel={navOpenMode === 'new_tab' ? 'noopener noreferrer' : undefined}
                      onClick={(e) => {
                        handleSmartTabLinkClick(e, item.id, navOpenMode, () => {
                          setActiveTab(item.id);
                        });
                      }}
                      className="flex-1 min-w-0 px-3.5 py-2.5 font-bold text-xs flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <IconComp className={`w-4 h-4 shrink-0 ${isActive ? 'text-pink-600' : 'text-slate-500 group-hover:text-slate-800'}`} />
                        <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
                      </div>

                      {item.badge && (
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white shrink-0 ${item.badgeColor || 'bg-pink-600'}`}>
                          {item.badge}
                        </span>
                      )}
                    </a>
                    {!isDemoMode && navOpenMode === 'same_tab' && (
                      <a
                        href={tabHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={isAr ? 'فتح القسم في تبويب جديد' : 'Open section in new tab'}
                        aria-label={isAr ? `فتح ${item.labelAr} في تبويب جديد` : `Open ${item.labelEn} in new tab`}
                        className="p-1.5 me-1.5 rounded-lg text-slate-500 hover:text-pink-600 hover:bg-white/80 opacity-0 group-hover:opacity-100 focus:opacity-100 transition shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Content Area (9 Cols) */}
          <div className="lg:col-span-9 space-y-6">

          {!isDashboardTabEnabled(activeTab) && (
            <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-black text-slate-900">
                  {isAr ? 'هذه الوحدة غير مفعّلة في باقتك الحالية' : 'This Module Is Not Enabled on Your Plan'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {isAr
                    ? 'تم تعطيل هذه الميزة ضمن إعدادات الباقة أو الحساب. يمكنك ترقية اشتراكك أو العودة لصفحتك الرئيسية.'
                    : 'This feature is disabled by current plan feature flags. Upgrade your plan or return to overview.'}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => navigateToTab('billing')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-bold cursor-pointer transition shadow-sm"
                >
                  {isAr ? 'ترقية الباقة' : 'Upgrade Plan'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToTab('overview')}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'العودة للرئيسية' : 'Back to Overview'}
                </button>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 1: لوحة التحكم (الملف الشخصي + الروابط الذكية + بطاقة الاتصال) + المحاكي
              ========================================================================= */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column (7 Cols): The 3 Unified Sub-sections */}
              <div className="lg:col-span-7 space-y-6">

                {/* Compact Page URL Quick Bar */}
                <PageUrlQuickBar
                  slug={tenant.slug}
                  displayName={tenant.displayName}
                  lang={lang}
                  onToast={(msg) => showToast(msg)}
                />
                
                {/* Quick Section Jump Strip (All 3 sections live on the same page below) */}
                <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center gap-1.5 text-xs font-bold">
                  <span className="px-2.5 py-1 text-[11px] text-slate-600 font-bold">
                    {isAr ? 'في نفس الصفحة:' : 'On This Page:'}
                  </span>
                  <a
                    href="#overview-links"
                    className="px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'الروابط الذكية' : 'Smart Links'}</span>
                  </a>
                  <a
                    href="#overview-profile"
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <User className="w-3.5 h-3.5 text-pink-600 shrink-0" />
                    <span>{isAr ? 'الملف الشخصي' : 'Profile'}</span>
                  </a>
                  <a
                    href="#overview-contact"
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 transition flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{isAr ? 'بطاقة الاتصال' : 'vCard 3.0'}</span>
                  </a>
                </div>

                {/* Section 1: Smart Links */}
                <div id="overview-links" className="scroll-mt-24 space-y-4">
                    {/* Magic Wand URL Box */}
                    <div className="bg-white p-4 rounded-3xl border border-pink-100 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-pink-600 to-orange-500 text-white flex items-center justify-center shadow-sm">
                            <Wand2 className="w-4 h-4" />
                          </div>
                          <div>
                            <h3 className="text-xs font-bold text-slate-900">
                              {isAr ? 'إضافة رابط بالعصا السحرية' : 'Magic Wand Link Generator'}
                            </h3>
                            <p className="text-[11px] text-slate-600">
                              {isAr ? 'الصق أي رابط (واتساب، إنستغرام، يوتيوب، تيك توك) وسيتعرف عليه النظام فوراً' : 'Paste any link & we detect the platform, title & icon instantly'}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="url"
                          dir="ltr"
                          placeholder={isAr ? "الصق الرابط هنا (مثال: https://instagram.com/alaareklam)..." : "Paste URL here..."}
                          value={newLinkUrl}
                          onChange={(e) => setNewLinkUrl(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddLinkWithMagicWand()}
                          className="flex-1 py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-pink-500 focus:bg-white text-start"
                        />
                        <button
                          onClick={handleAddLinkWithMagicWand}
                          disabled={!newLinkUrl.trim()}
                          className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 disabled:opacity-40 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Plus className="w-4 h-4" />
                          <span>{isAr ? 'إضافة ذكية' : 'Add Link'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Links List with Brand Icons */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-700 px-1">
                        <span className="tabular-nums">{isAr ? `الروابط الحالية (${tenant.links.length})` : `Active Links (${tenant.links.length})`}</span>
                        <span className="text-[11px] text-slate-600">{isAr ? 'اسحب أو رتّب بالأزرار' : 'Order by buttons'}</span>
                      </div>

                      {tenant.links.map((link, idx) => (
                        <div
                          key={link.id}
                          className={`p-3.5 rounded-2xl bg-white border transition shadow-xs flex items-center gap-3 ${
                            link.isActive ? 'border-slate-200' : 'border-slate-200/50 opacity-60 bg-slate-50'
                          } ${link.isPinned ? 'ring-2 ring-pink-400/50 bg-pink-50/20' : ''}`}
                        >
                          {/* Up/Down buttons */}
                          <div className="flex flex-col gap-1 text-slate-400">
                            <button
                              onClick={() => moveLink(idx, 'up')}
                              disabled={idx === 0}
                              className="hover:text-pink-600 disabled:opacity-20 cursor-pointer"
                              title="Move Up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => moveLink(idx, 'down')}
                              disabled={idx === tenant.links.length - 1}
                              className="hover:text-pink-600 disabled:opacity-20 cursor-pointer"
                              title="Move Down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Official Brand Icon */}
                          <div 
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                            style={{ backgroundColor: link.color }}
                          >
                            <BrandIcon platform={link.platformKey} className="w-5 h-5 text-white" />
                          </div>

                          {/* Details input */}
                          <div className="flex-1 space-y-1">
                            <input
                              type="text"
                              value={link.title}
                              onChange={(e) => updateLinkField(link.id, 'title', e.target.value)}
                              className="w-full text-xs font-bold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-pink-500 focus:outline-none transition"
                            />
                            <input
                              type="text"
                              value={link.url}
                              onChange={(e) => updateLinkField(link.id, 'url', e.target.value)}
                              onBlur={(e) => {
                                const cleaned = sanitizeHref(e.target.value, true);
                                if (cleaned !== '#' && cleaned !== e.target.value) {
                                  updateLinkField(link.id, 'url', cleaned);
                                }
                              }}
                              className="w-full text-[11px] text-slate-500 font-mono bg-transparent border-b border-transparent hover:border-slate-300 focus:border-pink-500 focus:outline-none transition truncate"
                            />
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => toggleLinkPinned(link.id)}
                              className={`p-1.5 rounded-lg transition cursor-pointer ${
                                link.isPinned ? 'text-amber-500 bg-amber-50' : 'text-slate-300 hover:text-amber-500'
                              }`}
                              title={isAr ? 'تثبيت في الأعلى' : 'Pin link'}
                            >
                              <Star className="w-3.5 h-3.5 fill-current" />
                            </button>

                            <button
                              onClick={() => toggleLinkActive(link.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition cursor-pointer"
                              title={link.isActive ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'إظهار' : 'Show')}
                            >
                              {link.isActive ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                            </button>

                            <button
                              onClick={() => deleteLink(link.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              title={isAr ? 'حذف الرابط' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                </div>

                {/* Section 2: Profile Customization */}
                <div id="overview-profile" className="scroll-mt-24 bg-white p-5 rounded-3xl border border-pink-100 shadow-2xs space-y-4 text-start">
                  <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <User className="w-4 h-4 text-pink-600 shrink-0" />
                    <span>{isAr ? 'الملف الشخصي' : 'Profile Settings'}</span>
                  </h3>
                    
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">الاسم التجاري أو الشخصي</label>
                        <input
                          type="text"
                          value={tenant.displayName}
                          onChange={(e) => setTenant(prev => ({ ...prev, displayName: e.target.value }))}
                          className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">النبذة التعريفية السريعة (Tagline)</label>
                        <input
                          type="text"
                          value={tenant.tagline || ''}
                          onChange={(e) => setTenant(prev => ({ ...prev, tagline: e.target.value }))}
                          placeholder="مثال: خبير التصوير وصناعة المحتوى الرقمي"
                          className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 block mb-1">الوصف الكامل (Bio)</label>
                        <textarea
                          rows={2}
                          value={tenant.bio}
                          onChange={(e) => setTenant(prev => ({ ...prev, bio: e.target.value }))}
                          className="w-full py-2.5 px-3.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-pink-500 focus:bg-white"
                        />
                      </div>

                      {/* Media Uploads Section FIRST: Avatar & Cover Only */}
                      <div className="pt-3 border-t border-slate-100 space-y-3">
                        <span className="text-xs font-bold text-slate-900 block">
                          {isAr ? 'رفع صور الصفحة (صورة شخصية + صورة الملف/الغلاف فقط)' : 'Profile Media (Avatar & Cover Photo Only)'}
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {/* 1. Upload Avatar */}
                          <label className="p-3.5 rounded-2xl border-2 border-dashed border-pink-200 hover:border-pink-400 bg-pink-50/40 hover:bg-pink-50 transition flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center group">
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'avatar')}
                            />
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-pink-600 to-orange-500 text-white flex items-center justify-center shadow-2xs group-hover:scale-110 transition-transform">
                              <ImageIcon className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] font-bold text-slate-800">{isAr ? 'رفع صورة شخصية' : 'Upload Avatar'}</span>
                            <span className="text-[9px] text-slate-600">JPG / PNG / WebP</span>
                          </label>

                          {/* 2. Upload Cover Image */}
                          <label className="p-3.5 rounded-2xl border-2 border-dashed border-slate-300 hover:border-slate-400 bg-slate-50 hover:bg-slate-100/70 transition flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center group">
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              className="hidden"
                              onChange={(e) => handleFileUpload(e, 'cover')}
                            />
                            <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-2xs group-hover:scale-110 transition-transform">
                              <Upload className="w-4 h-4" />
                            </div>
                            <span className="text-[11px] font-bold text-slate-800">{isAr ? 'رفع صورة الغلاف (الملف)' : 'Upload Cover'}</span>
                            <span className="text-[9px] text-slate-600">JPG / PNG / WebP (5MB)</span>
                          </label>
                        </div>

                        {/* Image URL Inputs placed BELOW Upload Dropzones */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-bold text-slate-700">رابط الصورة الرمزية (Avatar)</label>
                              {tenant.avatarUrl.startsWith('data:image/') && (
                                <button
                                  type="button"
                                  onClick={() => setTenant(prev => ({ ...prev, avatarUrl: '' }))}
                                  className="text-[10px] font-bold text-pink-600 hover:underline cursor-pointer"
                                >
                                  {isAr ? 'إزالة الصورة المرفوعة' : 'Clear uploaded'}
                                </button>
                              )}
                            </div>
                            <input
                              type="url"
                              dir="ltr"
                              value={tenant.avatarUrl.startsWith('data:image/') ? '' : tenant.avatarUrl}
                              placeholder={
                                tenant.avatarUrl.startsWith('data:image/')
                                  ? (isAr ? 'تم اختيار صورة مرفوعة من جهازك (ستُحفظ سحابياً)' : 'Uploaded image ready (cloud save)')
                                  : 'https://example.com/avatar.jpg'
                              }
                              onChange={(e) => setTenant(prev => ({ ...prev, avatarUrl: e.target.value }))}
                              className="w-full py-2 px-3 text-[11px] font-mono rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-pink-500 text-start"
                            />
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-bold text-slate-700">رابط صورة الغلاف (Cover)</label>
                              {tenant.coverUrl.startsWith('data:image/') && (
                                <button
                                  type="button"
                                  onClick={() => setTenant(prev => ({ ...prev, coverUrl: '' }))}
                                  className="text-[10px] font-bold text-pink-600 hover:underline cursor-pointer"
                                >
                                  {isAr ? 'إزالة الغلاف المرفوع' : 'Clear uploaded'}
                                </button>
                              )}
                            </div>
                            <input
                              type="url"
                              dir="ltr"
                              value={tenant.coverUrl.startsWith('data:image/') ? '' : tenant.coverUrl}
                              placeholder={
                                tenant.coverUrl.startsWith('data:image/')
                                  ? (isAr ? 'تم اختيار غلاف مرفوع من جهازك (سيُحفظ سحابياً)' : 'Uploaded cover ready (cloud save)')
                                  : 'https://example.com/cover.jpg'
                              }
                              onChange={(e) => setTenant(prev => ({ ...prev, coverUrl: e.target.value }))}
                              className="w-full py-2 px-3 text-[11px] font-mono rounded-xl bg-slate-50 border border-slate-200 text-slate-700 focus:outline-none focus:border-pink-500 text-start"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Interactive Micro-Animations Toggle */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-pink-600 to-orange-500 text-white flex items-center justify-center">
                            <Sparkles className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-900">{isAr ? 'تأثيرات الحركة التفاعلية (Micro-Animations)' : 'Interactive Animations'}</h4>
                            <p className="text-[10px] text-slate-600">{isAr ? 'نبض الأزرار، الإضاءة المتدرجة، وحركات اللمس السلسة' : 'Button pulse, glowing aura & spring touches'}</p>
                          </div>
                        </div>

                        <input
                          type="checkbox"
                          checked={tenant.enableAnimations !== false}
                          onChange={(e) => {
                            setTenant(prev => ({ ...prev, enableAnimations: e.target.checked }));
                            showToast();
                          }}
                          className="w-5 h-5 accent-pink-600 rounded cursor-pointer"
                        />
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={showToast}
                          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-bold transition cursor-pointer shadow-sm"
                        >
                          {isAr ? 'حفظ وتطبيق بيانات الملف فوراً' : 'Save Profile Changes'}
                        </button>
                      </div>
                  </div>
                </div>

                {/* Section 3: Contact Card (vCard 3.0) — Synced with Profile */}
                <div id="overview-contact" className="scroll-mt-24 bg-white p-5 rounded-3xl border border-slate-200 shadow-2xs space-y-4 text-start">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{isAr ? 'بطاقة الاتصال الذكية (vCard 3.0)' : 'Contact Card (vCard 3.0)'}</span>
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                      {isAr ? 'متزامنة تلقائياً مع الملف الشخصي' : 'Auto-synced with Profile'}
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      {isAr ? 'رقم واتساب المباشر' : 'WhatsApp Number'}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={tenant.contactInfo.whatsapp}
                      onChange={(e) => setTenant(prev => ({
                        ...prev,
                        contactInfo: {
                          ...prev.contactInfo,
                          whatsapp: e.target.value,
                          phone: e.target.value,
                        }
                      }))}
                      placeholder="+90 500 000 0000"
                      className="w-full py-2.5 px-3.5 text-xs font-mono rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-pink-500 text-start"
                    />
                  </div>

                  {/* Read-only synced preview of the Profile details embedded in vCard 3.0 */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2 text-[11px]">
                    <div className="font-bold text-slate-700">
                      {isAr ? 'البيانات المضمّنة في بطاقة الاتصال (من الملف الشخصي):' : 'Synced vCard Fields:'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                      <div className="truncate">
                        <span className="font-bold text-slate-800">{isAr ? 'الاسم: ' : 'Name: '}</span>
                        {tenant.displayName || '—'}
                      </div>
                      <div className="truncate">
                        <span className="font-bold text-slate-800">{isAr ? 'الوصف: ' : 'Title: '}</span>
                        {tenant.tagline || tenant.bio || '—'}
                      </div>
                      <div className="truncate" dir="ltr">
                        <span className="font-bold text-slate-800">{isAr ? 'واتساب: ' : 'WhatsApp: '}</span>
                        {tenant.contactInfo.whatsapp || '—'}
                      </div>
                      <div className="truncate" dir="ltr">
                        <span className="font-bold text-slate-800">{isAr ? 'البريد: ' : 'Email: '}</span>
                        {tenant.contactInfo.email || tenant.ownerEmail || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-xs text-emerald-900">ميزة حفظ جهة الاتصال بنقرة واحدة</h4>
                      <p className="text-[11px] text-emerald-700">تحفظ اسمك ووصفك ورقم الواتساب والبريد ورابط صفحتك في هاتف الزائر مباشرة.</p>
                    </div>
                    <button
                      onClick={() => downloadVCard(tenant)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>تحميل البطاقة</span>
                    </button>
                  </div>
                </div>

                {/* Dismissible Platform Rating / Review Prompt (placed after save options) */}
                <FeedbackPromptBanner
                  tenantId={tenant.id}
                  lang={lang}
                  onToast={(msg) => showToast(msg)}
                />

              </div>

              {/* Right Column (5 Cols): Live Synced Mobile Mockup */}
              <div className="lg:col-span-5 sticky top-24">
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                  
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 px-1">
                    <span className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-pink-600" />
                      <span>{isAr ? 'المعاينة المباشرة (تحديث فوري)' : 'Live Mobile Mockup'}</span>
                    </span>
                    <a
                      href={getPublicProfileUrl(tenant.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-600 hover:underline text-[11px] flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>{isAr ? 'شاشة كاملة (تبويب جديد)' : 'Full Screen (New Tab)'}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>

                  {/* Simulated Phone Frame (Overview Tab) */}
                  <MobilePreviewMockup
                    tenant={tenant}
                    lang={lang}
                    platformTemplates={platformTemplates}
                    enableNicheWidgets={featureFlags.nicheWidgets}
                  />

                </div>
              </div>

            </div>
          )}



          {/* =========================================================================
              TAB 3: القوالب والتصاميم (مع المعاينة المباشرة والحفظ الفوري)
              ========================================================================= */}
          {activeTab === 'themes' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column (7 Cols): Ordered Templates, Layouts, Fonts, Colors, Custom Builder & Design Service Card */}
              <div className="lg:col-span-7 space-y-6 text-start">

                <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">

                  {/* Undo & Upgrade Notices */}
                  {previousThemeSnapshot && (
                    <div className="p-3 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-3 text-xs">
                      <span className="font-bold">
                        {isAr ? 'تم تطبيق النمط الجديد على المعاينة — يمكنك التراجع في أي لحظة:' : 'New template applied — revert anytime:'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTenant(previousThemeSnapshot);
                          setPreviousThemeSnapshot(null);
                          showToast(isAr ? 'تم التراجع واستعادة التصميم السابق!' : 'Reverted to previous template!');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تراجع' : 'Undo'}</span>
                      </button>
                    </div>
                  )}

                  {upgradeTemplateNotice && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
                      <div className="flex items-center gap-2 font-bold">
                        <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>{upgradeTemplateNotice}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('billing')}
                        className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white font-bold cursor-pointer shrink-0 shadow-xs"
                      >
                        {isAr ? 'ترقية الباقة الآن' : 'Upgrade Plan'}
                      </button>
                    </div>
                  )}

                  {/* 1. اختر قالب */}
                  <ErrorBoundary>
                    <Suspense fallback={<div className="h-48 rounded-2xl bg-slate-100 animate-pulse" />}>
                      <TemplatePickerGrid
                        templates={platformTemplates}
                        activeTemplateKey={tenant.templateId || tenant.businessActivity}
                        isFreePlan={isFreePlan}
                        isMasterBypass={isMasterBypass}
                        categoryFilter={nicheCategoryFilter}
                        onCategoryChange={setNicheCategoryFilter}
                        lang={lang}
                        onSelectStyleOnly={(tmpl) => {
                          setUpgradeTemplateNotice(null);
                          setPreviousThemeSnapshot(tenant);
                          setTenant((prev) => ({
                            ...prev,
                            templateId: tmpl.id,
                            businessActivity: tmpl.id as any,
                            themeId: tmpl.themeId,
                            layoutStyle: tmpl.layoutStyle,
                            customTheme: tmpl.accentColor ? { accentColor: tmpl.accentColor } : undefined,
                          }));
                          showToast(
                            isAr
                              ? `تم تبديل الشكل إلى قالب "${tmpl.titleAr}" مع الحفاظ على روابطك!`
                              : `Switched look to ${tmpl.titleEn}!`
                          );
                        }}
                        onCloneFullTemplate={(tmpl) => {
                          setUpgradeTemplateNotice(null);
                          setPreviousThemeSnapshot(tenant);
                          setTenant((prev) => ({
                            ...prev,
                            templateId: tmpl.id,
                            businessActivity: tmpl.id as any,
                            displayName: tmpl.sampleName,
                            tagline: tmpl.sampleTagline,
                            bio: tmpl.sampleBio,
                            avatarUrl: tmpl.sampleAvatar,
                            coverUrl: tmpl.sampleCover,
                            themeId: tmpl.themeId,
                            layoutStyle: tmpl.layoutStyle,
                            links: tmpl.sampleLinks,
                            customTheme: tmpl.accentColor ? { accentColor: tmpl.accentColor } : undefined,
                          }));
                          showToast(
                            isAr
                              ? `تم استيراد بيانات قالب ${tmpl.titleAr} كاملة!`
                              : `Imported full template!`
                          );
                        }}
                        onLockedClick={(tmpl) => {
                          const freeCount = platformTemplates.filter((t, i) =>
                            isTemplateFreeForPlan(t.id, i, t.isFree)
                          ).length;
                          setUpgradeTemplateNotice(
                            isAr
                              ? `النمط "${tmpl.titleAr}" متاح لمشتركي الباقات المدفوعة (Starter / PRO / Enterprise). في الباقة المجانية يتاح ${freeCount} أنماط مجانية.`
                              : `"${tmpl.titleEn}" requires a paid plan. Upgrade to unlock all ${platformTemplates.length} niche templates.`
                          );
                        }}
                        onCustomDesignClick={() => {
                          const el = document.getElementById('custom-theme-builder');
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        onSave={() => showToast(isAr ? 'تم حفظ القالب والتغييرات بنجاح!' : 'Template saved!')}
                      />
                    </Suspense>
                  </ErrorBoundary>

                  {/* 2. هياكل العرض المتاحة (11 هيكل) */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <span className="text-xs font-extrabold text-slate-900 block">
                      {isAr ? `2. هياكل العرض المتاحة (${ALL_LAYOUT_STYLES.length} هيكل):` : `2. Layout Modes (${ALL_LAYOUT_STYLES.length}):`}
                    </span>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {ALL_LAYOUT_STYLES.map((lay) => {
                        const isCurrent = tenant.layoutStyle === lay.id;
                        return (
                          <button
                            key={lay.id}
                            type="button"
                            onClick={() => {
                              setPreviousThemeSnapshot(tenant);
                              setTenant((prev) => ({ ...prev, layoutStyle: lay.id as LayoutStyle }));
                              showToast(isAr ? `تم تفعيل هيكل: ${lay.labelAr}` : `Layout: ${lay.labelEn}`);
                            }}
                            className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                              isCurrent
                                ? 'border-pink-600 bg-pink-50 text-pink-700 font-bold ring-1 ring-pink-600'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-pink-300'
                            }`}
                          >
                            <span className="text-xs block font-bold">{isAr ? lay.labelAr : lay.labelEn}</span>
                            <span className="text-[9px] text-slate-600 block">{isAr ? lay.descAr : lay.descEn}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* هياكل وتصاميم جاهزة + تخصيص ألوان كامل */}
                  <div className="pt-5 border-t border-slate-200 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 rtl:leading-[1.4]">
                          {isAr ? 'هياكل وتصاميم جاهزة + تخصيص ألوان كامل' : 'Ready Layouts + Full Color Customization'}
                        </h2>
                        <p className="text-xs text-slate-600">
                          {isAr
                            ? 'اختر الخط أو الستايل اللوني، وشاهد التغيير فوراً في شاشة الجوال المباشرة'
                            : 'Choose fonts or color styles and preview live on the phone mockup'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={showToast}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0 active:scale-95 shadow-xs"
                      >
                        <Check className="w-4 h-4" />
                        <span>{isAr ? 'حفظ القالب' : 'Save Theme'}</span>
                      </button>
                    </div>

                    {/* Quick Dark Theme Swatch Selector */}
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-5 shadow-lg space-y-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                          <Palette className="w-4 h-4 text-amber-400" />
                        </div>
                        <div>
                          <h3 className="text-xs sm:text-sm font-black text-white leading-tight">
                            {isAr ? 'المظهر والستايل السريع' : 'Quick Theme Switcher'}
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            {isAr ? 'اضغط لتطبيقه فوراً على معاينة الجوال' : 'Click to apply instantly'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {[
                          {
                            key: 'luxury-gold',
                            labelAr: 'داكن فاخر (Luxe)',
                            labelEn: 'Luxury Dark',
                            bg: 'linear-gradient(135deg, #090d16 0%, #111827 100%)',
                            textClass: 'text-amber-300',
                            borderClass: 'border-slate-700',
                            apply: () => ({ themeId: 'luxury-gold', customTheme: undefined }),
                            isActive: tenant.themeId === 'luxury-gold' && !tenant.customTheme,
                          },
                          {
                            key: 'creative-creator',
                            labelAr: 'غروب ذهبي',
                            labelEn: 'Golden Sunset',
                            bg: 'linear-gradient(135deg, #6b21a8 0%, #9a3412 100%)',
                            textClass: 'text-white',
                            borderClass: 'border-purple-500/40',
                            apply: () => ({ themeId: 'creative-creator', customTheme: undefined }),
                            isActive: tenant.themeId === 'creative-creator' && !tenant.customTheme,
                          },
                          {
                            key: 'emerald-luxury',
                            labelAr: 'زمردي راقي',
                            labelEn: 'Emerald Luxe',
                            bg: 'linear-gradient(135deg, #06281e 0%, #064e3b 100%)',
                            textClass: 'text-emerald-200',
                            borderClass: 'border-emerald-700/60',
                            apply: () => ({
                              themeId: 'luxury-gold',
                              customTheme: {
                                background: 'linear-gradient(135deg, #06281e 0%, #064e3b 100%)',
                                cardBg: 'rgba(16, 185, 129, 0.14)',
                                cardBorder: 'rgba(52, 211, 153, 0.35)',
                                cardHover: 'rgba(16, 185, 129, 0.24)',
                                textColor: '#ffffff',
                                subtextColor: '#a7f3d0',
                                accentColor: '#34d399',
                                buttonRadius: 'rounded-full' as const,
                                glassBlur: true,
                              },
                            }),
                            isActive:
                              !!tenant.customTheme?.background &&
                              tenant.customTheme.background.includes('#064e3b'),
                          },
                          {
                            key: 'agency-pro',
                            labelAr: 'سايبر بنفسجي',
                            labelEn: 'Cyber Purple',
                            bg: 'linear-gradient(135deg, #3b0764 0%, #581c87 100%)',
                            textClass: 'text-fuchsia-100',
                            borderClass: 'border-fuchsia-600/40',
                            apply: () => ({ themeId: 'agency-pro', customTheme: undefined }),
                            isActive: tenant.themeId === 'agency-pro' && !tenant.customTheme,
                          },
                          {
                            key: 'minimal-white',
                            labelAr: 'أبيض ناصع',
                            labelEn: 'Pure White',
                            bg: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)',
                            textClass: 'text-slate-900',
                            borderClass: 'border-slate-300',
                            apply: () => ({ themeId: 'minimal-white', customTheme: undefined }),
                            isActive: tenant.themeId === 'minimal-white' && !tenant.customTheme,
                          },
                          {
                            key: 'elegant-business',
                            labelAr: 'أعمال أنيق',
                            labelEn: 'Elegant Slate',
                            bg: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)',
                            textClass: 'text-slate-100',
                            borderClass: 'border-slate-600',
                            apply: () => ({ themeId: 'elegant-business', customTheme: undefined }),
                            isActive: tenant.themeId === 'elegant-business' && !tenant.customTheme,
                          },
                        ].map((swatch) => (
                          <button
                            key={swatch.key}
                            type="button"
                            onClick={() => {
                              setPreviousThemeSnapshot(tenant);
                              setTenant((prev) => ({ ...prev, ...swatch.apply() }));
                              showToast(
                                isAr
                                  ? `تم تطبيق ثيم: ${swatch.labelAr}`
                                  : `Theme applied: ${swatch.labelEn}`
                              );
                            }}
                            style={{ background: swatch.bg }}
                            className={`relative h-12 px-3 rounded-xl border font-extrabold text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-sm active:scale-95 ${
                              swatch.textClass
                            } ${
                              swatch.isActive
                                ? 'ring-2 ring-amber-400 border-amber-400 scale-[1.01]'
                                : `${swatch.borderClass} hover:ring-1 hover:ring-white/40`
                            }`}
                          >
                            <span className="truncate">{isAr ? swatch.labelAr : swatch.labelEn}</span>
                            {swatch.isActive && (
                              <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* الخطوط والطباعة (Fonts) */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <Type className="w-4 h-4 text-slate-700" />
                      <span className="text-xs font-extrabold text-slate-900">
                        {isAr ? 'الخطوط والطباعة (Fonts):' : 'Typography Fonts:'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {FONT_PICKER_OPTIONS.map((fontOpt) => {
                        const isSelected = (tenant.fontFamily || 'cairo') === fontOpt.id;
                        return (
                          <button
                            key={fontOpt.id}
                            type="button"
                            onClick={() => {
                              setPreviousThemeSnapshot(tenant);
                              setTenant((prev) => ({ ...prev, fontFamily: fontOpt.id }));
                              showToast(isAr ? `تم تطبيق خط ${fontOpt.labelAr}` : `Font: ${fontOpt.labelEn}`);
                            }}
                            className={`p-3 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              isSelected
                                ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                                : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-pink-300'
                            }`}
                            style={{ fontFamily: resolveFontFamilyCss(fontOpt.id) }}
                          >
                            <span className="text-xl font-bold leading-none">Aa</span>
                            <span className={`text-[10px] font-bold ${isSelected ? 'text-zinc-300' : 'text-slate-500'}`}>
                              {isAr ? fontOpt.labelAr : fontOpt.labelEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. الأنماط والألوان العالمية (20 ستايل ملون) */}
                  <div className="space-y-3 pt-4 border-t border-slate-100">
                    <span className="text-xs font-extrabold text-slate-900 block">
                      {isAr
                        ? '3. الأنماط والألوان العالمية (20 ستايل ملون - اضغط وشاهد التحديث المباشر):'
                        : '3. Global Color Themes (20 Styles):'}
                    </span>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {THEMES_LIST.map((th) => {
                        const isSelected = tenant.themeId === th.id && !tenant.customTheme;
                        return (
                          <div
                            key={th.id}
                            onClick={() => {
                              setTenant(prev => ({ ...prev, themeId: th.id, customTheme: undefined }));
                              showToast();
                            }}
                            className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                              isSelected
                                ? 'border-pink-500 bg-pink-50/60 shadow-md ring-2 ring-pink-500'
                                : 'border-slate-200 bg-white hover:border-pink-300'
                            }`}
                          >
                            <div 
                              className="w-full h-12 rounded-xl mb-2 shadow-inner border border-black/10 transition-transform group-hover:scale-105" 
                              style={{ background: th.background }} 
                            />
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-800 truncate max-w-[100px]">{th.nameAr}</span>
                              {isSelected && <span className="text-[10px] text-pink-600 font-black">✓ مفعّل</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. محرر الألوان والتخصيص الحر (Custom Colors & Builder) */}
                  <div id="custom-theme-builder" className="scroll-mt-24 space-y-4 pt-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-pink-500 text-white flex items-center justify-center">
                        <Wand2 className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-extrabold text-slate-900">
                        {isAr
                          ? '4. محرر الألوان والتخصيص الحر (Custom Colors & Builder):'
                          : '4. Custom Colors & Builder:'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      {/* Background Color */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">لون الخلفية</label>
                        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200">
                          <input
                            type="color"
                            value={tenant.customTheme?.background?.startsWith('#') ? tenant.customTheme.background : '#fdf2f8'}
                            onChange={(e) => {
                              setTenant(prev => ({
                                ...prev,
                                customTheme: {
                                  ...(prev.customTheme || {}),
                                  background: e.target.value
                                }
                              }));
                            }}
                            className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0"
                          />
                          <span className="text-[10px] font-mono text-slate-500">اختر لون</span>
                        </div>
                      </div>

                      {/* Card Background Color */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">لون البطاقات</label>
                        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200">
                          <input
                            type="color"
                            value={tenant.customTheme?.cardBg?.startsWith('#') ? tenant.customTheme.cardBg : '#ffffff'}
                            onChange={(e) => {
                              setTenant(prev => ({
                                ...prev,
                                customTheme: {
                                  ...(prev.customTheme || {}),
                                  cardBg: e.target.value
                                }
                              }));
                            }}
                            className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0"
                          />
                          <span className="text-[10px] font-mono text-slate-500">لون الكروت</span>
                        </div>
                      </div>

                      {/* Text Color */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">لون النصوص</label>
                        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200">
                          <input
                            type="color"
                            value={tenant.customTheme?.textColor || '#0f172a'}
                            onChange={(e) => {
                              setTenant(prev => ({
                                ...prev,
                                customTheme: {
                                  ...(prev.customTheme || {}),
                                  textColor: e.target.value
                                }
                              }));
                            }}
                            className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0"
                          />
                          <span className="text-[10px] font-mono text-slate-500">لون الخط</span>
                        </div>
                      </div>

                      {/* Accent Glow Color */}
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700 block">لون التمييز والتوهج</label>
                        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200">
                          <input
                            type="color"
                            value={tenant.customTheme?.accentColor || '#ec4899'}
                            onChange={(e) => {
                              setTenant(prev => ({
                                ...prev,
                                customTheme: {
                                  ...(prev.customTheme || {}),
                                  accentColor: e.target.value
                                }
                              }));
                            }}
                            className="w-7 h-7 rounded-lg cursor-pointer border-0 p-0"
                          />
                          <span className="text-[10px] font-mono text-slate-500">Glow Color</span>
                        </div>
                      </div>
                    </div>

                    {/* Corner Radius Controls */}
                    <div className="space-y-1.5 pt-2">
                      <label className="text-[11px] font-bold text-slate-700 block">استدارة حواف الأزرار والبطاقات (Radius):</label>
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        {[
                          { id: 'rounded-xl', label: 'مستدير خفيف' },
                          { id: 'rounded-2xl', label: 'مستدير كبير' },
                          { id: 'rounded-full', label: 'كبسولة كاملة' },
                          { id: 'rounded-none', label: 'مربّع حاد' }
                        ].map((rad) => (
                          <button
                            key={rad.id}
                            type="button"
                            onClick={() => {
                              setTenant(prev => ({
                                ...prev,
                                customTheme: {
                                  ...(prev.customTheme || {}),
                                  buttonRadius: rad.id as any
                                }
                              }));
                            }}
                            className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold transition cursor-pointer ${
                              (tenant.customTheme?.buttonRadius || 'rounded-2xl') === rad.id
                                ? 'bg-pink-600 text-white border-pink-600 shadow-2xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {rad.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Save All Custom Colors Button */}
                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={showToast}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white font-bold text-xs transition cursor-pointer shadow-xs"
                      >
                        {isAr ? 'حفظ الألوان والتنسيقات المخصصة' : 'Save Custom Colors & Styling'}
                      </button>
                    </div>
                  </div>

                </div>

                {/* Custom Design Service Promo Card placed at bottom */}
                <CustomDesignPromoCard
                  lang={lang}
                  onGoToBilling={() => setActiveTab('billing')}
                />

              </div>

              {/* Right Column (5 Cols): Live Mobile Preview in Themes Tab */}
              <div className="lg:col-span-5 sticky top-24">
                <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                  
                  <div className="flex items-center justify-between text-xs font-bold text-slate-700 px-1">
                    <span className="flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-pink-600" />
                      <span>{isAr ? 'المعاينة المباشرة (تحديث فوري)' : 'Live Theme Mockup'}</span>
                    </span>
                    <a
                      href={getPublicProfileUrl(tenant.slug)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-pink-600 hover:underline text-[11px] flex items-center gap-1 whitespace-nowrap"
                    >
                      <span>{isAr ? 'شاشة كاملة (تبويب جديد)' : 'Full Screen (New Tab)'}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>

                  {/* Simulated Phone Frame (Themes Tab) */}
                  <MobilePreviewMockup
                    tenant={tenant}
                    lang={lang}
                    platformTemplates={platformTemplates}
                    enableNicheWidgets={featureFlags.nicheWidgets}
                  />

                </div>
              </div>

            </div>
          )}

          {/* =========================================================================
              TAB 4: تصميم رمز QR (QR Studio with exact requested pricing & controls)
              ========================================================================= */}
          {isDashboardTabEnabled('qr_studio') && activeTab === 'qr_studio' && (
            <div className="space-y-5">
              {/* Direct Ready-to-Use QR Code Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-center space-y-5 text-white shadow-lg">
                <div className="space-y-2 border-b border-slate-800 pb-4 max-w-xl mx-auto">
                  <h2 className="text-lg sm:text-xl font-black flex items-center justify-center gap-2 text-white">
                    <QrCode className="w-5 h-5 text-amber-400 shrink-0" />
                    <span>{isAr ? 'رمز QR والمشاركة الفورية' : 'Instant QR Code & Direct Share'}</span>
                  </h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {isAr
                      ? 'قم بتنزيل رمز QR وتطبيقه على المطبوعات أو البطاقات للوصول المباشر لصفحتك.'
                      : 'Download your ready-to-scan QR code for print materials, cards, and instant sharing.'}
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center gap-4">
                  {qrStudioUrl ? (
                    <div
                      className="p-4 rounded-2xl shadow-xl inline-block border border-white/10"
                      style={{ backgroundColor: qrBgColor || '#ffffff' }}
                    >
                      <img
                        src={qrStudioUrl}
                        alt="QR Code Preview"
                        loading="lazy"
                        decoding="async"
                        className="w-52 h-52 sm:w-56 sm:h-56 mx-auto rounded-lg object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-56 h-56 bg-slate-800 rounded-2xl border border-slate-700 flex items-center justify-center mx-auto text-slate-400 text-xs font-bold">
                      {isAr ? 'جاري التوليد...' : 'Generating...'}
                    </div>
                  )}

                  <p className="text-[11px] font-mono text-slate-400 max-w-full truncate px-4" dir="ltr">
                    {getPublicProfileUrl(tenant.slug)}
                  </p>

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadQr}
                      className="px-6 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>{isAr ? 'تحميل رمز QR المباشر' : 'Download Direct QR'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-4 py-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                      <span>{copiedLink ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الرابط' : 'Copy Link')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Customizer Controls Card */}
              <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      {isAr ? 'تخصيص الصيغة والألوان والدقة' : 'Customize Format, Size & Colors'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isAr ? 'عدّل المظهر واضغط تحميل مباشرة بالأعلى.' : 'Adjust styling and download immediately above.'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">
                      {isAr ? 'صيغة التحميل' : 'File Format'}
                    </label>
                    <div className="flex gap-2">
                      {(['PNG', 'SVG'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setQrFormat(fmt)}
                          className={`flex-1 py-2 rounded-xl font-bold text-xs border transition cursor-pointer ${
                            qrFormat === fmt
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1.5">
                      {isAr ? 'دقة الحجم' : 'Resolution'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {['512px', '1024px', '2048px', '4096px'].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setQrSize(sz)}
                          className={`py-2 rounded-xl font-mono text-[11px] font-bold border transition cursor-pointer ${
                            qrSize === sz
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">
                        {isAr ? 'لون الرمز' : 'QR Color'}
                      </label>
                      <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                        <input
                          type="color"
                          value={qrFgColor}
                          onChange={(e) => setQrFgColor(e.target.value)}
                          className="w-6 h-6 rounded-md border-0 cursor-pointer"
                        />
                        <span className="font-mono text-[10px] text-slate-700 truncate">{qrFgColor}</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">
                        {isAr ? 'لون الخلفية' : 'Background'}
                      </label>
                      <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                        <input
                          type="color"
                          value={qrBgColor}
                          onChange={(e) => setQrBgColor(e.target.value)}
                          className="w-6 h-6 rounded-md border-0 cursor-pointer"
                        />
                        <span className="font-mono text-[10px] text-slate-700 truncate">{qrBgColor}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 2B: صندوق رسائل وطلبات وتقييمات الزبائن (Customer Inquiries Inbox)
              ========================================================================= */}
          {isDashboardTabEnabled('inquiries') && activeTab === 'inquiries' && (() => {
            const filteredInquiries = inquiries.filter((item) =>
              inquiryFilter === 'all' ? true : item.status === inquiryFilter
            );
            const newCount = inquiries.filter((i) => i.status === 'new').length;
            const reviewsList = inquiries.filter((i) => i.inquiryType === 'review' && i.rating > 0);
            const avgRating =
              reviewsList.length > 0
                ? (reviewsList.reduce((acc, r) => acc + r.rating, 0) / reviewsList.length).toFixed(1)
                : '—';

            return (
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6 text-start">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 rtl:leading-[1.4]">
                      <Inbox className="w-5 h-5 text-pink-600" />
                      <span>{isAr ? 'رسائل وطلبات وتقييمات الزبائن' : 'Customer Inquiries, Orders & Reviews'}</span>
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {isAr
                        ? 'كل رسالة أو طلب أو تقييم يرسله الزائر من صفحتك العامة يصل هنا مباشرة ومعزول لحسابك فقط'
                        : 'Messages, service requests, and reviews sent on your public bio arrive directly here'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {notificationPerm !== 'unsupported' && (
                      <button
                        type="button"
                        onClick={() => void handleRequestBrowserNotifications()}
                        className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border ${
                          notificationPerm === 'granted'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-pink-50 border-pink-200 text-pink-700 hover:bg-pink-100'
                        }`}
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>
                          {notificationPerm === 'granted'
                            ? isAr ? 'التنبيهات الفورية مفعّلة' : 'Live Alerts On'
                            : isAr ? 'تفعيل تنبيهات المتصفح' : 'Enable Alerts'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={loadingInquiries || isDemoMode}
                      onClick={() => void loadInquiries(tenant.slug)}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingInquiries ? 'animate-spin' : ''}`} />
                      <span>{isAr ? 'تحديث الصندوق' : 'Refresh Inbox'}</span>
                    </button>
                  </div>
                </div>

                {/* Summary Strip */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold text-slate-500 block">
                      {isAr ? 'إجمالي الرسائل' : 'Total Inquiries'}
                    </span>
                    <span className="text-2xl font-black text-slate-900 tabular-nums">{inquiries.length}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-pink-50/70 border border-pink-200">
                    <span className="text-[11px] font-bold text-pink-700 block">
                      {isAr ? 'غير مقروءة (جديد)' : 'Unread New'}
                    </span>
                    <span className="text-2xl font-black text-pink-600 tabular-nums">{newCount}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200">
                    <span className="text-[11px] font-bold text-amber-800 block">
                      {isAr ? 'متوسط التقييم' : 'Avg Rating'}
                    </span>
                    <span className="text-2xl font-black text-amber-700 tabular-nums">{avgRating} ★</span>
                  </div>
                </div>

                {/* Status Filter Bar */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-fit">
                  {([
                    { id: 'all', ar: 'الكل', en: 'All' },
                    { id: 'new', ar: 'جديد', en: 'New' },
                    { id: 'read', ar: 'مقروء', en: 'Read' },
                    { id: 'replied', ar: 'تم الرد', en: 'Replied' },
                    { id: 'archived', ar: 'مؤرشف', en: 'Archived' },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setInquiryFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                        inquiryFilter === f.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {isAr ? f.ar : f.en}
                    </button>
                  ))}
                </div>

                {/* Inbox List */}
                {loadingInquiries ? (
                  <div className="py-12 text-center text-slate-400 text-xs font-bold flex items-center justify-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-pink-600" />
                    <span>{isAr ? 'جاري تحميل الرسائل...' : 'Loading inbox...'}</span>
                  </div>
                ) : filteredInquiries.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                    <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-xs font-extrabold text-slate-700">
                      {isDemoMode
                        ? isAr
                          ? 'في وضع التجربة لا تُحفظ رسائل حقيقية — ستظهر هنا طلبات ورسائل زبائنك فور تفعيل حسابك.'
                          : 'Live customer inquiries appear here once you sign up and share your public link.'
                        : isAr
                          ? 'لا توجد رسائل أو طلبات مطابقة حالياً.'
                          : 'No matching inquiries yet.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredInquiries.map((item) => {
                      const typeLabel =
                        item.inquiryType === 'order'
                          ? isAr
                            ? 'طلب خدمة'
                            : 'Order'
                          : item.inquiryType === 'review'
                            ? isAr
                              ? 'تقييم'
                              : 'Review'
                            : isAr
                              ? 'رسالة'
                              : 'Message';
                      const statusLabel =
                        item.status === 'new'
                          ? isAr
                            ? 'جديد'
                            : 'New'
                          : item.status === 'replied'
                            ? isAr
                              ? 'تم الرد'
                              : 'Replied'
                            : item.status === 'archived'
                              ? isAr
                                ? 'مؤرشف'
                                : 'Archived'
                              : isAr
                                ? 'مقروء'
                                : 'Read';
                      const cleanPhone = (item.senderContact || '').replace(/[^0-9+]/g, '');

                      return (
                        <div
                          key={item.id}
                          className={`p-4 rounded-2xl border transition space-y-3 ${
                            item.status === 'new'
                              ? 'bg-pink-50/30 border-pink-200'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-black text-slate-900">{item.senderName}</span>
                              <span className="text-slate-400">·</span>
                              <span className="font-bold text-pink-600">{typeLabel}</span>
                              <span className="text-slate-400">·</span>
                              <span className="font-bold text-slate-500">{statusLabel}</span>
                              {item.rating > 0 && (
                                <>
                                  <span className="text-slate-400">·</span>
                                  <span className="font-bold text-amber-600 tabular-nums">{item.rating}/5 ★</span>
                                </>
                              )}
                            </div>
                            <span className="text-[11px] font-mono text-slate-400">
                              {formatTimestampDate(item.createdAt, lang)}
                            </span>
                          </div>

                          <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                            {item.message}
                          </p>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="text-[11px] font-bold text-slate-600">
                              {item.senderContact ? (
                                item.senderContact.includes('@') ? (
                                  <a
                                    href={`mailto:${item.senderContact}`}
                                    className="text-sky-700 hover:underline font-mono"
                                    dir="ltr"
                                  >
                                    {item.senderContact}
                                  </a>
                                ) : cleanPhone.length >= 6 ? (
                                  <a
                                    href={`tel:${cleanPhone}`}
                                    className="text-emerald-700 hover:underline font-mono"
                                    dir="ltr"
                                  >
                                    {item.senderContact}
                                  </a>
                                ) : (
                                  <span>{item.senderContact}</span>
                                )
                              ) : (
                                <span className="text-slate-400">
                                  {isAr ? 'بدون بيانات تواصل' : 'No contact provided'}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.status !== 'read' && (
                                <button
                                  type="button"
                                  disabled={inquiryBusyId === item.id || !canEdit}
                                  onClick={() => void handleUpdateInquiryStatus(item.id, 'read')}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                                >
                                  {isAr ? 'تمت القراءة' : 'Mark Read'}
                                </button>
                              )}
                              {item.status !== 'replied' && (
                                <button
                                  type="button"
                                  disabled={inquiryBusyId === item.id || !canEdit}
                                  onClick={() => void handleUpdateInquiryStatus(item.id, 'replied')}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                                >
                                  {isAr ? 'تم الرد' : 'Replied'}
                                </button>
                              )}
                              {item.status !== 'archived' && (
                                <button
                                  type="button"
                                  disabled={inquiryBusyId === item.id || !canEdit}
                                  onClick={() => void handleUpdateInquiryStatus(item.id, 'archived')}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                                >
                                  {isAr ? 'أرشفة' : 'Archive'}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={inquiryBusyId === item.id || !canEdit}
                                onClick={() => void handleDeleteInquiry(item.id)}
                                className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer disabled:opacity-50"
                                title={isAr ? 'حذف' : 'Delete'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* =========================================================================
              TAB 3: الإحصائيات (Advanced Firestore Analytics)
              ========================================================================= */}
          {isDashboardTabEnabled('analytics') && activeTab === 'analytics' && (
            <ErrorBoundary>
              <Suspense fallback={<div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />}>
                <AnalyticsPanel
                  tenant={tenant}
                  lang={lang}
                  inquiriesCount={inquiries.length}
                  platformTemplates={platformTemplates}
                  enableNicheWidgets={featureFlags.nicheWidgets}
                  onRefreshAnalytics={onRefreshAnalytics}
                  onToast={showToast}
                />
              </Suspense>
            </ErrorBoundary>
          )}

          {/* =========================================================================
              TAB 4: الاشتراك والتجديد والفاتورة الضريبية (2-Step Billing & Tax Invoice)
              ========================================================================= */}
          {activeTab === 'billing' && (
            <ErrorBoundary>
              <Suspense fallback={<div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />}>
                <BillingPanel
                  tenantDoc={tenantDoc}
                  tenantPlanRaw={tenantPlanRaw}
                  tenantDisplayName={tenant.displayName}
                  platformSettings={platformSettings}
                  renewalRequests={renewalRequests}
                  lang={lang}
                  isDemoMode={isDemoMode}
                  isRefreshingStatus={isRefreshingStatus}
                  onCheckSubscriptionStatus={onCheckSubscriptionStatus}
                  onRefreshRequests={onRefreshRequests}
                  onToast={showToast}
                />
              </Suspense>
            </ErrorBoundary>
          )}

          {/* =========================================================================
              TAB 5: إدارة اللغات (Language Management - as shown in image 1)
              ========================================================================= */}
          {activeTab === 'languages' && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6 text-start">
              {/* Header */}
              <div className="space-y-1.5 border-b border-slate-100 pb-4">
                <h2 className="text-xl font-bold text-slate-900 rtl:leading-[1.4]">لغات صفحتك</h2>
                <p className="text-xs text-slate-600">
                  يمكنك إبقاء صفحتك بلغة واحدة فقط أو إضافة أي لغة إضافية تناسب جمهورك. مبدّل اللغة لا يظهر للزوار إلا إذا فعّلته وأضفت أكثر من لغة.
                </p>
              </div>

              {/* Interface Language Box (واجهة الموقع الخاصة بك) */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-2xs">
                <div>
                  <h4 className="font-bold text-xs text-slate-900">واجهة الموقع الخاصة بك</h4>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                    اللغة التي تشاهد بها لوحة التحكم وتصلك بها الرسائل. لا علاقة لها بلغات صفحتك العامة أدناه.
                  </p>
                </div>

                <div className="flex gap-2 max-w-md items-center">
                  <select
                    value={siteLanguage}
                    onChange={(e) => setSiteLanguage(e.target.value as InterfaceLangCode)}
                    className="flex-1 py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                  >
                    {INTERFACE_LANGUAGES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.nativeLabel}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSavePersonalLanguage}
                    className="py-2.5 px-4 rounded-xl border border-blue-600 text-blue-600 hover:bg-blue-50 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    حفظ لغتي
                  </button>
                </div>
              </div>

              {/* Add Optional Language Form */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 block">
                  إضافة لغة إضافية لصفحتك العامة (اختياري)
                </label>
                <div className="flex gap-2 max-w-md">
                  <select
                    value={newLangSelect}
                    onChange={(e) => setNewLangSelect(e.target.value as InterfaceLangCode)}
                    className="flex-1 py-2.5 px-3.5 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 font-bold focus:outline-none focus:border-slate-500"
                  >
                    {INTERFACE_LANGUAGES.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.nativeLabel} {item.flag}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddLanguage}
                    className="py-2.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap"
                  >
                    إضافة لغة
                  </button>
                </div>
              </div>

              {/* Optional Toggle for Visitor Language Switcher */}
              <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
                <div>
                  <p className="text-xs font-extrabold text-slate-900">
                    عرض أيقونة تبديل اللغة للزوار على صفحتي العامة
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    أبقِ الخيار مغلقاً إذا كنت تريد صفحتك بلغة واحدة فقط دون مبدّل لغة.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={showPublicLangSwitcher && publishedLanguages.filter((l) => l.isPublished).length > 1}
                  disabled={publishedLanguages.filter((l) => l.isPublished).length <= 1}
                  onChange={(e) => setShowPublicLangSwitcher(e.target.checked)}
                  className="w-4 h-4 accent-pink-600 cursor-pointer disabled:opacity-40"
                />
              </label>

              {/* Active Languages Cards */}
              <div className="space-y-3">
                {publishedLanguages.map((langItem) => (
                  <div
                    key={langItem.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-3 text-xs"
                  >
                    {/* Left: Toggles, Radio & Remove */}
                    <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                      <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 font-bold">
                        <input
                          type="checkbox"
                          checked={langItem.isPublished}
                          disabled={langItem.isDefault}
                          onChange={() => {
                            if (langItem.isDefault) return;
                            setPublishedLanguages((prev) =>
                              prev.map((l) =>
                                l.id === langItem.id ? { ...l, isPublished: !l.isPublished } : l
                              )
                            );
                          }}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span>منشورة</span>
                      </label>

                      <label className="flex items-center gap-1.5 cursor-pointer text-slate-600 font-bold">
                        <input
                          type="radio"
                          name="defaultLang"
                          checked={langItem.isDefault}
                          onChange={() => {
                            setPublishedLanguages((prev) =>
                              prev.map((l) => ({
                                ...l,
                                isDefault: l.id === langItem.id,
                                isPublished: l.id === langItem.id ? true : l.isPublished,
                              }))
                            );
                          }}
                          className="w-4 h-4 text-blue-600"
                        />
                        <span>افتراضية</span>
                      </label>

                      {!langItem.isDefault && (
                        <button
                          type="button"
                          onClick={() => {
                            setPublishedLanguages((prev) => {
                              const next = prev.filter((l) => l.id !== langItem.id);
                              if (next.filter((l) => l.isPublished).length <= 1) {
                                setShowPublicLangSwitcher(false);
                              }
                              return next;
                            });
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="حذف اللغة"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Right: Language Name & Badge */}
                    <div className="flex items-center gap-2">
                      {langItem.isDefault && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-700 text-white text-[10px] font-bold">
                          اللغة الأساسية
                        </span>
                      )}
                      <span className="font-extrabold text-slate-900 text-sm">{langItem.name}</span>
                      <span className="text-base">{langItem.flag}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Informational Guidance Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-500 text-[11px] leading-relaxed space-y-1">
                <p>• اختيار «واجهة الموقع الخاصة بك» يخص لوحة التحكم والرسائل فقط ولا يُجبر زوارك على نفس اللغة.</p>
                <p>• لا يلزم تفعيل أكثر من لغة لكل صفحة؛ أضف لغة إضافية فقط عند الحاجة.</p>
                <p>• لا يمكن إلغاء نشر اللغة الافتراضية أو حذفها؛ اجعل لغة أخرى افتراضية أولاً.</p>
              </div>

              {/* Save Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleSavePublicLanguages}
                  className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer shadow-sm"
                >
                  حفظ التعديلات
                </button>
              </div>
            </div>
          )}

          {/* =========================================================================
              TAB 6: ربط نطاق مخصص (Custom Domain - as shown in image 4)
              ========================================================================= */}
          {isDashboardTabEnabled('custom_domain') && activeTab === 'custom_domain' && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6 text-start">
              
              {/* Header */}
              <div className="text-center space-y-1 border-b border-slate-100 pb-4">
                <h2 className="text-2xl font-bold text-slate-900 rtl:leading-[1.4]">ربط نطاق مخصص</h2>
              </div>

              {/* Accordion 1: ما هو النطاق المخصص؟ */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <button
                  onClick={() => setDomainAccordionWhat(!domainAccordionWhat)}
                  className="w-full p-4 bg-slate-50 hover:bg-slate-100 text-start font-bold text-xs text-slate-800 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-slate-600" />
                    <span>ما هو النطاق المخصص؟</span>
                  </span>
                  <span>{domainAccordionWhat ? '−' : '+'}</span>
                </button>
                {domainAccordionWhat && (
                  <div className="p-4 text-xs text-slate-600 bg-white leading-relaxed border-t border-slate-200">
                    النطاق المخصص (Custom Domain) يسمح لك باستخدام رابط موقعك الخاص (مثل yourname.com أو brand.sa) بدلاً من الرابط الفرعي الافتراضي linko.alaareklam.com/@slug، مما يعزز ثقة عملائك ويمنح علامتك التجارية مظهراً فائق الاحترافية.
                  </div>
                )}
              </div>

              {/* Warning Notice Box (⚠️ مهم: يجب أن تمتلك النطاق أولاً) */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-amber-950">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>مهم: يجب أن تمتلك النطاق أولاً</span>
                </div>
                <p className="text-[11px] text-amber-800">
                  Linko Pro لا يبيع النطاقات. النطاق اسم تستأجره سنوياً من شركة متخصصة تُسمى «مزود النطاق»، وسعره غالباً بين <bdi dir="ltr">{formatAlaaPrice(10, 'USD')}</bdi> و <bdi dir="ltr">{formatAlaaPrice(15, 'USD')}</bdi> في السنة. إن لم تكن تملك نطاقاً فلن تستطيع ربطه بصفحتك، اشترِ نطاقاً أولاً من أحد المزودين بالأسفل، ثم ارجع إلى هذه الصفحة لإكمال الربط.
                </p>
              </div>

              {/* Where to buy domain? (من أين أشتري النطاق؟) */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <span>🛒</span>
                  <span>من أين أشتري النطاق؟</span>
                </h3>
                <p className="text-[11px] text-slate-600">
                  هذه شركات معروفة وموثوقة يمكنك الشراء منها. اضغط على أي شعار ليفتح موقع الشركة في نافذة جديدة.
                </p>

                {/* Registrar Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  
                  {/* Cloudflare (Recommended) */}
                  <a
                    href="https://www.cloudflare.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-2xl border-2 border-pink-200 bg-pink-50/40 hover:bg-pink-50/70 text-center space-y-1.5 transition block shadow-2xs"
                  >
                    <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-pink-600 to-orange-500 text-white text-[9px] font-bold inline-block">
                      موصى به
                    </span>
                    <h4 className="font-bold text-sm text-slate-900">CLOUDFLARE</h4>
                    <p className="text-[10px] text-slate-600">أسعار قريبة من التكلفة. لوحة تحكم DNS من الأسهل في السوق.</p>
                  </a>

                  {/* Hostinger */}
                  <a
                    href="https://www.hostinger.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-center space-y-1.5 transition block bg-white shadow-2xs"
                  >
                    <h4 className="font-bold text-sm text-purple-700">HOSTINGER</h4>
                    <p className="text-[10px] text-slate-600">واجهة عربية وأسعار مناسبة للمبتدئين.</p>
                  </a>

                  {/* GoDaddy */}
                  <a
                    href="https://www.godaddy.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-center space-y-1.5 transition block bg-white shadow-2xs"
                  >
                    <h4 className="font-bold text-sm text-emerald-700">GoDaddy</h4>
                    <p className="text-[10px] text-slate-600">الأشهر عالمياً مع دعم فني بالعربية.</p>
                  </a>

                  {/* HostGator */}
                  <a
                    href="https://www.hostgator.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-center space-y-1.5 transition block bg-white shadow-2xs"
                  >
                    <h4 className="font-bold text-sm text-blue-700">HostGator</h4>
                    <p className="text-[10px] text-slate-600">خيار اقتصادي مع دعم متاح طوال اليوم.</p>
                  </a>

                  {/* Bluehost */}
                  <a
                    href="https://www.bluehost.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-4 rounded-2xl border border-slate-200 hover:border-slate-300 text-center space-y-1.5 transition block bg-white shadow-2xs"
                  >
                    <h4 className="font-bold text-sm text-blue-900">bluehost</h4>
                    <p className="text-[10px] text-slate-600">مناسب لمن يريد استضافة في مكان واحد.</p>
                  </a>

                </div>
                <span className="text-[10px] text-slate-600 block text-center">
                  لسنا شركاء مع هذه الشركات ولا نحصل على أي عمولة منها، وذكرها هنا فقط لتسهيل الأمر عليك.
                </span>
              </div>

              {/* Accordion 2: طريقة الربط خطوة بخطوة */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <button
                  onClick={() => setDomainAccordionSteps(!domainAccordionSteps)}
                  className="w-full p-4 bg-slate-50 hover:bg-slate-100 text-start font-bold text-xs text-slate-800 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-slate-600" />
                    <span>طريقة الربط خطوة بخطوة</span>
                  </span>
                  <span>{domainAccordionSteps ? '−' : '+'}</span>
                </button>
                {domainAccordionSteps && (
                  <div className="p-4 space-y-4 bg-white border-t border-slate-200">
                    
                    {/* DNS Records Box with PRO Locked Banner */}
                    <div className="relative rounded-2xl border border-slate-200 p-4 bg-slate-50 space-y-3">
                      
                      <div className="space-y-1">
                        <span className="text-[11px] font-bold text-slate-700 block">سجلات DNS المطلوبة:</span>
                        <div className="bg-white p-3 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-800 space-y-1.5">
                          <div className="flex justify-between">
                            <span>النوع: <strong>A</strong></span>
                            <span>الاسم: <strong>@</strong></span>
                            <span dir="ltr">76.76.21.21</span>
                          </div>
                          <div className="flex justify-between border-t border-slate-100 pt-1.5">
                            <span>النوع: <strong>CNAME</strong></span>
                            <span>الاسم: <strong>www</strong></span>
                            <span dir="ltr">linko.alaareklam.com</span>
                          </div>
                        </div>
                      </div>

                      {/* Real Custom Domain Status + Request Form */}
                      {tenant.customDomain ? (
                        <div
                          className={`p-4 rounded-xl border-2 space-y-2 ${
                            tenant.customDomainStatus === 'active'
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                              : 'bg-amber-50 border-amber-300 text-amber-900'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                            <span className="flex items-center gap-1.5">
                              <Globe className="w-4 h-4" />
                              <span dir="ltr">{tenant.customDomain}</span>
                            </span>
                            <span>
                              {tenant.customDomainStatus === 'active'
                                ? isAr
                                  ? 'مفعّل ويعمل الآن'
                                  : 'Active & Connected'
                                : isAr
                                  ? 'قيد التحقق من الـ DNS'
                                  : 'Pending Verification'}
                            </span>
                          </div>
                          <p className="text-[11px] opacity-85">
                            {tenant.customDomainStatus === 'active'
                              ? isAr
                                ? 'نطاقك المخصص مربوط بحسابك ويعرض صفحتك العامة مباشرة عند تصفحه.'
                                : 'Your custom domain is active and points directly to your bio page.'
                              : isAr
                                ? 'أضف سجلات DNS أعلاه ثم ستقوم إدارة المنصة بتفعيل الربط نهائياً.'
                                : 'Add the DNS records above and Master Admin will activate it once propagated.'}
                          </p>
                        </div>
                      ) : (
                        <form onSubmit={handleSubmitDomainRequest} className="p-4 rounded-xl bg-white border border-slate-200 space-y-3">
                          <div className="flex items-center gap-1.5 text-slate-900 font-bold text-xs">
                            <Crown className="w-4 h-4 text-amber-500" />
                            <span>
                              {isAr
                                ? 'إرسال طلب ربط نطاق مخصص للإدارة'
                                : 'Request Custom Domain Binding'}
                            </span>
                          </div>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={requestedCustomDomain}
                              onChange={(e) => setRequestedCustomDomain(e.target.value)}
                              placeholder="brand.com أو links.yourbrand.com"
                              dir="ltr"
                              className="flex-1 py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-pink-500 text-start"
                            />
                            <button
                              type="submit"
                              disabled={submittingDomainReq || isDemoMode}
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50 whitespace-nowrap shadow-xs"
                            >
                              {submittingDomainReq
                                ? isAr
                                  ? 'جاري الإرسال...'
                                  : 'Sending...'
                                : isAr
                                  ? 'إرسال طلب الربط'
                                  : 'Request Binding'}
                            </button>
                          </div>
                          {domainReqFeedback && (
                            <p
                              className={`text-[11px] font-bold ${
                                domainReqFeedback.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {domainReqFeedback.text}
                            </p>
                          )}
                          {domainRequests.length > 0 && (
                            <div className="pt-2 border-t border-slate-100 space-y-1.5">
                              {domainRequests.slice(0, 5).map((dr) => (
                                <div
                                  key={dr.id}
                                  className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 px-3 py-2 rounded-lg border border-slate-200"
                                >
                                  <span className="font-mono font-bold text-slate-800" dir="ltr">
                                    {dr.domain}
                                  </span>
                                  <span
                                    className={`font-bold ${
                                      dr.requestStatus === 'approved'
                                        ? 'text-emerald-700'
                                        : dr.requestStatus === 'rejected'
                                          ? 'text-rose-600'
                                          : 'text-amber-700'
                                    }`}
                                  >
                                    {dr.requestStatus === 'approved'
                                      ? isAr
                                        ? 'مفعّل'
                                        : 'Approved'
                                      : dr.requestStatus === 'rejected'
                                        ? isAr
                                          ? 'مرفوض'
                                          : 'Rejected'
                                        : isAr
                                          ? 'قيد المراجعة'
                                          : 'Pending'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </form>
                      )}

                    </div>

                  </div>
                )}
              </div>

              {/* FAQ Accordion */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-slate-600" />
                  <span>أسئلة شائعة</span>
                </h3>

                {[
                  { q: 'هل يتوقف رابطي القديم على linko.alaareklam.com؟', a: 'لا، سيظل رابطك القديم يعمل ويوجه الزوار تلقائياً إلى نطاقك المخصص الجديد دون أن يفقد أي زائر.' },
                  { q: 'لدي موقع يعمل حالياً على نفس النطاق، ماذا يحدث؟', a: 'إذا قمت بتوجيه النطاق الرئيسي لصفحتك، فسيتم فتح صفحة الروابط الذكية. يُفضل استخدام نطاق فرعي مثل links.yourbrand.com إذا كان لديك موقع رئيسي.' },
                  { q: 'هل يتأثر بريدي الإلكتروني المرتبط بالنطاق؟', a: 'لا، سجلات البريد الإلكتروني (MX Records) منفصلة تماماً ولن تتأثر بإضافة سجلات A أو CNAME الخاصة بالروابط.' },
                  { q: 'لا أعرف أين أضيف هذه السجلات في لوحة التحكم.', a: 'فريق الدعم الفني لدينا جاهز لمساعدتك خطوة بخطوة في ربط النطاق عبر نظام تذاكر الدعم داخل المنصة.' }
                ].map((faq, i) => (
                  <div key={i} className="border border-slate-200 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setDomainFaqIndex(domainFaqIndex === i ? null : i)}
                      className="w-full p-3 bg-slate-50 hover:bg-slate-100 text-start font-bold text-xs text-slate-800 flex items-center justify-between cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <span>{domainFaqIndex === i ? '−' : '+'}</span>
                    </button>
                    {domainFaqIndex === i && (
                      <div className="p-3 text-[11px] text-slate-600 bg-white border-t border-slate-200 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* =========================================================================
              TAB 7: إعدادات الحساب (Complete 4 Sub-Tab Account Settings Panel)
              ========================================================================= */}
          {activeTab === 'account_settings' && (
            <div className="space-y-4">
              <ErrorBoundary>
                <Suspense fallback={<div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />}>
                  <AccountSettingsPanel
                    tenant={tenant}
                    setTenant={setTenant}
                    lang={lang}
                    isFreePlan={isFreePlan}
                    isProOrHigher={isMasterBypass || tenantPlanRaw === 'pro' || tenantPlanRaw === 'enterprise' || tenant.plan === 'pro' || tenant.plan === 'business'}
                    canHideBranding={canHideBranding}
                    onGoToBilling={() => navigateToTab('billing')}
                    onLogout={onLogout}
                    onToast={showToast}
                  />
                </Suspense>
              </ErrorBoundary>

              {/* Optional Navigation Preference Card (localStorage only, zero DB impact) */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-900">
                    {isAr ? 'تفضيل فتح الأقسام في القائمة الجانبية' : 'Sidebar Navigation Preference'}
                  </h4>
                  <p className="text-xs text-slate-600">
                    {isAr
                      ? 'يمكنك دائماً استخدام Ctrl+Click أو عجلة الماوس أو أيقونة ↗ لفتح أي قسم في تبويب جديد.'
                      : 'You can always use Ctrl+Click, middle-click, or the ↗ icon to open any section in a new tab.'}
                  </p>
                </div>
                <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setNavOpenMode('same_tab');
                      saveNavOpenMode('same_tab');
                      showToast(isAr ? 'تم تفعيل الفتح داخل نفس التبويب (مستحسن).' : 'Saved: open sections in same tab.');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      navOpenMode === 'same_tab'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isAr ? 'نفس التبويب (مستحسن)' : 'Same tab'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNavOpenMode('new_tab');
                      saveNavOpenMode('new_tab');
                      showToast(isAr ? 'تم تفعيل فتح الأقسام في تبويب جديد افتراضياً.' : 'Saved: open sections in new tab.');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                      navOpenMode === 'new_tab'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isAr ? 'تبويب جديد' : 'New tab'}
                  </button>
                </div>
              </div>

              <ErrorBoundary>
                <Suspense fallback={null}>
                  <PasskeySettingsCard lang={lang} onToast={showToast} />
                </Suspense>
              </ErrorBoundary>
            </div>
          )}

          {/* =========================================================================
              TAB 8: التسجيل كشريك تسويقي (Affiliate Program)
              ========================================================================= */}
          {activeTab === 'affiliate' && (() => {
            const proPlanAnnualMonthly =
              platformSettings?.plans?.find((p) => p.id === 'pro')?.priceAnnual ?? 29;
            const proAnnualUsd = Math.round(proPlanAnnualMonthly * 12 * 100) / 100;
            const commissionUsd = Math.round(proAnnualUsd * 0.4 * 100) / 100;
            const minWithdrawUsd = 25;
            const formattedAnnual = formatAlaaPrice(proAnnualUsd, 'USD');
            const formattedCommission = formatAlaaPrice(commissionUsd, 'USD');
            const formattedMinWithdraw = formatAlaaPrice(minWithdrawUsd, 'USD');
            const formattedZeroBalance = formatAlaaPrice(0, 'USD');

            return (
              <div className="space-y-6 text-start">
                {/* Header Card */}
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xl" aria-hidden="true">🤝</span>
                      <h2 className="text-lg font-bold text-slate-900 rtl:leading-[1.4]">
                        {pickLang(lang, 'برنامج الشراكة التسويقية', 'Affiliate Partner Program', 'Satış Ortaklığı Programı')}
                      </h2>
                    </div>
                  </div>

                  {/* Hero Commission Banner */}
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                    <div className="flex items-center gap-2 font-bold text-base text-slate-900">
                      <span aria-hidden="true">🎁</span>
                      <span>
                        {pickLang(
                          lang,
                          'احصل على عمولة 40% على كل اشتراك!',
                          'Earn 40% recurring commission on every subscription!',
                          'Her abonelikte %40 düzenli komisyon kazanın!'
                        )}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                      {lang === 'ar' ? (
                        <>
                          <strong>مثال:</strong> عند اشتراك مستخدم سنوياً بقيمة{' '}
                          <strong className="tabular-nums"><bdi dir="ltr">{formattedAnnual}</bdi></strong>{' '}
                          في الباقة الاحترافية، تحصل على عمولة مباشرة بقيمة{' '}
                          <strong className="tabular-nums"><bdi dir="ltr">{formattedCommission}</bdi></strong>،
                          وتتكرر العمولة تلقائياً مع كل تجديد سنوي للاشتراك.
                        </>
                      ) : lang === 'tr' ? (
                        <>
                          <strong>Örnek:</strong> Bir kullanıcı PRO plana yıllık{' '}
                          <strong className="tabular-nums"><bdi dir="ltr">{formattedAnnual}</bdi></strong>{' '}
                          ile abone olduğunda doğrudan{' '}
                          <strong className="tabular-nums"><bdi dir="ltr">{formattedCommission}</bdi></strong>{' '}
                          komisyon kazanırsınız ve her yenilemede otomatik olarak tekrarlanır.
                        </>
                      ) : (
                        <>
                          <strong>Example:</strong> When a user subscribes annually to the PRO plan for{' '}
                          <strong className="tabular-nums"><bdi dir="ltr">{formattedAnnual}</bdi></strong>,
                          you earn a direct{' '}
                          <strong className="tabular-nums"><bdi dir="ltr">{formattedCommission}</bdi></strong>{' '}
                          commission that repeats automatically on every annual renewal.
                        </>
                      )}
                    </div>

                    <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs text-slate-700 font-medium">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {pickLang(
                            lang,
                            'عمولة متكررة من كل اشتراك أو تجديد مدى الحياة',
                            'Lifetime recurring commission on every subscription and renewal',
                            'Her abonelik ve yenilemede ömür boyu düzenli komisyon'
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {lang === 'ar' ? (
                            <>الحد الأدنى للسحب <bdi dir="ltr">{formattedMinWithdraw}</bdi> فقط</>
                          ) : lang === 'tr' ? (
                            <>Minimum çekim tutarı sadece <bdi dir="ltr">{formattedMinWithdraw}</bdi></>
                          ) : (
                            <>Minimum payout threshold is just <bdi dir="ltr">{formattedMinWithdraw}</bdi></>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {pickLang(
                            lang,
                            'لوحة تحكم شاملة لتتبع أرباحك وعمولاتك',
                            'Full dashboard to track your earnings and commissions',
                            'Kazançlarınızı ve komisyonlarınızı takip etmek için kapsamlı panel'
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {pickLang(
                            lang,
                            'سهولة في السحب عبر تحويل بنكي أو PayPal',
                            'Easy withdrawals via bank transfer or PayPal',
                            'Banka havalesi veya PayPal ile kolay çekim'
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stat Badges */}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="text-xl font-bold text-slate-900 block tabular-nums">
                        <bdi dir="ltr">40%</bdi>
                      </span>
                      <span className="text-[11px] text-slate-600 font-bold">
                        {pickLang(lang, 'عمولة على كل اشتراك', 'Commission per sale', 'Satış başı komisyon')}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="text-xl font-bold text-slate-900 block">
                        {pickLang(lang, 'مدى الحياة', 'Lifetime', 'Ömür Boyu')}
                      </span>
                      <span className="text-[11px] text-slate-600 font-bold">
                        {pickLang(lang, 'عمولة متكررة', 'Recurring', 'Düzenli komisyon')}
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <span className="text-xl font-bold text-slate-900 block tabular-nums">
                        <bdi dir="ltr">{formattedMinWithdraw}</bdi>
                      </span>
                      <span className="text-[11px] text-slate-600 font-bold">
                        {pickLang(lang, 'حد أدنى للسحب', 'Minimum payout', 'Minimum çekim')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Registration / Active Dashboard Box */}
                {!isAffiliateRegistered ? (
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-2xs space-y-4">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                      <span className="text-lg" aria-hidden="true">🚀</span>
                      <h3 className="text-sm font-bold text-slate-900">
                        {pickLang(lang, 'التسجيل كشريك تسويقي', 'Register as an Affiliate Partner', 'Satış Ortağı Olarak Kayıt Ol')}
                      </h3>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                      <Info className="w-4 h-4 text-slate-500 shrink-0" />
                      <span>
                        {pickLang(
                          lang,
                          'ابدأ الآن! وافق على الشروط للبدء في التسجيل كشريك تسويقي. يمكنك إضافة معلومات التحويل لحسابك لاحقاً.',
                          'Get started! Accept the terms to enroll as an affiliate partner. You can add payout details later.',
                          'Hemen başlayın! Satış ortağı olarak kayıt olmak için şartları kabul edin. Ödeme bilgilerinizi daha sonra ekleyebilirsiniz.'
                        )}
                      </span>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={affiliateAgreed}
                        onChange={(e) => setAffiliateAgreed(e.target.checked)}
                        className="w-4 h-4 text-pink-600 rounded"
                      />
                      <span>
                        {lang === 'ar' ? (
                          <>أوافق على <span className="underline text-pink-600">الشروط والأحكام</span> *</>
                        ) : lang === 'tr' ? (
                          <><span className="underline text-pink-600">Şartlar ve Koşulları</span> kabul ediyorum *</>
                        ) : (
                          <>I agree to the <span className="underline text-pink-600">Terms & Conditions</span> *</>
                        )}
                      </span>
                    </label>

                    <button
                      type="button"
                      disabled={!affiliateAgreed}
                      onClick={() => {
                        setIsAffiliateRegistered(true);
                        showToast();
                      }}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-600 to-orange-500 hover:opacity-95 disabled:opacity-40 text-white font-bold text-xs transition cursor-pointer shadow-xs"
                    >
                      {pickLang(
                        lang,
                        'ابدأ الآن واحصل على رابط الإحالة',
                        'Start now & get your referral link',
                        'Hemen başlayın ve referans bağlantınızı alın'
                      )}
                    </button>
                  </div>
                ) : (
                  /* Unlocked Affiliate Dashboard */
                  <div className="bg-white p-6 rounded-3xl border border-emerald-200 shadow-2xs space-y-5">
                    <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                        <h3 className="text-sm font-bold text-emerald-950">
                          {pickLang(
                            lang,
                            'حسابك كشريك تسويقي مفعل بنجاح!',
                            'Your affiliate partner account is active!',
                            'Satış ortaklığı hesabınız başarıyla etkinleştirildi!'
                          )}
                        </h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                        {pickLang(lang, 'شريك نشط', 'Active Partner', 'Aktif Ortak')}
                      </span>
                    </div>

                    {/* Referral Link Box */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        {pickLang(lang, 'رابط الإحالة الخاص بك:', 'Your referral link:', 'Referans bağlantınız:')}
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          readOnly
                          dir="ltr"
                          value={getAffiliateRefUrl(tenant.slug)}
                          className="flex-1 py-2.5 px-3.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 text-start"
                        />
                        <button
                          type="button"
                          onClick={handleCopyAffiliateLink}
                          className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedRefLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          <span>
                            {copiedRefLink
                              ? pickLang(lang, 'تم النسخ', 'Copied', 'Kopyalandı')
                              : pickLang(lang, 'نسخ', 'Copy', 'Kopyala')}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Affiliate Metrics */}
                    <div className="grid grid-cols-3 gap-3 text-center pt-2">
                      <div className="p-3 bg-white rounded-xl border border-slate-200">
                        <span className="text-lg font-bold text-slate-900 block tabular-nums">0</span>
                        <span className="text-[10px] text-slate-600">
                          {pickLang(lang, 'النقرات على رابطك', 'Link clicks', 'Bağlantı tıklamaları')}
                        </span>
                      </div>
                      <div className="p-3 bg-white rounded-xl border border-slate-200">
                        <span className="text-lg font-bold text-slate-900 block tabular-nums">0</span>
                        <span className="text-[10px] text-slate-600">
                          {pickLang(lang, 'المشتركين الجدد', 'New subscribers', 'Yeni aboneler')}
                        </span>
                      </div>
                      <div className="p-3 bg-white rounded-xl border border-slate-200">
                        <span className="text-lg font-bold text-emerald-700 block tabular-nums">
                          <bdi dir="ltr">{formattedZeroBalance}</bdi>
                        </span>
                        <span className="text-[10px] text-slate-600">
                          {pickLang(lang, 'الرصيد المتاح للسحب', 'Available balance', 'Çekilebilir bakiye')}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

        </div>

      </div>

      {/* Compact Light Mobile Thumb Bottom Navigation Bar */}
      <nav
        aria-label={isAr ? 'التنقل السريع للجوال' : 'Mobile quick navigation'}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg"
      >
        {(
          [
            { id: 'overview', labelAr: 'صفحتي', labelEn: 'Site', icon: Layers },
            { id: 'inquiries', labelAr: 'الرسائل', labelEn: 'Inbox', icon: Inbox },
            { id: 'analytics', labelAr: 'الأرقام', labelEn: 'Stats', icon: BarChart3 },
            { id: 'themes', labelAr: 'التصميم', labelEn: 'Style', icon: Palette },
            { id: 'billing', labelAr: 'الاشتراك', labelEn: 'Plan', icon: CreditCard },
          ] as const
        ).map((mItem) => {
          const MIcon = mItem.icon;
          const active = activeTab === mItem.id;
          const tabHref = buildTabUrl(mItem.id);
          return (
            <a
              key={mItem.id}
              href={tabHref}
              target={navOpenMode === 'new_tab' ? '_blank' : undefined}
              rel={navOpenMode === 'new_tab' ? 'noopener noreferrer' : undefined}
              onClick={(e) => {
                handleSmartTabLinkClick(e, mItem.id, navOpenMode, () => {
                  setActiveTab(mItem.id);
                  setMobileStudioView('edit');
                });
              }}
              className={`min-h-[44px] px-2.5 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition cursor-pointer relative ${
                active ? 'text-pink-600 bg-pink-50' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MIcon className={`w-4 h-4 ${active ? 'text-pink-600' : ''}`} />
              <span>{isAr ? mItem.labelAr : mItem.labelEn}</span>
            </a>
          );
        })}
      </nav>
    </div>
    </div>
  );
};
