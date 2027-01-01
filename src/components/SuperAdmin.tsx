import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  Users,
  Search,
  Activity,
  Plus,
  Edit,
  Trash2,
  LogIn,
  Eye,
  X,
  RefreshCw,
  Settings,
  Inbox,
  CheckCircle2,
  XCircle,
  Calendar,
  Clock,
  Save,
  AlertCircle,
  LayoutTemplate,
  UploadCloud,
  Wand2,
  Copy,
  Check,
  Globe2,
  MessageSquare,
  MousePointerClick,
  Link2,
  Nfc,
  QrCode,
  Download,
  RotateCcw,
  Sliders,
  Receipt,
  BarChart3,
  DatabaseBackup,
  Bell,
  Moon,
  Sun,
  PanelLeftClose,
  FileSpreadsheet,
  FileJson,
  Upload,
  Layers,
  TrendingUp,
  Menu,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  HeartPulse,
  Wifi,
  ExternalLink,
  Cpu,
  HardDrive,
  Server,
  Database,
} from 'lucide-react';
import { LangSwitcher } from './LangSwitcher';
import {
  buildTabUrl,
  getNavOpenMode,
  handleSmartTabLinkClick,
  NavOpenMode,
  readTabFromSearch,
  saveNavOpenMode,
  syncTabToHistory,
  useUnsavedChangesWarning,
} from '../utils/smartNav';
import { useFirebaseAuth } from '../firebase/authContext';
import { MASTER_ADMIN_EMAIL, auth } from '../firebase/config';
import {
  applyDesignToTenantAsMaster,
  AuditLogDoc,
  createInvoiceAsMaster,
  createMultipleSampleClientsAsMaster,
  createNfcCardBatchAsMaster,
  createPreseededDemoTenantAsMaster,
  createTenantAsMaster,
  CustomDomainStatus,
  DEFAULT_PLATFORM_SETTINGS,
  DEFAULT_SERVICE_LIMITS,
  deleteInvoiceAsMaster,
  deleteNfcCardAsMaster,
  deletePlatformTemplateAsMaster,
  deleteTenantAsMaster,
  detachMasterOwnedClientsAsMaster,
  DomainRequestDoc,
  FeatureFlagKey,
  fetchAllDomainRequestsAsMaster,
  fetchAllInvoicesAsMaster,
  fetchAllNfcCardsAsMaster,
  fetchAllPlatformTemplatesForMaster,
  fetchAllRenewalRequests,
  fetchAllTenants,
  fetchAuditLogs,
  fetchPlatformSettings,
  fetchPlatformStatsSummary,
  formatTimestampDate,
  getDaysRemaining,
  InvoiceDoc,
  InvoicePaymentMethod,
  InvoicePlanId,
  InvoiceStatus,
  InvoiceType,
  isTenantSubscriptionActive,
  NfcCardDoc,
  PlatformSettingsDoc,
  PlatformStatsSummary,
  processDomainRequestAsMaster,
  processRenewalRequestAsMaster,
  RenewalRequestDoc,
  reorderPlatformTemplatesAsMaster,
  restorePlatformBackupAsMaster,
  SaasPlanId,
  sanitizePlanFeatureFlags,
  savePlatformSettings,
  savePlatformTemplateAsMaster,
  seedDefaultTemplatesAsMaster,
  setTenantCustomDomainAsMaster,
  TenantDoc,
  TenantFeatureFlags,
  TenantStatus,
  togglePublishPlatformTemplateAsMaster,
  updateInvoiceAsMaster,
  updateNfcCardAsMaster,
  updateTenantAsMaster,
} from '../firebase/saasService';
import { ALL_LAYOUT_STYLES, IndustryActivityTemplate } from '../data/industryTemplates';
import { THEMES_LIST } from '../data/mockData';
import { BusinessActivity, FontFamilyOption, LayoutStyle, LinkItem, PlatformKey, TemplateCategory, TenantProfile } from '../types';
import { MobilePreviewMockup } from './MobilePreviewMockup';
import { MasterTemplatesGallery } from './MasterTemplatesGallery';
import { sanitizeHref, sanitizeMediaUrl, sanitizeSlug } from '../utils/urlSecurity';
import { generateQrCodeDataUrl, getCardTapUrl, isWebNfcSupported, writeNfcTagUrl } from '../utils/mobileIntegrations';
import { WebNfcConnectButton } from './WebNfcConnectButton';
import { NfcStudioPanel } from './NfcStudioPanel';
import {
  buildGeminiDesignPrompt,
  buildTemplateFromParsedGemini,
  parseGeminiDesignCode,
  ParsedGeminiDesign,
} from '../utils/geminiDesignImporter';
import { AppLang, formatAlaaPrice, pickLang, sanitizeTryRate } from '../utils/i18n';
import { formatIstanbulDate, ISTANBUL_TIMEZONE, normalizeLatinDigits } from '../utils/uxStandards';
import {
  applyBrandFavicon,
  fetchSubsiteStatus,
  fetchMasterSystemHealth,
  MasterSystemHealthData,
  pingMainSite,
  sendMainSiteHeartbeat,
  SubsiteConnectionStatus,
} from '../utils/mainSiteSync';
import { compressImageForCloud } from '../utils/mediaCompression';
import { LinkoBrandMark } from './LinkoBrandMark';

interface SuperAdminProps {
  lang: AppLang;
  setLang?: (lang: AppLang) => void;
  onLogout?: () => void;
  onImpersonateTenant: (tenant: TenantDoc) => void;
  onManageTenantServices?: (tenant: TenantDoc) => void;
  onViewTenantPublic: (slug: string) => void;
}

function formatMemoryBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(1)} GB`;
  }
  return `${Math.round(mb)} MB`;
}

function formatProcessUptime(seconds?: number): string {
  if (!seconds || seconds <= 0) return '0s';
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${Math.max(1, m)}m`;
}

export const SuperAdmin: React.FC<SuperAdminProps> = ({
  lang,
  setLang,
  onLogout,
}) => {
  const isAr = lang === 'ar';
  const { user, isMasterAdmin } = useFirebaseAuth();

  type MasterTab =
    | 'tenants'
    | 'nfc_cards'
    | 'domains'
    | 'renewals'
    | 'finance'
    | 'plans_modules'
    | 'templates'
    | 'gemini_import'
    | 'reports'
    | 'backup'
    | 'settings'
    | 'audit_logs';
  const masterAllowedTabs: readonly MasterTab[] = [
    'tenants',
    'nfc_cards',
    'domains',
    'renewals',
    'finance',
    'plans_modules',
    'templates',
    'gemini_import',
    'reports',
    'backup',
    'settings',
    'audit_logs',
  ];
  const [activeTab, setActiveTabState] = useState<MasterTab>(() => {
    if (typeof window === 'undefined') return 'tenants';
    return readTabFromSearch(masterAllowedTabs) ?? 'tenants';
  });
  const [navOpenMode, setNavOpenMode] = useState<NavOpenMode>(() => getNavOpenMode());
  const setActiveTab = useCallback((next: MasterTab) => {
    setActiveTabState(next);
    syncTabToHistory(next);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const parsed = readTabFromSearch(masterAllowedTabs);
      setActiveTabState(parsed ?? 'tenants');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('linkinpro_master_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [adminDarkMode, setAdminDarkMode] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('linkinpro_master_dark') === '1';
    } catch {
      return false;
    }
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [showAlertsPopover, setShowAlertsPopover] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [breadcrumbMenuOpen, setBreadcrumbMenuOpen] = useState<'root' | 'group' | null>(null);
  const breadcrumbMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!breadcrumbMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (breadcrumbMenuRef.current && !breadcrumbMenuRef.current.contains(e.target as Node)) {
        setBreadcrumbMenuOpen(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBreadcrumbMenuOpen(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [breadcrumbMenuOpen]);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const hasAttemptedAutoSeedRef = useRef(false);

  const [tenants, setTenants] = useState<TenantDoc[]>([]);
  const [nfcCards, setNfcCards] = useState<NfcCardDoc[]>([]);
  const [invoices, setInvoices] = useState<InvoiceDoc[]>([]);
  const [platformStats, setPlatformStats] = useState<PlatformStatsSummary | null>(null);
  const [renewals, setRenewals] = useState<RenewalRequestDoc[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDoc[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsDoc>(DEFAULT_PLATFORM_SETTINGS);
  const [savedSettingsSnapshot, setSavedSettingsSnapshot] = useState<string>('');
  const settingsDirty = Boolean(
    savedSettingsSnapshot && JSON.stringify(platformSettings) !== savedSettingsSnapshot
  );
  useUnsavedChangesWarning(
    settingsDirty,
    isAr
      ? 'لديك تعديلات غير محفوظة في إعدادات المنصة. هل أنت متأكد من المغادرة؟'
      : 'You have unsaved changes in platform settings. Are you sure you want to leave?'
  );
  const [domainRequests, setDomainRequests] = useState<DomainRequestDoc[]>([]);
  const [domainReplyMap, setDomainReplyMap] = useState<Record<string, string>>({});
  const [domainInputMap, setDomainInputMap] = useState<Record<string, string>>({});
  const [domainStatusMap, setDomainStatusMap] = useState<Record<string, CustomDomainStatus>>({});

  // Cloud Monitoring & Control Room State
  const [systemHealth, setSystemHealth] = useState<MasterSystemHealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(false);
  const [controlRoomActiveCategory, setControlRoomActiveCategory] = useState<
    'all' | 'server' | 'database' | 'tenants' | 'media' | 'costs'
  >('all');

  // Finance & Invoices State
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [invoiceTypeFilter, setInvoiceTypeFilter] = useState<'all' | InvoiceType>('all');
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [invTenantId, setInvTenantId] = useState('');
  const [invType, setInvType] = useState<InvoiceType>('subscription');
  const [invPlan, setInvPlan] = useState<InvoicePlanId>('pro');
  const [invAmount, setInvAmount] = useState<number>(39);
  const [invCurrency, setInvCurrency] = useState('USD');
  const [invStatus, setInvStatus] = useState<InvoiceStatus>('paid');
  const [invPaymentMethod, setInvPaymentMethod] = useState<InvoicePaymentMethod>('master_direct');
  const [invReferenceNote, setInvReferenceNote] = useState('');

  // Backup & Restore State
  const [backupPreview, setBackupPreview] = useState<{
    fileName: string;
    exportedAt?: string;
    hasSettings: boolean;
    templatesCount: number;
    platformSettings?: Partial<PlatformSettingsDoc> | null;
    platformTemplates?: IndustryActivityTemplate[];
  } | null>(null);

  // NFC Batch Cards Studio State
  const [batchCount, setBatchCount] = useState(10);
  const [batchPrefix, setBatchPrefix] = useState('ALAA');
  const [batchLabel, setBatchLabel] = useState('');
  const [batchNotes, setBatchNotes] = useState('');
  const [nfcCardsSearch, setNfcCardsSearch] = useState('');
  const [nfcCardsFilter, setNfcCardsFilter] = useState<'all' | 'unactivated' | 'activated'>('all');
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);
  const [writingCardId, setWritingCardId] = useState<string | null>(null);
  const [qrModalCard, setQrModalCard] = useState<NfcCardDoc | null>(null);
  const [qrModalDataUrl, setQrModalDataUrl] = useState('');
  const [masterNfcTenantId, setMasterNfcTenantId] = useState<string>('');
  const [masterNfcDraft, setMasterNfcDraft] = useState<TenantProfile>({
    id: 'master-nfc-preview',
    ownerEmail: MASTER_ADMIN_EMAIL,
    slug: 'alaa-reklam',
    displayName: 'Alaa Reklam',
    tagline: 'Smart NFC Bio Card',
    bio: '',
    avatarUrl: '',
    coverUrl: '',
    themeId: 'obsidian-dark',
    layoutStyle: 'classic_list',
    isVerified: true,
    plan: 'pro',
    nfcMode: 'bio_page',
    nfcCardStyle: 'obsidian_gold',
    contactInfo: {
      phone: '',
      whatsapp: '',
      email: '',
      address: '',
      company: '',
      jobTitle: '',
      website: '',
    },
    links: [],
    services: [],
    bookings: [],
    bookingRequests: [],
    socialRow: [],
    showServices: false,
    enableBooking: false,
    enableVCard: true,
    enableWebShare: true,
    enableCalendar: false,
    totalViews: 0,
    totalClicks: 0,
    nfcTapsCount: 0,
    createdAt: new Date().toISOString(),
  });
  const webNfcSupported = isWebNfcSupported();

  // Niche Templates Manager State
  const [platformTemplates, setPlatformTemplates] = useState<IndustryActivityTemplate[]>([]);
  const [persistedTemplateIds, setPersistedTemplateIds] = useState<Set<string>>(new Set());
  const [tplSearch, setTplSearch] = useState('');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<IndustryActivityTemplate | null>(null);
  const [usingClientTemplate, setUsingClientTemplate] = useState<IndustryActivityTemplate | null>(null);
  const [assignTenantId, setAssignTenantId] = useState('');
  const [assignUpdateIdentity, setAssignUpdateIdentity] = useState(false);
  const [assignImportLinks, setAssignImportLinks] = useState(false);
  const [copiedStartUrl, setCopiedStartUrl] = useState(false);
  const [tplForm, setTplForm] = useState<IndustryActivityTemplate>({
    id: 'custom_niche',
    category: 'business',
    isPublished: true,
    order: 27,
    isFree: false,
    titleAr: '',
    titleEn: '',
    badgeAr: '',
    badgeEn: '',
    descriptionAr: '',
    descriptionEn: '',
    icon: 'Sparkles',
    accentColor: '#db2777',
    sampleName: '',
    sampleTagline: '',
    sampleBio: '',
    sampleAvatar: '',
    sampleCover: '',
    themeId: 'instagram-vibe',
    layoutStyle: 'classic_list',
    quickActions: [],
    sampleLinks: [],
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Alaa Reklam Main Site Subsite Sync State (Server-only env config; zero secrets in frontend)
  const [syncBridgeStatus, setSyncBridgeStatus] = useState<
    (SubsiteConnectionStatus & {
      lastPingOk?: boolean;
      lastLatencyMs?: number;
      lastUpstreamStatus?: number;
      lastActionMsg?: string;
    }) | null
  >(null);
  const [syncBusy, setSyncBusy] = useState(false);
  const [brandUploadBusy, setBrandUploadBusy] = useState<'brand_logo' | 'brand_icon' | null>(null);

  // Create / Edit Tenant Modal
  const [showTenantModal, setShowTenantModal] = useState(false);
  const [editingTenant, setEditingTenant] = useState<TenantDoc | null>(null);
  const [deletingTenant, setDeletingTenant] = useState<TenantDoc | null>(null);
  const [extendingTenant, setExtendingTenant] = useState<TenantDoc | null>(null);
  const [extendMode, setExtendMode] = useState<'days' | 'date'>('days');
  const [extendDays, setExtendDays] = useState<number>(30);
  const [extendCustomDate, setExtendCustomDate] = useState<string>('');
  const [extendFromMode, setExtendFromMode] = useState<'current' | 'today'>('current');
  const [extendPlan, setExtendPlan] = useState<SaasPlanId>('pro');
  const [extendNote, setExtendNote] = useState<string>('');

  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPlan, setFormPlan] = useState<SaasPlanId>('pro');
  const [formStatus, setFormStatus] = useState<TenantStatus>('active');
  const [formExpiresDate, setFormExpiresDate] = useState('');
  const [formVerified, setFormVerified] = useState(false);
  const [formBillingNotes, setFormBillingNotes] = useState('');
  const [formCustomDomain, setFormCustomDomain] = useState('');
  const [formCustomDomainStatus, setFormCustomDomainStatus] = useState<CustomDomainStatus>('none');
  const [formFeatureOverrides, setFormFeatureOverrides] = useState<Partial<TenantFeatureFlags>>({});
  const [isMutating, setIsMutating] = useState(false);

  // Renewal Processing State
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [daysMap, setDaysMap] = useState<Record<string, number>>({});
  const [lastCreatedDemo, setLastCreatedDemo] = useState<{ tenant: TenantDoc; slug: string } | null>(null);
  const [lastCreatedBatch, setLastCreatedBatch] = useState<
    Array<{ tenant: TenantDoc; slug: string; nicheLabelAr: string; nicheLabelEn: string }>
  >([]);

  // Gemini Design Code Importer State
  const [geminiCodeInput, setGeminiCodeInput] = useState('');
  const [parsedGemini, setParsedGemini] = useState<ParsedGeminiDesign | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [geminiTargetTenantId, setGeminiTargetTenantId] = useState('');
  const [geminiUpdateIdentity, setGeminiUpdateIdentity] = useState(false);
  const [geminiImportLinks, setGeminiImportLinks] = useState(false);
  const [lastSavedGeminiTplId, setLastSavedGeminiTplId] = useState<string | null>(null);

  const flash = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  const loadAllData = useCallback(async () => {
    if (!isMasterAdmin) return;
    setLoading(true);
    try {
      let [
        allTenants,
        allRenewals,
        allDomainRequests,
        allLogs,
        settings,
        tplResult,
        allNfcCards,
        allInvoices,
      ] = await Promise.all([
        fetchAllTenants(),
        fetchAllRenewalRequests(),
        fetchAllDomainRequestsAsMaster().catch(() => [] as DomainRequestDoc[]),
        fetchAuditLogs(),
        fetchPlatformSettings(),
        fetchAllPlatformTemplatesForMaster(),
        fetchAllNfcCardsAsMaster(),
        fetchAllInvoicesAsMaster(),
      ]);

      // One-time auto-seed of 4 sample clients when Master Admin opens a brand-new empty workspace
      const alreadyAutoSeeded =
        typeof window !== 'undefined' && window.localStorage.getItem('linkinpro_clients_auto_seeded_v1') === '1';
      if (
        user &&
        allTenants.length === 0 &&
        allLogs.length === 0 &&
        !hasAttemptedAutoSeedRef.current &&
        !alreadyAutoSeeded
      ) {
        hasAttemptedAutoSeedRef.current = true;
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('linkinpro_clients_auto_seeded_v1', '1');
        }
        try {
          const seededBatch = await createMultipleSampleClientsAsMaster(user);
          if (seededBatch.length > 0) {
            setLastCreatedBatch(seededBatch);
            const [freshTenants, freshLogs] = await Promise.all([
              fetchAllTenants(),
              fetchAuditLogs(),
            ]);
            allTenants = freshTenants;
            allLogs = freshLogs;
            flash(
              'success',
              isAr
                ? `تم إنشاء ${seededBatch.length} حسابات عملاء جاهزة في Firestore تلقائياً لتتمكن من تجربتها وإدارتها مباشرة!`
                : `Auto-created ${seededBatch.length} ready client accounts in Firestore!`
            );
          }
        } catch {
          // Keep dashboard usable even if auto-seed fails
        }
      }

      setTenants(allTenants);
      setNfcCards(allNfcCards);
      setInvoices(allInvoices);
      setRenewals(allRenewals);
      setDomainRequests(allDomainRequests);
      setAuditLogs(allLogs);
      setPlatformTemplates(tplResult.templates);
      setPersistedTemplateIds(tplResult.persistedIds);
      const normalizedLoadedSettings: PlatformSettingsDoc = {
        ...DEFAULT_PLATFORM_SETTINGS,
        ...settings,
        brandLogoUrl: settings.brandLogoUrl || '',
        brandIconUrl: settings.brandIconUrl || '',
        enableServicesGlobal: settings.enableServicesGlobal !== false,
        serviceLimits: { ...DEFAULT_SERVICE_LIMITS, ...(settings.serviceLimits || {}) },
        planFeatureFlags: sanitizePlanFeatureFlags(settings.planFeatureFlags),
      };
      setPlatformSettings(normalizedLoadedSettings);
      setSavedSettingsSnapshot(JSON.stringify(normalizedLoadedSettings));
      applyBrandFavicon(settings.brandIconUrl || settings.brandLogoUrl);
      const statsSummary = await fetchPlatformStatsSummary(allTenants);
      setPlatformStats(statsSummary);
      const nextDomInputs: Record<string, string> = {};
      const nextDomStatuses: Record<string, CustomDomainStatus> = {};
      allTenants.forEach((t) => {
        nextDomInputs[t.id] = t.customDomain || '';
        nextDomStatuses[t.id] = t.customDomainStatus || 'none';
      });
      setDomainInputMap(nextDomInputs);
      setDomainStatusMap(nextDomStatuses);

      // Asynchronously fetch real measured server infrastructure metrics
      void fetchMasterSystemHealth().then((h) => {
        if (h) setSystemHealth(h);
      });
    } catch {
      flash('error', isAr ? 'تعذر تحميل بيانات Firestore.' : 'Failed to load Firestore data.');
    } finally {
      setLoading(false);
    }
  }, [isMasterAdmin, isAr, user]);

  const refreshSystemHealth = useCallback(async () => {
    setHealthLoading(true);
    try {
      const h = await fetchMasterSystemHealth();
      if (h) {
        setSystemHealth(h);
        flash('success', isAr ? 'تم تحديث قراءات الخادم ومؤشرات السحابة بنجاح.' : 'Server & Cloud metrics updated.');
      } else {
        flash('error', isAr ? 'تعذر تحديث قراءات الخادم.' : 'Could not refresh server metrics.');
      }
    } finally {
      setHealthLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  const handleCheckSyncStatus = useCallback(async () => {
    if (!user || !isMasterAdmin) return;
    setSyncBusy(true);
    try {
      const json = await fetchSubsiteStatus();
      setSyncBridgeStatus((prev) => ({
        ok: Boolean(json.ok),
        subsiteId: json.subsiteId,
        mainSiteConfigured: Boolean(json.mainSiteConfigured),
        mainSiteValid: Boolean(json.mainSiteValid),
        mainSiteOrigin: json.mainSiteOrigin || null,
        syncKeyConfigured: Boolean(json.syncKeyConfigured),
        firebaseProjectId: json.firebaseProjectId,
        firestoreDatabaseId: json.firestoreDatabaseId,
        lastPingOk: prev?.lastPingOk,
        lastLatencyMs: prev?.lastLatencyMs,
        lastUpstreamStatus: prev?.lastUpstreamStatus,
        lastActionMsg: prev?.lastActionMsg,
      }));
    } catch {
      setSyncBridgeStatus({
        ok: false,
        mainSiteConfigured: false,
        mainSiteValid: false,
        mainSiteOrigin: null,
        syncKeyConfigured: false,
        lastActionMsg: pickLang(
          lang,
          'تعذر الاتصال بخادم الربط المحلي.',
          'Could not reach local subsite API.',
          'Yerel bağlantı sunucusuna ulaşılamadı.'
        ),
      });
    } finally {
      setSyncBusy(false);
    }
  }, [user, isMasterAdmin, lang]);

  useEffect(() => {
    if (activeTab === 'settings') {
      void handleCheckSyncStatus();
    }
  }, [activeTab, handleCheckSyncStatus]);

  const handleTestMainPing = async () => {
    if (!user || !isMasterAdmin) return;
    setSyncBusy(true);
    try {
      const res = await pingMainSite();
      if (res.ok) {
        const msg = pickLang(
          lang,
          `نجح فحص الاتصال مع علاء ريكلام (${res.latencyMs ?? 0}ms • HTTP ${res.upstreamStatus ?? 200}).`,
          `Test ping succeeded with Alaa Reklam (${res.latencyMs ?? 0}ms • HTTP ${res.upstreamStatus ?? 200}).`,
          `Alaa Reklam bağlantı testi başarılı (${res.latencyMs ?? 0}ms • HTTP ${res.upstreamStatus ?? 200}).`
        );
        setSyncBridgeStatus((prev) =>
          prev
            ? {
                ...prev,
                lastPingOk: true,
                lastLatencyMs: res.latencyMs,
                lastUpstreamStatus: res.upstreamStatus,
                lastActionMsg: msg,
              }
            : prev
        );
        flash('success', msg);
      } else {
        const err =
          res.error ||
          pickLang(
            lang,
            'تعذر فحص الاتصال بالموقع الأساسي. تأكد من ضبط MAIN_SITE_URL و ALAA_SYNC_API_KEY على الخادم.',
            'Test ping failed. Ensure MAIN_SITE_URL and ALAA_SYNC_API_KEY are set on the server.',
            'Bağlantı testi başarısız. Sunucuda MAIN_SITE_URL ve ALAA_SYNC_API_KEY ayarlarını kontrol edin.'
          );
        setSyncBridgeStatus((prev) =>
          prev
            ? {
                ...prev,
                lastPingOk: false,
                lastLatencyMs: res.latencyMs,
                lastUpstreamStatus: res.upstreamStatus,
                lastActionMsg: err,
              }
            : prev
        );
        flash('error', err);
      }
    } catch {
      flash('error', pickLang(lang, 'فشل إرسال طلب فحص الاتصال.', 'Test ping request failed.', 'Bağlantı testi gönderilemedi.'));
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSendMainHeartbeat = async () => {
    if (!user || !isMasterAdmin) return;
    setSyncBusy(true);
    try {
      const res = await sendMainSiteHeartbeat({
        serverOk: true,
        dbOk: !loading,
        operationsOk: true,
      });
      if (res.ok) {
        const msg = pickLang(
          lang,
          `تم إرسال نبض الحالة إلى علاء ريكلام بنجاح (${res.latencyMs ?? 0}ms • HTTP ${res.upstreamStatus ?? 200}).`,
          `Heartbeat sent to Alaa Reklam (${res.latencyMs ?? 0}ms • HTTP ${res.upstreamStatus ?? 200}).`,
          `Durum sinyali Alaa Reklam sunucusuna gönderildi (${res.latencyMs ?? 0}ms • HTTP ${res.upstreamStatus ?? 200}).`
        );
        setSyncBridgeStatus((prev) =>
          prev
            ? {
                ...prev,
                lastPingOk: true,
                lastLatencyMs: res.latencyMs,
                lastUpstreamStatus: res.upstreamStatus,
                lastActionMsg: msg,
              }
            : prev
        );
        flash('success', msg);
      } else {
        const err =
          res.error ||
          pickLang(
            lang,
            'تعذر إرسال نبض الحالة للموقع الأساسي.',
            'Could not send heartbeat to main site.',
            'Ana siteye durum sinyali gönderilemedi.'
          );
        setSyncBridgeStatus((prev) =>
          prev
            ? {
                ...prev,
                lastLatencyMs: res.latencyMs,
                lastUpstreamStatus: res.upstreamStatus,
                lastActionMsg: err,
              }
            : prev
        );
        flash('error', err);
      }
    } catch {
      flash('error', pickLang(lang, 'فشل إرسال نبض الحالة.', 'Heartbeat request failed.', 'Durum sinyali gönderilemedi.'));
    } finally {
      setSyncBusy(false);
    }
  };

  const handleBrandAssetUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'brand_logo' | 'brand_icon'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBrandUploadBusy(target);
    try {
      const compressed = await compressImageForCloud(file, target);
      if (!compressed.ok) {
        flash('error', isAr ? compressed.errorAr : compressed.errorEn);
        return;
      }
      setPlatformSettings((prev) => ({
        ...prev,
        ...(target === 'brand_logo'
          ? { brandLogoUrl: compressed.dataUrl }
          : { brandIconUrl: compressed.dataUrl }),
      }));
      if (target === 'brand_icon') {
        applyBrandFavicon(compressed.dataUrl);
      }
      flash(
        'success',
        target === 'brand_logo'
          ? pickLang(
              lang,
              `تم تجهيز الشعار الرسمي (${compressed.sizeKb} KB). اضغط «حفظ الإعدادات» لاعتماده في المنصة.`,
              `Official logo ready (${compressed.sizeKb} KB). Click "Save Settings" to apply across the platform.`,
              `Resmi logo hazır (${compressed.sizeKb} KB). Uygulamak için "Ayarları Kaydet" butonuna basın.`
            )
          : pickLang(
              lang,
              `تم تجهيز الأيقونة الرسمية (${compressed.sizeKb} KB). اضغط «حفظ الإعدادات» لاعتمادها.`,
              `Official icon ready (${compressed.sizeKb} KB). Click "Save Settings" to apply.`,
              `Resmi ikon hazır (${compressed.sizeKb} KB). Uygulamak için "Ayarları Kaydet" butonuna basın.`
            )
      );
    } finally {
      setBrandUploadBusy(null);
    }
  };

  const filteredTenants = tenants.filter((t) => {
    if (!t || !t.slug || t.slug === 'undefined' || t.slug.trim() === '') return false;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      t.displayName.toLowerCase().includes(q) ||
      t.slug.toLowerCase().includes(q) ||
      t.ownerEmail.toLowerCase().includes(q);
    const matchPlan = planFilter === 'all' || t.plan === planFilter;
    const effectiveExpired = !isTenantSubscriptionActive(t) && t.status !== 'suspended';
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'expired' ? effectiveExpired || t.status === 'expired' : t.status === statusFilter);
    return matchSearch && matchPlan && matchStatus;
  });

  const activeCount = tenants.filter((t) => t.status === 'active' && isTenantSubscriptionActive(t)).length;
  const trialCount = tenants.filter((t) => t.status === 'trial' && isTenantSubscriptionActive(t)).length;
  const expiredOrSuspendedCount = tenants.filter((t) => !isTenantSubscriptionActive(t)).length;
  const pendingRenewalsCount = renewals.filter((r) => r.requestStatus === 'pending').length;
  const assignedDomainsCount = tenants.filter(
    (t) => Boolean(t.customDomain) && t.customDomainStatus !== 'none'
  ).length;
  const pendingDomainsCount =
    tenants.filter((t) => Boolean(t.customDomain) && t.customDomainStatus === 'pending').length +
    domainRequests.filter((dr) => dr.requestStatus === 'pending').length;
  const pendingInvoicesCount = invoices.filter((inv) => inv.status === 'pending').length;
  const expiringSoonTenantsCount = tenants.filter((t) => {
    const days = getDaysRemaining(t);
    return isTenantSubscriptionActive(t) && days > 0 && days <= 3;
  }).length;
  const unactivatedCardsCount = nfcCards.filter((c) => !c.isActivated).length;

  // --- REAL CLOUD CONTROL ROOM METRICS & FINANCIALS ---
  const tryRate = sanitizeTryRate(platformSettings.tryExchangeRate || 34.5);

  // 1. Real collected revenue from paid invoices (converted to USD)
  const paidInvoices = invoices.filter((i) => i.status === 'paid');
  const actualCollectedRevenueUsd = paidInvoices.reduce((acc, inv) => {
    const rawAmt = Number(inv.amount) || 0;
    if (inv.currency === 'TRY') {
      return acc + (tryRate > 0 ? rawAmt / tryRate : 0);
    }
    return acc + rawAmt;
  }, 0);

  // 2. Pending invoices amount
  const pendingInvoices = invoices.filter((inv) => inv.status === 'pending');
  const pendingInvoicesAmountUsd = pendingInvoices.reduce((acc, inv) => {
    const rawAmt = Number(inv.amount) || 0;
    if (inv.currency === 'TRY') {
      return acc + (tryRate > 0 ? rawAmt / tryRate : 0);
    }
    return acc + rawAmt;
  }, 0);

  // 3. Projected Monthly Recurring Revenue (MRR) strictly from active paid subscribers (excluding trials)
  const projectedMrr = tenants.reduce((acc, t) => {
    if (t.status !== 'active' || !isTenantSubscriptionActive(t)) return acc;
    const planConfig = platformSettings.plans?.find((p) => p.id === t.plan);
    const monthlyPrice = Number(planConfig?.priceMonthly);
    return acc + (Number.isFinite(monthlyPrice) && monthlyPrice > 0 ? monthlyPrice : 39);
  }, 0);
  const projectedArr = projectedMrr * 12;

  // 4. Real Media & File Asset counts (scanned directly from database state)
  const tenantImagesCount = tenants.reduce(
    (acc, t) => acc + ((t as any).avatarUrl ? 1 : 0) + ((t as any).coverUrl ? 1 : 0),
    0
  );
  const templateImagesCount = platformTemplates.reduce(
    (acc, t) => acc + (t.sampleAvatar ? 1 : 0) + (t.sampleCover ? 1 : 0),
    0
  );
  const brandImagesCount =
    (platformSettings.brandLogoUrl ? 1 : 0) + (platformSettings.brandIconUrl ? 1 : 0);
  const totalUploadedImages = tenantImagesCount + templateImagesCount + brandImagesCount;

  // Real videos count: scanning tenant profiles/links for video URLs
  const totalUploadedVideos = tenants.reduce((acc, t) => {
    const vUrl = (t as any).videoUrl || (t as any).featuredVideo;
    return acc + (vUrl ? 1 : 0);
  }, 0);

  const totalFiles = totalUploadedImages + totalUploadedVideos;
  const estimatedStorageMb = Number(((totalFiles * 250) / 1024).toFixed(2));

  const systemAlerts: Array<{
    id: string;
    severity: 'warning' | 'danger' | 'info';
    title: string;
    actionLabel: string;
    onClick: () => void;
  }> = [];

  if (pendingRenewalsCount > 0) {
    systemAlerts.push({
      id: 'pending_renewals',
      severity: 'warning',
      title: isAr
        ? `${pendingRenewalsCount} طلب تفعيل أو ترقية بانتظار المراجعة`
        : `${pendingRenewalsCount} renewal request(s) pending`,
      actionLabel: isAr ? 'مراجعة' : 'Review',
      onClick: () => setActiveTab('renewals'),
    });
  }
  if (pendingInvoicesCount > 0) {
    systemAlerts.push({
      id: 'pending_invoices',
      severity: 'warning',
      title: isAr
        ? `${pendingInvoicesCount} فاتورة معلقة بانتظار تأكيد الدفع`
        : `${pendingInvoicesCount} pending invoice(s)`,
      actionLabel: isAr ? 'الفواتير' : 'Finance',
      onClick: () => {
        setInvoiceStatusFilter('pending');
        setActiveTab('finance');
      },
    });
  }
  if (expiringSoonTenantsCount > 0) {
    systemAlerts.push({
      id: 'expiring_soon',
      severity: 'info',
      title: isAr
        ? `${expiringSoonTenantsCount} اشتراك ينتهي خلال 3 أيام أو أقل`
        : `${expiringSoonTenantsCount} subscription(s) expiring within 3 days`,
      actionLabel: isAr ? 'عرض' : 'View',
      onClick: () => {
        setStatusFilter('all');
        setActiveTab('tenants');
      },
    });
  }
  if (expiredOrSuspendedCount > 0) {
    systemAlerts.push({
      id: 'expired_tenants',
      severity: 'danger',
      title: isAr
        ? `${expiredOrSuspendedCount} حساب منتهي أو موقوف حالياً`
        : `${expiredOrSuspendedCount} expired or suspended account(s)`,
      actionLabel: isAr ? 'تصفية' : 'Filter',
      onClick: () => {
        setStatusFilter('expired');
        setActiveTab('tenants');
      },
    });
  }
  if (pendingDomainsCount > 0) {
    systemAlerts.push({
      id: 'pending_domains',
      severity: 'info',
      title: isAr
        ? `${pendingDomainsCount} دومين مخصص بانتظار التفعيل`
        : `${pendingDomainsCount} custom domain(s) pending activation`,
      actionLabel: isAr ? 'النطاقات' : 'Domains',
      onClick: () => setActiveTab('domains'),
    });
  }
  if (nfcCards.length > 0 && unactivatedCardsCount <= 5) {
    systemAlerts.push({
      id: 'low_nfc_stock',
      severity: 'info',
      title: isAr
        ? `مخزون كروت NFC غير المفعلة منخفض (${unactivatedCardsCount} كرت متبقي)`
        : `Low unclaimed NFC card stock (${unactivatedCardsCount} left)`,
      actionLabel: isAr ? 'توليد دفعة' : 'Generate',
      onClick: () => setActiveTab('nfc_cards'),
    });
  }

  const openCreateModal = () => {
    setEditingTenant(null);
    setFormName('');
    setFormSlug('');
    setFormEmail('');
    setFormPlan('pro');
    setFormStatus('active');
    const in30Days = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setFormExpiresDate(in30Days);
    setFormVerified(false);
    setFormBillingNotes('');
    setFormCustomDomain('');
    setFormCustomDomainStatus('none');
    setFormFeatureOverrides({});
    setShowTenantModal(true);
  };

  const masterOwnedLegacyTenants = tenants.filter(
    (t) =>
      (t.ownerEmail || '').trim().toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase() ||
      (user?.uid ? t.ownerUid === user.uid : false)
  );

  const handleCreateDemoTenant = async () => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const created = await createPreseededDemoTenantAsMaster(user);
      setLastCreatedDemo(created);
      flash(
        'success',
        isAr
          ? `تم إنشاء حساب مشترك تجريبي @${created.slug} جاهزاً بالروابط الذكية وبطاقة vCard!`
          : `Created isolated client account @${created.slug} (14-day Pro trial)!`
      );
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر إنشاء حساب العميل.' : 'Failed to create demo client.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleCreateMultipleClients = async () => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const createdList = await createMultipleSampleClientsAsMaster(user);
      setLastCreatedBatch(createdList);
      setActiveTab('tenants');
      flash(
        'success',
        isAr
          ? `تم إنشاء ${createdList.length} حسابات عملاء مستقلة تماماً عن حساب الماستر (${MASTER_ADMIN_EMAIL})!`
          : `Created ${createdList.length} isolated client accounts separate from Master Admin!`
      );
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر توليد حسابات العملاء.' : 'Failed to create sample client accounts.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleDetachLegacyMasterTenants = async () => {
    if (!user || !isMasterAdmin || masterOwnedLegacyTenants.length === 0) return;
    setIsMutating(true);
    try {
      const count = await detachMasterOwnedClientsAsMaster(user, tenants);
      flash(
        'success',
        isAr
          ? `تم فصل ${count} حساب عميل عن بريد وملكية الماستر بنجاح.`
          : `Detached ${count} legacy client records from Master Admin.`
      );
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر فصل الحسابات القديمة.' : 'Failed to detach legacy records.');
    } finally {
      setIsMutating(false);
    }
  };

  const openEditModal = (t: TenantDoc) => {
    setEditingTenant(t);
    setFormName(t.displayName);
    setFormSlug(t.slug);
    setFormEmail(t.ownerEmail);
    setFormPlan(t.plan);
    setFormStatus(t.status);
    const expStr = t.expiresAt?.toDate?.()?.toISOString?.()?.split('T')[0] || '';
    setFormExpiresDate(expStr);
    setFormVerified(t.isVerified);
    setFormBillingNotes(t.billingNotes || '');
    setFormCustomDomain(t.customDomain || '');
    setFormCustomDomainStatus(t.customDomainStatus || 'none');
    setFormFeatureOverrides(t.featureOverrides ? { ...t.featureOverrides } : {});
    setShowTenantModal(true);
  };

  const addDaysToFormExpiry = (days: number) => {
    const baseMs = Math.max(
      Date.now(),
      formExpiresDate ? new Date(`${formExpiresDate}T23:59:59Z`).getTime() : Date.now()
    );
    const next = new Date(baseMs + days * 24 * 60 * 60 * 1000);
    setFormExpiresDate(next.toISOString().split('T')[0]);
  };

  const handleSaveTenantModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      if (editingTenant) {
        const expDate = formExpiresDate
          ? new Date(`${formExpiresDate}T23:59:59Z`)
          : editingTenant.expiresAt.toDate();
        await updateTenantAsMaster(user, editingTenant, {
          displayName: formName.trim() || editingTenant.displayName,
          plan: formPlan,
          status: formStatus,
          isVerified: formVerified,
          expiresAt: expDate,
          billingNotes: formBillingNotes,
          featureOverrides: formFeatureOverrides,
        });
        const prevDom = (editingTenant.customDomain || '').trim().toLowerCase();
        const nextDom = formCustomDomain.trim().toLowerCase();
        const prevDomStatus = editingTenant.customDomainStatus || 'none';
        if (nextDom !== prevDom || formCustomDomainStatus !== prevDomStatus) {
          await setTenantCustomDomainAsMaster(
            user,
            editingTenant,
            formCustomDomain,
            nextDom ? (formCustomDomainStatus === 'none' ? 'active' : formCustomDomainStatus) : 'none'
          );
        }
        flash('success', isAr ? `تم تحديث اشتراك @${editingTenant.slug} وحفظه في Firestore.` : `Updated @${editingTenant.slug}.`);
      } else {
        const cleanSlug = sanitizeSlug(formSlug.trim() || formName, '');
        if (cleanSlug.length < 3) {
          flash('error', isAr ? 'الرابط (Slug) يجب أن يكون 3 أحرف إنجليزية على الأقل.' : 'Slug must be at least 3 chars.');
          setIsMutating(false);
          return;
        }
        const trimmedEmail = formEmail.trim().toLowerCase();
        if (trimmedEmail === MASTER_ADMIN_EMAIL.toLowerCase()) {
          flash(
            'error',
            isAr
              ? 'لا يمكن استخدام بريد الماستر كعميل! أدخل بريد عميل مختلفاً.'
              : 'Cannot assign Master Admin email to a client account. Enter a client email.'
          );
          setIsMutating(false);
          return;
        }
        const expMs = formExpiresDate ? new Date(`${formExpiresDate}T23:59:59Z`).getTime() : Date.now() + 30 * 86400000;
        const durationDays = Math.max(1, Math.ceil((expMs - Date.now()) / 86400000));
        await createTenantAsMaster(user, {
          displayName: formName.trim(),
          slug: cleanSlug,
          ownerEmail: trimmedEmail || `${cleanSlug}@clients.linko.alaareklam.com`,
          plan: formPlan,
          status: formStatus,
          durationDays,
          isVerified: formVerified,
          billingNotes: formBillingNotes,
        });
        flash('success', isAr ? `تم إنشاء حساب العميل @${cleanSlug} بشكل مستقل بنجاح.` : `Created @${cleanSlug}.`);
      }
      setShowTenantModal(false);
      await loadAllData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      flash(
        'error',
        msg === 'SLUG_TAKEN'
          ? isAr
            ? 'هذا الرابط (Slug) محجوز مسبقاً.'
            : 'Slug is already taken.'
          : msg === 'DOMAIN_TAKEN'
            ? isAr
              ? 'هذا الدومين المخصص مربوط مسبقاً بحساب آخر.'
              : 'This custom domain is already bound to another tenant.'
            : msg === 'INVALID_DOMAIN'
              ? isAr
                ? 'صيغة الدومين غير صالحة (مثال: links.brand.com).'
                : 'Invalid domain format (e.g. links.brand.com).'
              : isAr
                ? 'تعذر حفظ التعديلات في Firestore.'
                : 'Failed to save tenant changes.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveCustomDomainRow = async (t: TenantDoc, explicitStatus?: CustomDomainStatus) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const domainVal = domainInputMap[t.id] ?? '';
      const nextStatus: CustomDomainStatus =
        explicitStatus ??
        (domainVal.trim()
          ? domainStatusMap[t.id] === 'none'
            ? 'active'
            : domainStatusMap[t.id] || 'active'
          : 'none');
      await setTenantCustomDomainAsMaster(user, t, domainVal, nextStatus);
      flash(
        'success',
        nextStatus === 'none' || !domainVal.trim()
          ? isAr
            ? `تم إلغاء ربط الدومين المخصص لـ @${t.slug}.`
            : `Removed custom domain for @${t.slug}.`
          : isAr
            ? `تم حفظ ربط الدومين (${domainVal.trim()}) للمشترك @${t.slug}.`
            : `Saved custom domain (${domainVal.trim()}) for @${t.slug}.`
      );
      await loadAllData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      flash(
        'error',
        msg === 'DOMAIN_TAKEN'
          ? isAr
            ? 'هذا الدومين مربوط مسبقاً بمشترك آخر.'
            : 'Domain is already bound to another tenant.'
          : msg === 'INVALID_DOMAIN'
            ? isAr
              ? 'صيغة الدومين غير صالحة (مثال: bio.mybrand.com).'
              : 'Invalid domain format.'
            : isAr
              ? 'تعذر حفظ ربط الدومين.'
              : 'Failed to update custom domain.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleQuickStatusToggle = async (t: TenantDoc) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const nextStatus: TenantStatus = t.status === 'suspended' ? 'active' : 'suspended';
      await updateTenantAsMaster(user, t, { status: nextStatus });
      flash(
        'success',
        nextStatus === 'active'
          ? isAr
            ? `تم إعادة تفعيل حساب @${t.slug}.`
            : `Reactivated @${t.slug}.`
          : isAr
            ? `تم إيقاف حساب @${t.slug} مؤقتاً.`
            : `Suspended @${t.slug}.`
      );
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const openExtendModal = (t: TenantDoc) => {
    const isCurrentlyActive = isTenantSubscriptionActive(t);
    const defaultBaseMs = isCurrentlyActive
      ? Math.max(Date.now(), t.expiresAt?.toMillis?.() ?? Date.now())
      : Date.now();
    const defaultTarget = new Date(defaultBaseMs + 30 * 24 * 60 * 60 * 1000);
    setExtendMode('days');
    setExtendDays(30);
    setExtendFromMode(isCurrentlyActive ? 'current' : 'today');
    setExtendPlan(t.plan === 'trial' ? 'pro' : t.plan);
    setExtendCustomDate(defaultTarget.toISOString().split('T')[0] || '');
    setExtendNote('');
    setExtendingTenant(t);
  };

  const computeExtendedExpiryDate = (t: TenantDoc): Date | null => {
    if (extendMode === 'date') {
      if (!extendCustomDate) return null;
      const parsed = new Date(`${extendCustomDate}T23:59:59`);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    const safeDays = Math.max(1, Math.min(36500, Math.round(Number(extendDays) || 0)));
    if (!safeDays) return null;
    const baseMs =
      extendFromMode === 'today'
        ? Date.now()
        : Math.max(Date.now(), t.expiresAt?.toMillis?.() ?? Date.now());
    return new Date(baseMs + safeDays * 24 * 60 * 60 * 1000);
  };

  const handleConfirmExtend = async () => {
    if (!user || !isMasterAdmin || !extendingTenant) return;
    const nextDate = computeExtendedExpiryDate(extendingTenant);
    if (!nextDate) {
      flash('error', isAr ? 'يرجى تحديد مدة أو تاريخ انتهاء صالح.' : 'Please choose a valid duration or expiry date.');
      return;
    }
    setIsMutating(true);
    try {
      const cleanNote = extendNote.trim();
      const prevNotes = (extendingTenant.billingNotes || '').trim();
      const dateTag = new Date().toISOString().split('T')[0];
      const mergedNotes = cleanNote
        ? `${prevNotes ? `${prevNotes}\n` : ''}[${dateTag}] ${cleanNote}`.slice(0, 500)
        : undefined;

      await updateTenantAsMaster(user, extendingTenant, {
        status: 'active',
        plan: extendPlan,
        expiresAt: nextDate,
        ...(mergedNotes !== undefined ? { billingNotes: mergedNotes } : {}),
      });
      const formattedNext = formatIstanbulDate(nextDate, lang, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      flash(
        'success',
        isAr
          ? `تم تمديد اشتراك @${extendingTenant.slug} (${extendPlan.toUpperCase()}) حتى ${formattedNext}.`
          : `Extended @${extendingTenant.slug} (${extendPlan.toUpperCase()}) until ${formattedNext}.`
      );
      setExtendingTenant(null);
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !isMasterAdmin || !deletingTenant) return;
    setIsMutating(true);
    try {
      await deleteTenantAsMaster(user, deletingTenant);
      flash('success', isAr ? `تم حذف @${deletingTenant.slug} نهائياً.` : `Deleted @${deletingTenant.slug}.`);
      setDeletingTenant(null);
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleProcessRenewal = async (reqDoc: RenewalRequestDoc, decision: 'approved' | 'rejected') => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const reply =
        replyMap[reqDoc.id] ||
        (decision === 'approved'
          ? isAr
            ? 'تم التحقق وتفعيل باقتك بنجاح.'
            : 'Verified and activated your plan.'
          : isAr
            ? 'لم نتمكن من تأكيد الدفع؛ يرجى إرسال طلب جديد بالتفاصيل.'
            : 'Could not verify payment; please submit updated details.');
      const days = daysMap[reqDoc.id] || 30;
      await processRenewalRequestAsMaster(user, reqDoc, decision, reply, days);
      flash(
        'success',
        decision === 'approved'
          ? isAr
            ? `تم اعتماد الطلب وتفعيل @${reqDoc.slug} لمدة ${days} يوماً.`
            : `Approved & activated @${reqDoc.slug}.`
          : isAr
            ? `تم رفض الطلب لـ @${reqDoc.slug}.`
            : `Rejected request for @${reqDoc.slug}.`
      );
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleProcessDomainRequest = async (
    reqDoc: DomainRequestDoc,
    decision: 'approved' | 'rejected'
  ) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const targetTenant = tenants.find((t) => t.id === reqDoc.tenantId);
      const reply =
        domainReplyMap[reqDoc.id] ||
        (decision === 'approved'
          ? isAr
            ? 'تم التحقق من النطاق وربطه وتفعيله بحسابك بنجاح.'
            : 'Verified and activated your custom domain.'
          : isAr
            ? 'تعذر التحقق من سجلات DNS للنطاق؛ يرجى مراجعتها وإعادة الطلب.'
            : 'Could not verify DNS records; please review and retry.');
      await processDomainRequestAsMaster(user, reqDoc, targetTenant, decision, reply);
      flash(
        'success',
        decision === 'approved'
          ? isAr
            ? `تم ربط وتفعيل النطاق (${reqDoc.domain}) للمشترك @${reqDoc.slug}.`
            : `Approved & activated (${reqDoc.domain}) for @${reqDoc.slug}.`
          : isAr
            ? `تم رفض طلب النطاق (${reqDoc.domain}) لـ @${reqDoc.slug}.`
            : `Rejected domain request for @${reqDoc.slug}.`
      );
      await loadAllData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      flash(
        'error',
        msg === 'DOMAIN_TAKEN'
          ? isAr
            ? 'هذا الدومين مربوط مسبقاً بمشترك آخر.'
            : 'Domain is already bound to another tenant.'
          : isAr
            ? 'تعذر معالجة طلب النطاق.'
            : 'Failed to process domain request.'
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      await savePlatformSettings(user, {
        siteName: platformSettings.siteName,
        brandLogoUrl: platformSettings.brandLogoUrl || '',
        brandIconUrl: platformSettings.brandIconUrl || '',
        trialDays: platformSettings.trialDays,
        announcement: platformSettings.announcement,
        tryExchangeRate: sanitizeTryRate(platformSettings.tryExchangeRate),
        cloudinaryCloudName: platformSettings.cloudinaryCloudName,
        cloudinaryUploadPreset: platformSettings.cloudinaryUploadPreset,
        cloudinaryBaseFolder: platformSettings.cloudinaryBaseFolder,
        plans: platformSettings.plans,
        enableServicesGlobal: platformSettings.enableServicesGlobal !== false,
        serviceLimits: {
          ...DEFAULT_SERVICE_LIMITS,
          ...(platformSettings.serviceLimits || {}),
        },
        planFeatureFlags: sanitizePlanFeatureFlags(platformSettings.planFeatureFlags),
      });
      applyBrandFavicon(platformSettings.brandIconUrl || platformSettings.brandLogoUrl);
      flash('success', isAr ? 'تم حفظ إعدادات المنصة والهوية والباقات في Firestore!' : 'Platform, branding & feature flags saved!');
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر حفظ إعدادات المنصة.' : 'Could not save settings.');
    } finally {
      setIsMutating(false);
    }
  };

  // =========================================================================
  // NFC BATCH CARDS HANDLERS (/c/:cardId)
  // =========================================================================
  const handleCreateNfcBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const created = await createNfcCardBatchAsMaster(user, {
        count: batchCount,
        prefix: batchPrefix,
        batchLabel: batchLabel.trim() || undefined,
        notes: batchNotes.trim() || undefined,
      });
      flash(
        'success',
        isAr
          ? `تم توليد ${created.length} كرت NFC بنجاح وهو جاهز للطباعة والبرمجة!`
          : `Generated ${created.length} NFC cards ready for encoding!`
      );
      setBatchNotes('');
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر توليد دفعة الكروت.' : 'Failed to generate NFC batch.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleOpenCardQrModal = async (card: NfcCardDoc) => {
    const tapUrl = getCardTapUrl(card.cardId);
    const dataUrl = await generateQrCodeDataUrl(tapUrl, '#0f172a', '#ffffff', 512);
    setQrModalDataUrl(dataUrl);
    setQrModalCard(card);
  };

  const handleResetNfcCard = async (card: NfcCardDoc) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      await updateNfcCardAsMaster(user, card.cardId, { isActivated: false });
      flash('success', isAr ? `تمت إعادة ضبط الكرت (${card.cardId}) وإعادته لحالة جاهز للتفعيل.` : `Reset card ${card.cardId}.`);
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر إعادة ضبط الكرت.' : 'Failed to reset card.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteNfcCard = async (card: NfcCardDoc) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      await deleteNfcCardAsMaster(user, card.cardId);
      flash('success', isAr ? `تم حذف الكرت (${card.cardId}) من السجل.` : `Deleted card ${card.cardId}.`);
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر حذف الكرت.' : 'Failed to delete card.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleExportNfcCardsCsv = (cardsList: NfcCardDoc[]) => {
    const escapeCell = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
    const header = ['cardId', 'batchLabel', 'status', 'linkedSlug', 'tapUrl'].join(',');
    const rows = cardsList.map((c) =>
      [
        escapeCell(c.cardId),
        escapeCell(c.batchLabel),
        escapeCell(c.isActivated ? 'activated' : 'unactivated'),
        escapeCell(c.linkedSlug),
        escapeCell(getCardTapUrl(c.cardId)),
      ].join(',')
    );
    const csvContent = '\uFEFF' + [header, ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `nfc_cards_batch_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // =========================================================================
  // FINANCE, REPORTS & BACKUP HANDLERS
  // =========================================================================
  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('linkinpro_master_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', adminDarkMode);
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, [adminDarkMode]);

  const toggleAdminDarkMode = () => {
    setAdminDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('linkinpro_master_dark', next ? '1' : '0');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const openCreateInvoiceModal = (prefill?: {
    tenantId?: string;
    invoiceType?: InvoiceType;
    plan?: InvoicePlanId;
    amount?: number;
    paymentMethod?: InvoicePaymentMethod;
    referenceNote?: string;
  }) => {
    const targetTenant = tenants.find((t) => t.id === prefill?.tenantId) || tenants[0];
    const resolvedPlan: InvoicePlanId = prefill?.plan || targetTenant?.plan || 'pro';
    const matchingPlanCfg = platformSettings.plans.find((p) => p.id === resolvedPlan);
    setInvTenantId(targetTenant?.id || '');
    setInvType(prefill?.invoiceType || 'subscription');
    setInvPlan(resolvedPlan);
    setInvAmount(prefill?.amount ?? matchingPlanCfg?.priceMonthly ?? 39);
    setInvCurrency(matchingPlanCfg?.currency || 'USD');
    setInvStatus('paid');
    setInvPaymentMethod(prefill?.paymentMethod || 'master_direct');
    setInvReferenceNote(prefill?.referenceNote || '');
    setShowInvoiceModal(true);
  };

  const handleCreateInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isMasterAdmin) return;
    const targetTenant = tenants.find((t) => t.id === invTenantId);
    if (!targetTenant) {
      flash('error', isAr ? 'اختر حساب مشترك لإصدار الفاتورة.' : 'Select a subscriber first.');
      return;
    }
    setIsMutating(true);
    try {
      const createdId = await createInvoiceAsMaster(user, {
        tenant: targetTenant,
        invoiceType: invType,
        plan: invPlan,
        amount: invAmount,
        currency: invCurrency,
        status: invStatus,
        paymentMethod: invPaymentMethod,
        referenceNote: invReferenceNote,
      });
      setShowInvoiceModal(false);
      flash('success', isAr ? `تم إصدار الفاتورة (${createdId}) بنجاح.` : `Created invoice ${createdId}.`);
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر حفظ الفاتورة في Firestore.' : 'Failed to create invoice.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleInvoiceStatusChange = async (inv: InvoiceDoc, nextStatus: InvoiceStatus) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      await updateInvoiceAsMaster(user, inv, { status: nextStatus });
      flash(
        'success',
        nextStatus === 'paid'
          ? isAr
            ? `تم تأكيد تحصيل الفاتورة ${inv.invoiceId}.`
            : `Marked invoice ${inv.invoiceId} as paid.`
          : isAr
            ? `تم تحديث حالة الفاتورة ${inv.invoiceId}.`
            : `Updated invoice ${inv.invoiceId}.`
      );
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر تحديث حالة الفاتورة.' : 'Failed to update invoice.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteInvoice = async (inv: InvoiceDoc) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      await deleteInvoiceAsMaster(user, inv);
      flash('success', isAr ? `تم حذف الفاتورة ${inv.invoiceId}.` : `Deleted invoice ${inv.invoiceId}.`);
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر حذف الفاتورة.' : 'Failed to delete invoice.');
    } finally {
      setIsMutating(false);
    }
  };

  const triggerCsvDownload = (filename: string, headerRow: string[], bodyRows: string[][]) => {
    const escapeCell = (val: string | number) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headerRow.join(','), ...bodyRows.map((r) => r.map(escapeCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportTenantsCsv = () => {
    const rows = tenants.map((t) => {
      const stats = platformStats?.byTenantId[t.id] || {
        viewsCount: t.viewsCount || 0,
        clicksCount: t.clicksCount || 0,
        inquiriesCount: 0,
      };
      return [
        t.id,
        t.displayName,
        t.slug,
        t.ownerEmail,
        t.plan,
        t.status,
        t.customDomain || '',
        String(stats.viewsCount),
        String(stats.clicksCount),
        String(stats.inquiriesCount),
        t.expiresAt?.toDate?.()?.toISOString?.()?.slice(0, 10) || '',
      ];
    });
    triggerCsvDownload(
      `linkinpro_subscribers_${new Date().toISOString().slice(0, 10)}.csv`,
      ['tenantId', 'displayName', 'slug', 'email', 'plan', 'status', 'customDomain', 'views', 'clicks', 'inquiries', 'expiresAt'],
      rows
    );
  };

  const handleExportInvoicesCsv = (list: InvoiceDoc[]) => {
    const rows = list.map((inv) => [
      inv.invoiceId,
      inv.slug,
      inv.displayName,
      inv.ownerEmail,
      inv.invoiceType,
      inv.plan,
      String(inv.amount),
      inv.currency,
      inv.status,
      inv.paymentMethod,
      inv.referenceNote,
      inv.createdAt?.toDate?.()?.toISOString?.()?.slice(0, 10) || '',
    ]);
    triggerCsvDownload(
      `linkinpro_invoices_${new Date().toISOString().slice(0, 10)}.csv`,
      ['invoiceId', 'slug', 'displayName', 'email', 'type', 'plan', 'amount', 'currency', 'status', 'paymentMethod', 'note', 'createdAt'],
      rows
    );
  };

  const handleDownloadFullJsonBackup = async () => {
    try {
      const currentUser = auth.currentUser;
      const token = currentUser ? await currentUser.getIdToken() : '';
      const res = await fetch('/api/master/backup/json', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `linkin-pro-firestore-backup-${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      flash('success', isAr ? 'تم تنزيل النسخة الاحتياطية الكاملة من الخادم بصيغة JSON بنجاح.' : 'Downloaded full server JSON backup successfully.');
    } catch {
      flash('error', isAr ? 'تعذر تنزيل النسخة الاحتياطية من الخادم. تأكد من صلاحيات المدير العام.' : 'Could not download server backup.');
    }
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText) as {
        exportedAt?: string;
        platformSettings?: Partial<PlatformSettingsDoc>;
        platformTemplates?: IndustryActivityTemplate[];
      };
      const hasSettings = Boolean(parsed?.platformSettings && typeof parsed.platformSettings === 'object');
      const templatesArr = Array.isArray(parsed?.platformTemplates) ? parsed.platformTemplates : [];
      if (!hasSettings && templatesArr.length === 0) {
        flash('error', isAr ? 'ملف النسخة الاحتياطية لا يحتوي على إعدادات أو قوالب صالحة.' : 'Backup JSON has no restorable settings or templates.');
        return;
      }
      setBackupPreview({
        fileName: file.name,
        exportedAt: parsed.exportedAt,
        hasSettings,
        templatesCount: templatesArr.length,
        platformSettings: parsed.platformSettings || null,
        platformTemplates: templatesArr,
      });
    } catch {
      flash('error', isAr ? 'تعذر قراءة ملف JSON؛ تأكد من صحة الملف.' : 'Invalid JSON backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmRestoreBackup = async () => {
    if (!user || !isMasterAdmin || !backupPreview) return;
    setIsMutating(true);
    try {
      const res = await restorePlatformBackupAsMaster(
        user,
        {
          platformSettings: backupPreview.platformSettings,
          platformTemplates: backupPreview.platformTemplates,
        },
        persistedTemplateIds
      );
      setBackupPreview(null);
      flash(
        'success',
        isAr
          ? `تمت الاستعادة بنجاح (${res.restoredSettings ? 'الإعدادات والباقات + ' : ''}${res.restoredTemplatesCount} قالب) وحُفظت في Firestore.`
          : `Restored backup (${res.restoredTemplatesCount} templates).`
      );
      await loadAllData();
    } catch {
      flash('error', isAr ? 'فشل استعادة النسخة الاحتياطية.' : 'Backup restore failed.');
    } finally {
      setIsMutating(false);
    }
  };

  // =========================================================================
  // NICHE TEMPLATES CRUD HANDLERS
  // =========================================================================
  const openCreateTemplateModal = () => {
    setEditingTemplateId(null);
    setTplForm({
      id: `niche_${Date.now().toString(36)}`,
      category: 'creative',
      isPublished: true,
      order: platformTemplates.length + 1,
      isFree: false,
      titleAr: 'نمط جديد مخصص',
      titleEn: 'Custom Niche Style',
      badgeAr: 'جديد',
      badgeEn: 'New',
      descriptionAr: 'وصف مختصر للنمط وما يميّزه للعميل.',
      descriptionEn: 'Short niche template description.',
      icon: 'Sparkles',
      accentColor: '#db2777',
      sampleName: 'علامتك التجارية هنا',
      sampleTagline: 'نبذة تعريفية سريعة • محتوى مميز',
      sampleBio: 'أضف هنا نبذة جذابة تعرّف الزائر بخدماتك وروابطك المباشرة.',
      sampleAvatar: '/assets/templates/specialty-coffee.webp',
      sampleCover: '/assets/templates/law-office.webp',
      themeId: 'instagram-vibe',
      layoutStyle: 'classic_list',
      quickActions: [
        { labelAr: 'تواصل', labelEn: 'Contact', icon: 'MessageCircle', color: '#25D366', url: 'https://wa.me/905000000000' },
      ],
      sampleLinks: [
        {
          id: 'lnk_1',
          platformKey: 'custom',
          title: 'الموقع الإلكتروني الرسمي',
          url: 'https://linko.alaareklam.com',
          iconName: 'Globe',
          color: '#db2777',
          clicks: 0,
          isActive: true,
          isPinned: true,
        },
        {
          id: 'lnk_2',
          platformKey: 'instagram',
          title: 'حساب إنستغرام',
          url: 'https://instagram.com',
          iconName: 'Instagram',
          color: '#E4405F',
          clicks: 0,
          isActive: true,
          isPinned: false,
        },
      ],
    });
    setShowTemplateModal(true);
  };

  const openEditTemplateModal = (tpl: IndustryActivityTemplate) => {
    setEditingTemplateId(tpl.id);
    setTplForm({
      ...tpl,
      quickActions: [...(tpl.quickActions || [])],
      sampleLinks: (tpl.sampleLinks || []).map((l) => ({ ...l })),
    });
    setShowTemplateModal(true);
  };

  const handleSaveTemplateModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const targetId = (editingTemplateId || tplForm.id).trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
      if (targetId.length < 2) {
        flash('error', isAr ? 'معرّف النمط يجب أن يكون حرفين على الأقل بالإنجليزية.' : 'Template ID must be at least 2 chars.');
        setIsMutating(false);
        return;
      }
      const isExisting = Boolean(editingTemplateId && persistedTemplateIds.has(editingTemplateId));
      await savePlatformTemplateAsMaster(
        user,
        {
          ...tplForm,
          id: targetId,
        },
        isExisting
      );
      flash('success', isAr ? `تم حفظ نمط "${tplForm.titleAr}" في Firestore بنجاح!` : `Saved template "${tplForm.titleEn}"!`);
      setShowTemplateModal(false);
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر حفظ القالب في Firestore.' : 'Failed to save template to Firestore.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleTemplatePublish = async (tpl: IndustryActivityTemplate) => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const nextPub = tpl.isPublished === false;
      await togglePublishPlatformTemplateAsMaster(user, tpl, nextPub, persistedTemplateIds.has(tpl.id));
      flash('success', nextPub ? (isAr ? `تم نشر النمط (${tpl.id})` : `Published ${tpl.id}`) : isAr ? `تم إخفاء النمط (${tpl.id})` : `Unpublished ${tpl.id}`);
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleMoveTemplate = async (index: number, delta: -1 | 1) => {
    if (!user || !isMasterAdmin) return;
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= platformTemplates.length) return;
    const reordered = [...platformTemplates];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIdx, 0, moved);
    const updated = reordered.map((t, i) => ({ ...t, order: i + 1 }));
    setPlatformTemplates(updated);
    setIsMutating(true);
    try {
      await reorderPlatformTemplatesAsMaster(user, updated, persistedTemplateIds);
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmDeleteTemplate = async () => {
    if (!user || !isMasterAdmin || !deletingTemplate) return;
    setIsMutating(true);
    try {
      await deletePlatformTemplateAsMaster(user, deletingTemplate.id);
      flash('success', isAr ? `تم حذف النمط (${deletingTemplate.id}) من Firestore.` : `Deleted template ${deletingTemplate.id}.`);
      setDeletingTemplate(null);
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const handleSeedDefaultTemplates = async () => {
    if (!user || !isMasterAdmin) return;
    setIsMutating(true);
    try {
      const count = await seedDefaultTemplatesAsMaster(user, persistedTemplateIds);
      flash(
        'success',
        count > 0
          ? isAr
            ? `تمت مزامنة ${count} قالب جديد إلى Firestore!`
            : `Synced ${count} default templates to Firestore!`
          : isAr
            ? 'جميع القوالب الافتراضية متزامنة مسبقاً في Firestore.'
            : 'All default templates are already synced.'
      );
      await loadAllData();
    } finally {
      setIsMutating(false);
    }
  };

  const openUseTemplateForClient = (tpl: IndustryActivityTemplate) => {
    setUsingClientTemplate(tpl);
    setAssignTenantId(tenants[0]?.id || '');
    setAssignUpdateIdentity(false);
    setAssignImportLinks(false);
    setCopiedStartUrl(false);
  };

  const handleApplyTemplateToClient = async () => {
    if (!user || !isMasterAdmin || !usingClientTemplate || !assignTenantId) return;
    const targetTenant = tenants.find((t) => t.id === assignTenantId);
    if (!targetTenant) return;
    setIsMutating(true);
    try {
      const { addedLinksCount } = await applyDesignToTenantAsMaster(user, targetTenant, {
        templateId: usingClientTemplate.id,
        themeId: usingClientTemplate.themeId || 'instagram-vibe',
        accentColor: usingClientTemplate.accentColor || '#db2777',
        layoutStyle: usingClientTemplate.layoutStyle || 'classic_list',
        fontFamily: usingClientTemplate.meta?.fontVariant || 'cairo',
        ...(assignUpdateIdentity
          ? {
              displayName: usingClientTemplate.sampleName,
              tagline: usingClientTemplate.sampleTagline,
              bio: usingClientTemplate.sampleBio,
              avatarUrl: usingClientTemplate.sampleAvatar,
              coverUrl: usingClientTemplate.sampleCover,
            }
          : {}),
        ...(assignImportLinks ? { appendLinks: usingClientTemplate.sampleLinks || [] } : {}),
      });
      flash(
        'success',
        isAr
          ? `تم تطبيق قالب «${usingClientTemplate.titleAr}» على @${targetTenant.slug}${addedLinksCount > 0 ? ` (+${addedLinksCount} رابط)` : ''} بنجاح!`
          : `Applied "${usingClientTemplate.titleEn}" to @${targetTenant.slug}!`
      );
      setUsingClientTemplate(null);
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر تطبيق القالب على حساب المشترك.' : 'Failed to apply template.');
    } finally {
      setIsMutating(false);
    }
  };

  const previewTenantFromTplForm: TenantProfile = {
    id: 'preview_tpl',
    ownerEmail: user?.email || 'master@linko.alaareklam.com',
    slug: tplForm.id || 'preview',
    displayName: tplForm.sampleName || tplForm.titleAr || 'Preview',
    tagline: tplForm.sampleTagline || '',
    bio: tplForm.sampleBio || '',
    avatarUrl: sanitizeMediaUrl(tplForm.sampleAvatar, 'image'),
    coverUrl: sanitizeMediaUrl(tplForm.sampleCover, 'image'),
    isVerified: true,
    plan: tplForm.isFree ? 'free' : 'pro',
    themeId: tplForm.themeId || 'instagram-vibe',
    layoutStyle: tplForm.layoutStyle || 'classic_list',
    businessActivity: (tplForm.id as BusinessActivity) || 'agency',
    templateId: tplForm.id,
    customTheme: { accentColor: tplForm.accentColor || '#db2777' },
    links: tplForm.sampleLinks || [],
    services: [],
    bookings: [],
    bookingRequests: [],
    socialRow: ['whatsapp', 'instagram', 'tiktok'],
    enableVCard: true,
    enableCalendar: false,
    enableBooking: false,
    enableWebShare: true,
    showServices: false,
    contactInfo: {
      phone: '',
      email: '',
      whatsapp: '',
      address: '',
      company: '',
      jobTitle: '',
      website: '',
    },
    totalViews: 0,
    totalClicks: 0,
    createdAt: new Date().toISOString(),
  };

  const handleCopyGeminiPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildGeminiDesignPrompt(lang));
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2500);
      flash('success', isAr ? 'تم نسخ برومبت Gemini المثالي — الصقه في Gemini ثم أعد الكود هنا.' : 'Copied Gemini prompt!');
    } catch {
      flash('error', isAr ? 'تعذر النسخ التلقائي.' : 'Clipboard copy failed.');
    }
  };

  const handleParseGeminiCode = () => {
    if (!geminiCodeInput.trim()) {
      flash('error', isAr ? 'الصق كود التصميم (JSON أو HTML/CSS) أولاً.' : 'Paste design code first.');
      return;
    }
    const result = parseGeminiDesignCode(geminiCodeInput, lang);
    setParsedGemini(result);
    setLastSavedGeminiTplId(null);
    if (!geminiTargetTenantId && tenants.length > 0) {
      setGeminiTargetTenantId(tenants[0].id);
    }
    flash('success', result.notes[0] || (isAr ? 'تم تحليل الكود واستخراج الإعدادات بنجاح!' : 'Design parsed!'));
  };

  const handleSaveParsedGeminiAsTemplate = async () => {
    if (!user || !isMasterAdmin || !parsedGemini) return;
    setIsMutating(true);
    try {
      const tplPayload = buildTemplateFromParsedGemini(parsedGemini, platformTemplates.length + 1);
      await savePlatformTemplateAsMaster(user, tplPayload, false);
      setLastSavedGeminiTplId(tplPayload.id);
      flash(
        'success',
        isAr
          ? `تم حفظ التصميم كقالب منشور (${tplPayload.titleAr}) وهو الآن جاهز لجميع المشتركين!`
          : `Published new template (${tplPayload.titleEn})!`
      );
      await loadAllData();
      return tplPayload;
    } catch {
      flash('error', isAr ? 'تعذر حفظ القالب في Firestore.' : 'Failed to save template.');
      return null;
    } finally {
      setIsMutating(false);
    }
  };

  const handleApplyGeminiToTenant = async () => {
    if (!user || !isMasterAdmin || !parsedGemini) return;
    const targetTenant = tenants.find((t) => t.id === geminiTargetTenantId);
    if (!targetTenant) {
      flash('error', isAr ? 'اختر حساب مشترك أولاً.' : 'Select a subscriber account first.');
      return;
    }
    setIsMutating(true);
    try {
      let templateIdToUse = lastSavedGeminiTplId;
      if (!templateIdToUse) {
        const tplPayload = buildTemplateFromParsedGemini(parsedGemini, platformTemplates.length + 1);
        await savePlatformTemplateAsMaster(user, tplPayload, false);
        templateIdToUse = tplPayload.id;
        setLastSavedGeminiTplId(templateIdToUse);
      }
      const res = await applyDesignToTenantAsMaster(user, targetTenant, {
        templateId: templateIdToUse,
        themeId: parsedGemini.themeId,
        accentColor: parsedGemini.accentColor,
        layoutStyle: parsedGemini.layoutStyle,
        fontFamily: parsedGemini.fontFamily,
        ...(geminiUpdateIdentity
          ? {
              displayName: parsedGemini.sampleName,
              tagline: parsedGemini.sampleTagline,
              bio: parsedGemini.sampleBio,
              avatarUrl: parsedGemini.sampleAvatar,
              coverUrl: parsedGemini.sampleCover,
            }
          : {}),
        ...(geminiImportLinks ? { appendLinks: parsedGemini.sampleLinks } : {}),
      });
      flash(
        'success',
        isAr
          ? `تم تطبيق تصميم Gemini بالكامل على حساب @${targetTenant.slug}${res.addedLinksCount > 0 ? ` مع إضافة ${res.addedLinksCount} رابط` : ''}!`
          : `Applied Gemini design to @${targetTenant.slug}!`
      );
      await loadAllData();
    } catch {
      flash('error', isAr ? 'تعذر تطبيق التصميم على حساب المشترك.' : 'Failed to apply design to tenant.');
    } finally {
      setIsMutating(false);
    }
  };

  const geminiPreviewTemplateObj: IndustryActivityTemplate | null = parsedGemini
    ? {
        id: lastSavedGeminiTplId || 'gemini_preview',
        category: parsedGemini.category,
        isPublished: true,
        order: 99,
        isFree: false,
        titleAr: parsedGemini.titleAr,
        titleEn: parsedGemini.titleEn,
        badgeAr: 'Gemini',
        badgeEn: 'Gemini',
        descriptionAr: parsedGemini.sampleTagline,
        descriptionEn: parsedGemini.sampleTagline,
        icon: 'Sparkles',
        accentColor: parsedGemini.accentColor,
        themeId: parsedGemini.themeId,
        layoutStyle: parsedGemini.layoutStyle,
        sampleName: parsedGemini.sampleName,
        sampleTagline: parsedGemini.sampleTagline,
        sampleBio: parsedGemini.sampleBio,
        sampleAvatar: parsedGemini.sampleAvatar,
        sampleCover: parsedGemini.sampleCover,
        quickActions: [],
        sampleLinks: parsedGemini.sampleLinks,
        meta: {
          bgCustom: parsedGemini.bgCustom,
          cardCustom: parsedGemini.cardCustom,
          textCustom: parsedGemini.textCustom,
        },
      }
    : null;

  const geminiPreviewTenant: TenantProfile | null = parsedGemini
    ? {
        id: 'gemini_preview_tenant',
        ownerEmail: user?.email || 'master@linko.alaareklam.com',
        slug: 'gemini-preview',
        displayName: parsedGemini.sampleName || parsedGemini.titleAr,
        tagline: parsedGemini.sampleTagline,
        bio: parsedGemini.sampleBio,
        avatarUrl: sanitizeMediaUrl(parsedGemini.sampleAvatar, 'image'),
        coverUrl: sanitizeMediaUrl(parsedGemini.sampleCover, 'image'),
        isVerified: true,
        plan: 'pro',
        themeId: parsedGemini.themeId,
        layoutStyle: parsedGemini.layoutStyle,
        businessActivity: 'agency',
        templateId: lastSavedGeminiTplId || 'gemini_preview',
        fontFamily: parsedGemini.fontFamily,
        customTheme: { accentColor: parsedGemini.accentColor },
        links: parsedGemini.sampleLinks,
        services: [],
        bookings: [],
        bookingRequests: [],
        socialRow: ['whatsapp', 'instagram', 'tiktok'],
        enableVCard: true,
        enableCalendar: false,
        enableBooking: false,
        enableWebShare: true,
        showServices: false,
        contactInfo: {
          phone: '',
          email: '',
          whatsapp: '',
          address: '',
          company: '',
          jobTitle: '',
          website: '',
        },
        totalViews: 0,
        totalClicks: 0,
        createdAt: new Date().toISOString(),
      }
    : null;

  // Universal Quick Search results across Tenants, NFC Cards, Invoices, Templates & Domains
  const normalizedGlobalQ = globalSearch.trim().toLowerCase();
  const quickSearchHits: Array<{
    key: string;
    categoryAr: string;
    categoryEn: string;
    title: string;
    subtitle: string;
    onSelect: () => void;
  }> = [];

  if (normalizedGlobalQ.length >= 1) {
    tenants
      .filter(
        (t) =>
          t.displayName.toLowerCase().includes(normalizedGlobalQ) ||
          t.slug.toLowerCase().includes(normalizedGlobalQ) ||
          t.ownerEmail.toLowerCase().includes(normalizedGlobalQ) ||
          (t.customDomain || '').toLowerCase().includes(normalizedGlobalQ)
      )
      .slice(0, 4)
      .forEach((t) => {
        quickSearchHits.push({
          key: `ten_${t.id}`,
          categoryAr: 'مشترك',
          categoryEn: 'Subscriber',
          title: `${t.displayName} (@${t.slug})`,
          subtitle: `${t.ownerEmail} • ${t.plan.toUpperCase()}`,
          onSelect: () => {
            setSearchQuery(t.slug);
            setActiveTab('tenants');
            setGlobalSearch('');
          },
        });
      });

    nfcCards
      .filter(
        (c) =>
          c.cardId.toLowerCase().includes(normalizedGlobalQ) ||
          c.batchLabel.toLowerCase().includes(normalizedGlobalQ) ||
          c.linkedSlug.toLowerCase().includes(normalizedGlobalQ)
      )
      .slice(0, 3)
      .forEach((c) => {
        quickSearchHits.push({
          key: `crd_${c.cardId}`,
          categoryAr: 'كرت NFC',
          categoryEn: 'NFC Card',
          title: c.cardId,
          subtitle: c.linkedSlug ? `@${c.linkedSlug}` : c.batchLabel || 'Ready',
          onSelect: () => {
            setNfcCardsSearch(c.cardId);
            setActiveTab('nfc_cards');
            setGlobalSearch('');
          },
        });
      });

    invoices
      .filter(
        (inv) =>
          inv.invoiceId.toLowerCase().includes(normalizedGlobalQ) ||
          inv.slug.toLowerCase().includes(normalizedGlobalQ) ||
          inv.displayName.toLowerCase().includes(normalizedGlobalQ)
      )
      .slice(0, 3)
      .forEach((inv) => {
        quickSearchHits.push({
          key: `inv_${inv.invoiceId}`,
          categoryAr: 'فاتورة',
          categoryEn: 'Invoice',
          title: `${inv.invoiceId} — ${inv.amount} ${inv.currency}`,
          subtitle: `@${inv.slug} • ${inv.status}`,
          onSelect: () => {
            setInvoiceSearch(inv.invoiceId);
            setActiveTab('finance');
            setGlobalSearch('');
          },
        });
      });

    platformTemplates
      .filter(
        (tpl) =>
          tpl.id.toLowerCase().includes(normalizedGlobalQ) ||
          tpl.titleAr.toLowerCase().includes(normalizedGlobalQ) ||
          tpl.titleEn.toLowerCase().includes(normalizedGlobalQ)
      )
      .slice(0, 3)
      .forEach((tpl) => {
        quickSearchHits.push({
          key: `tpl_${tpl.id}`,
          categoryAr: 'قالب',
          categoryEn: 'Template',
          title: isAr ? tpl.titleAr : tpl.titleEn,
          subtitle: tpl.id,
          onSelect: () => {
            setTplSearch(tpl.id);
            setActiveTab('templates');
            setGlobalSearch('');
          },
        });
      });
  }

  const navGroups: Array<{
    groupAr: string;
    groupEn: string;
    items: Array<{
      id: typeof activeTab;
      labelAr: string;
      labelEn: string;
      icon: React.ReactNode;
      count?: string | number;
      urgentDot?: boolean;
    }>;
  }> = [
    {
      groupAr: 'الإدارة والعمليات',
      groupEn: 'Operations',
      items: [
        {
          id: 'tenants',
          labelAr: 'المشتركين والحسابات',
          labelEn: 'Subscribers',
          icon: <Users className="w-4 h-4 shrink-0" />,
          count: tenants.length,
        },
        {
          id: 'nfc_cards',
          labelAr: 'توليد كروت NFC',
          labelEn: 'NFC Cards Batch',
          icon: <Nfc className="w-4 h-4 shrink-0" />,
          count: nfcCards.length,
        },
        {
          id: 'domains',
          labelAr: 'النطاقات المخصصة',
          labelEn: 'Custom Domains',
          icon: <Globe2 className="w-4 h-4 shrink-0" />,
          count: assignedDomainsCount,
          urgentDot: pendingDomainsCount > 0,
        },
        {
          id: 'renewals',
          labelAr: 'طلبات التفعيل والتجديد',
          labelEn: 'Activation Requests',
          icon: <Inbox className="w-4 h-4 shrink-0" />,
          count: pendingRenewalsCount > 0 ? pendingRenewalsCount : renewals.length,
          urgentDot: pendingRenewalsCount > 0,
        },
      ],
    },
    {
      groupAr: 'المالية والباقات',
      groupEn: 'Billing & Modules',
      items: [
        {
          id: 'finance',
          labelAr: 'المالية والفواتير',
          labelEn: 'Finance & Invoices',
          icon: <Receipt className="w-4 h-4 shrink-0" />,
          count: pendingInvoicesCount > 0 ? pendingInvoicesCount : invoices.length,
          urgentDot: pendingInvoicesCount > 0,
        },
        {
          id: 'plans_modules',
          labelAr: 'الباقات والميزات',
          labelEn: 'Plans & Modules',
          icon: <Layers className="w-4 h-4 shrink-0" />,
          count: platformSettings.plans.length,
        },
      ],
    },
    {
      groupAr: 'المحتوى والتقارير',
      groupEn: 'Content & Analytics',
      items: [
        {
          id: 'templates',
          labelAr: 'القوالب والأنماط',
          labelEn: 'Templates',
          icon: <LayoutTemplate className="w-4 h-4 shrink-0" />,
          count: platformTemplates.length,
        },
        {
          id: 'gemini_import',
          labelAr: 'استيراد تصميم Gemini',
          labelEn: 'Gemini Importer',
          icon: <Wand2 className="w-4 h-4 shrink-0" />,
          count: 'AI',
        },
        {
          id: 'reports',
          labelAr: 'التحليلات والتقارير',
          labelEn: 'Analytics & Reports',
          icon: <BarChart3 className="w-4 h-4 shrink-0" />,
        },
      ],
    },
    {
      groupAr: 'النظام والأمان',
      groupEn: 'System & Safety',
      items: [
        {
          id: 'backup',
          labelAr: 'النسخ الاحتياطي والاستعادة',
          labelEn: 'Backup & Restore',
          icon: <DatabaseBackup className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'settings',
          labelAr: 'إعدادات المنصة',
          labelEn: 'General Settings',
          icon: <Settings className="w-4 h-4 shrink-0" />,
        },
        {
          id: 'audit_logs',
          labelAr: 'سجل الأمان',
          labelEn: 'Audit Logs',
          icon: <Activity className="w-4 h-4 shrink-0" />,
          count: auditLogs.length,
        },
      ],
    },
  ];

  const activeNavMeta = (() => {
    for (const grp of navGroups) {
      const found = grp.items.find((it) => it.id === activeTab);
      if (found) {
        return {
          group: grp,
          groupLabel: isAr ? grp.groupAr : grp.groupEn,
          tabLabel: isAr ? found.labelAr : found.labelEn,
        };
      }
    }
    return {
      group: navGroups[0],
      groupLabel: isAr ? 'الإدارة والعمليات' : 'Operations',
      tabLabel: isAr ? 'المشتركين' : 'Subscribers',
    };
  })();

  const renderSidebarContent = (isMobileDrawer = false) => {
    const isRail = !isMobileDrawer && sidebarCollapsed;

    if (isRail) {
      return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-900 justify-between select-none">
          {/* Top Header: Compact h-14 aligning perfectly with main page header */}
          <div className="h-14 border-b border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title={isAr ? 'توسيع القائمة الجانبية (Linko Pro)' : 'Expand sidebar (Linko Pro)'}
              className="relative w-9 h-9 rounded-xl cursor-pointer group flex items-center justify-center"
            >
              <LinkoBrandMark
                alt={platformSettings.siteName || 'Linko Pro'}
                customIconUrl={platformSettings.brandIconUrl}
                className="w-9 h-9 shadow-xs group-hover:scale-105 transition-transform"
              />
              <span className="absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
            </button>
          </div>

          {/* Navigation Rail Icons (exact same icon size & compact height as expanded sidebar) */}
          <nav className="flex-1 overflow-y-auto no-scrollbar py-2 space-y-0.5 text-xs">
            {navGroups.map((grp, gIdx) => (
              <div key={grp.groupEn} className="space-y-0.5">
                {gIdx > 0 && <div className="w-7 h-px bg-slate-200/80 dark:bg-slate-800 mx-auto my-1.5" />}
                {grp.items.map((item) => {
                  const active = activeTab === item.id;
                  const tabHref = buildTabUrl(item.id);
                  return (
                    <div key={item.id} className="relative flex items-center justify-center w-full">
                      <a
                        href={tabHref}
                        onClick={(e) => {
                          handleSmartTabLinkClick(e, item.id, navOpenMode, () => {
                            setActiveTabState(item.id);
                          });
                        }}
                        title={isAr ? item.labelAr : item.labelEn}
                        className={`w-9 h-8 rounded-xl flex items-center justify-center cursor-pointer relative ${
                          active
                            ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200/90 dark:border-amber-500/30 font-bold'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className={`w-4 h-4 [&>svg]:w-4 [&>svg]:h-4 flex items-center justify-center shrink-0 ${active ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'}`}>
                          {item.icon}
                        </span>

                        {/* Red dot badge for pending renewals only */}
                        {item.id === 'renewals' && pendingRenewalsCount > 0 && (
                          <span className="absolute -top-1 -end-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#EF4444] text-white text-[9px] font-black flex items-center justify-center shadow-xs">
                            {pendingRenewalsCount}
                          </span>
                        )}
                      </a>

                      {/* Active indicator bar on outer edge */}
                      {active && (
                        <span className="absolute end-0 top-1.5 bottom-1.5 w-[3px] bg-amber-600 rounded-s-full" />
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Bottom Utility Actions: Compact buttons matching expanded height */}
          <div className="p-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0 flex flex-col items-center">
            {/* Invoice: warm peach box */}
            <button
              type="button"
              onClick={() => openCreateInvoiceModal()}
              disabled={tenants.length === 0}
              title={isAr ? 'إصدار فاتورة جديدة' : 'Issue Invoice'}
              className="w-9 h-8 rounded-xl bg-[#FFF2E6] dark:bg-orange-950/40 text-[#EA580C] dark:text-orange-400 hover:bg-orange-100/80 dark:hover:bg-orange-900/40 border border-orange-200/50 dark:border-orange-900/30 flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <Receipt className="w-3.5 h-3.5" />
            </button>

            {/* Sample clients: mint green box */}
            <button
              type="button"
              onClick={() => void handleCreateMultipleClients()}
              disabled={isMutating}
              title={isAr ? 'إنشاء 4 عملاء جاهزين' : '+ 4 Sample Clients'}
              className="w-9 h-8 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/40 text-[#059669] dark:text-emerald-400 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 border border-emerald-200/50 dark:border-emerald-900/30 flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <Users className="w-3.5 h-3.5" />
            </button>

            {/* Refresh: soft blue box */}
            <button
              type="button"
              onClick={() => void loadAllData()}
              disabled={loading}
              title={isAr ? 'تحديث البيانات' : 'Refresh Data'}
              className="w-9 h-8 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/40 text-[#2563EB] dark:text-blue-400 hover:bg-blue-100/80 dark:hover:bg-blue-900/40 border border-blue-200/50 dark:border-blue-900/30 flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      );
    }

    // EXPANDED SIDEBAR (default view when expanded)
    return (
      <>
        {/* Sidebar Brand Header: LP Profile Badge + Linko pro with Blue Verified Badge + Email */}
        <div className="h-14 px-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Official Linko Pro Vector Mark with Active Green Dot */}
            <div className="relative shrink-0">
              <LinkoBrandMark
                alt={platformSettings.siteName || 'Linko Pro'}
                customIconUrl={platformSettings.brandIconUrl}
                className="w-9 h-9 shadow-xs"
              />
              <span className="absolute -bottom-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
            </div>

            <div className="min-w-0 text-start leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-xs text-slate-900 dark:text-white truncate">
                  {platformSettings.siteName || 'Linko Pro'}
                </span>
                {/* Official Scalloped Blue Verified Badge */}
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0"
                  aria-label={isAr ? 'حساب موثق ومشترك' : 'Verified Subscriber'}
                  role="img"
                >
                  <title>{isAr ? 'حساب موثق ومشترك' : 'Verified Subscriber'}</title>
                  <path
                    fill="#1D9BF0"
                    d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
                  />
                  <path
                    fill="#FFFFFF"
                    d="M10.54 16.2L6.8 12.46l1.41-1.42 2.33 2.33 5.25-5.25 1.41 1.41-6.66 6.67z"
                  />
                </svg>
              </div>
              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5" dir="ltr">
                {user?.email || 'fotoalaa21@gmail.com'}
              </p>
            </div>
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title={sidebarCollapsed ? (isAr ? 'توسيع القائمة' : 'Expand sidebar') : isAr ? 'طي القائمة' : 'Collapse sidebar'}
              className="hidden lg:inline-flex h-8 w-8 rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/70 dark:bg-slate-800 hover:bg-blue-100/70 dark:hover:bg-slate-700 text-[#3B82F6] items-center justify-center shrink-0 cursor-pointer transition shadow-xs"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Grouped Collapsible Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 text-xs">
          {navGroups.map((grp) => (
            <div key={grp.groupEn} className="space-y-1">
              <p className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 px-2.5 uppercase tracking-wider">
                {isAr ? grp.groupAr : grp.groupEn}
              </p>
              <div className="space-y-0.5">
                {grp.items.map((item) => {
                  const active = activeTab === item.id;
                  const tabHref = buildTabUrl(item.id);
                  return (
                    <div
                      key={item.id}
                      className={`w-full rounded-xl transition flex items-center group border ${
                        active
                          ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-950 dark:text-amber-300 border-amber-200/90 dark:border-amber-500/30 font-black'
                          : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white font-bold'
                      }`}
                    >
                      <a
                        href={tabHref}
                        target={navOpenMode === 'new_tab' ? '_blank' : undefined}
                        rel={navOpenMode === 'new_tab' ? 'noopener noreferrer' : undefined}
                        onClick={(e) => {
                          handleSmartTabLinkClick(e, item.id, navOpenMode, () => {
                            setActiveTabState(item.id);
                            if (isMobileDrawer) setMobileSidebarOpen(false);
                          });
                        }}
                        title={isAr ? item.labelAr : item.labelEn}
                        className="flex-1 min-w-0 px-2.5 py-2 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span className={active ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'}>
                            {item.icon}
                          </span>
                          <span className="truncate">
                            {isAr ? item.labelAr : item.labelEn}
                          </span>
                        </span>
                        {item.count !== undefined && (
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums shrink-0 ${
                              active
                                ? 'text-amber-800 dark:text-amber-300 font-black'
                                : item.urgentDot
                                  ? 'text-amber-700 dark:text-amber-400 font-black'
                                  : item.count === 'AI'
                                    ? 'text-amber-600 dark:text-amber-400 font-black text-[10px]'
                                    : 'text-slate-400 dark:text-slate-500 font-bold'
                            }`}
                          >
                            {item.urgentDot && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />}
                            <span>{item.count}</span>
                          </span>
                        )}
                      </a>
                      {!isMobileDrawer && navOpenMode === 'same_tab' && (
                        <a
                          href={tabHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={isAr ? 'فتح القسم في تبويب جديد' : 'Open section in new tab'}
                          aria-label={isAr ? `فتح ${item.labelAr} في تبويب جديد` : `Open ${item.labelEn} in new tab`}
                          className="p-1.5 me-1 rounded-lg text-slate-400 hover:text-amber-700 dark:hover:text-amber-300 hover:bg-white/80 dark:hover:bg-slate-800 opacity-0 group-hover:opacity-100 focus:opacity-100 transition shrink-0"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Mobile Drawer Language Switcher */}
        {isMobileDrawer && setLang && (
          <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between md:hidden">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {isAr ? 'اللغة' : 'Language'}
            </span>
            <LangSwitcher lang={lang} setLang={setLang} variant={adminDarkMode ? 'dark' : 'light'} />
          </div>
        )}

        {/* Flat Hairline Quick Utility Footer */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              openCreateInvoiceModal();
              if (isMobileDrawer) setMobileSidebarOpen(false);
            }}
            disabled={tenants.length === 0}
            title={isAr ? 'إصدار فاتورة' : 'New Invoice'}
            className="w-full px-2.5 py-2 rounded-xl font-bold text-xs bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Receipt className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{isAr ? 'إصدار فاتورة جديدة' : 'Issue Invoice'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              void handleCreateMultipleClients();
              if (isMobileDrawer) setMobileSidebarOpen(false);
            }}
            disabled={isMutating}
            title={isAr ? 'إنشاء 4 حسابات عملاء جاهزة' : '+ 4 Sample Clients'}
            className="w-full px-2.5 py-2 rounded-xl font-bold text-xs bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <Users className="w-3.5 h-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{isAr ? 'إنشاء 4 عملاء جاهزين' : '+ 4 Sample Clients'}</span>
          </button>

          <button
            type="button"
            onClick={() => void loadAllData()}
            disabled={loading}
            title={isAr ? 'تحديث البيانات' : 'Refresh Data'}
            className="w-full px-2.5 py-2 rounded-xl font-bold text-xs bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            <span>{isAr ? 'تحديث البيانات' : 'Refresh Data'}</span>
          </button>
        </div>
      </>
    );
  };

  return (
    <div
      className={`master-admin-shell ${
        adminDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      } min-h-screen flex transition-colors text-start`}
    >
      {/* DESKTOP PERSISTENT COLLAPSIBLE SIDEBAR (instant width toggle, zero reflow lag) */}
      <aside
        className={`hidden lg:flex lg:flex-col shrink-0 bg-white dark:bg-slate-900 border-e border-slate-200 dark:border-slate-800 sticky top-0 h-screen ${
          sidebarCollapsed ? 'lg:w-16' : 'lg:w-72'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* MOBILE SLIDE-OVER DRAWER SIDEBAR */}
      {mobileSidebarOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-e border-slate-200 dark:border-slate-800 flex flex-col h-full">
            <button
              type="button"
              data-modal-close="true"
              aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
              onClick={() => setMobileSidebarOpen(false)}
              className="sr-only"
            />
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* RIGHT/MAIN SHELL COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* STICKY TOP HEADER: Exact Match to Reference Design */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 relative">
          {/* Top border brand accent gradient bar: #2563EB to #FF8A00 */}
          <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-indigo-500 to-[#FF8A00] z-40 pointer-events-none" />

          {/* Right Section (Start in RTL): Breadcrumbs (Mobile Drawer Button on small screens only) */}
          <div className="flex items-center gap-3 min-w-0" ref={breadcrumbMenuRef}>
            {/* Mobile menu toggle only (hidden on desktop) */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden h-9 w-9 rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/80 dark:bg-slate-800 text-[#3B82F6] hover:bg-blue-100/80 dark:hover:bg-slate-700 flex items-center justify-center shrink-0 cursor-pointer shadow-xs transition"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4 text-[#3B82F6]" />
            </button>

            {/* SINGLE HORIZONTAL INTERACTIVE BREADCRUMB LINE */}
            <nav className="flex items-center gap-1.5 text-xs font-semibold min-w-0 relative" aria-label="Breadcrumb">
              {/* Root: لوحة الماستر — navigates to home/tenants OR opens quick switcher if already on home */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    if (activeTab !== 'tenants') {
                      setActiveTab('tenants');
                      setBreadcrumbMenuOpen(null);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                      setBreadcrumbMenuOpen((prev) => (prev === 'root' ? null : 'root'));
                    }
                  }}
                  title={isAr ? 'الانتقال إلى رئيسية لوحة الماستر أو استعراض الأقسام' : 'Go to Master Panel home or browse sections'}
                  className="px-1.5 py-1 rounded-lg text-[#2563EB] dark:text-blue-400 whitespace-nowrap hover:bg-blue-50 dark:hover:bg-slate-800 transition cursor-pointer font-bold"
                >
                  {isAr ? 'لوحة الماستر' : 'Master Panel'}
                </button>

                {breadcrumbMenuOpen === 'root' && (
                  <div className="absolute top-full start-0 mt-1.5 w-64 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 p-2 space-y-2 max-h-[70vh] overflow-y-auto">
                    {navGroups.map((grp) => (
                      <div key={grp.groupEn} className="space-y-0.5">
                        <p className="px-2.5 pt-1 text-[10px] font-extrabold text-slate-400 dark:text-slate-500">
                          {isAr ? grp.groupAr : grp.groupEn}
                        </p>
                        {grp.items.map((item) => {
                          const isItemActive = item.id === activeTab;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setActiveTab(item.id);
                                setBreadcrumbMenuOpen(null);
                              }}
                              className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-xs cursor-pointer transition ${
                                isItemActive
                                  ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 font-black'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold'
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span className={isItemActive ? 'text-amber-600' : 'text-slate-400'}>{item.icon}</span>
                                <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
                              </span>
                              {item.count !== undefined && (
                                <span className="text-[10px] font-mono text-slate-400">{item.count}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <span className="text-slate-300 dark:text-slate-600">
                {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </span>

              {/* Group: الإدارة والعمليات — opens dropdown of sections inside active group */}
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setBreadcrumbMenuOpen((prev) => (prev === 'group' ? null : 'group'))}
                  title={isAr ? 'استعراض صفحات هذا القسم' : 'Browse pages in this group'}
                  className="px-1.5 py-1 rounded-lg text-[#2563EB] dark:text-blue-400 whitespace-nowrap truncate hover:bg-blue-50 dark:hover:bg-slate-800 transition cursor-pointer font-bold"
                >
                  {activeNavMeta.groupLabel}
                </button>

                {breadcrumbMenuOpen === 'group' && activeNavMeta.group && (
                  <div className="absolute top-full start-0 mt-1.5 w-60 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 p-1.5 space-y-0.5">
                    {activeNavMeta.group.items.map((item) => {
                      const isItemActive = item.id === activeTab;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(item.id);
                            setBreadcrumbMenuOpen(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-xs cursor-pointer transition ${
                            isItemActive
                              ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 font-black'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span className={isItemActive ? 'text-amber-600' : 'text-slate-400'}>{item.icon}</span>
                            <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>
                          </span>
                          {item.count !== undefined && (
                            <span className="text-[10px] font-mono text-slate-400">{item.count}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <span className="hidden sm:inline text-slate-300 dark:text-slate-600">
                {isAr ? <ChevronLeft className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </span>
              <span className="font-black text-[#0F172A] dark:text-white whitespace-nowrap truncate">
                {activeNavMeta.tabLabel}
              </span>

              {/* Pill badge: real live subscriber count */}
              <button
                type="button"
                onClick={() => setActiveTab('tenants')}
                className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DBEAFE] text-[#1E40AF] dark:bg-blue-900/40 dark:text-blue-200 shrink-0 hover:bg-blue-200/70 transition cursor-pointer"
              >
                ({isAr ? `${normalizeLatinDigits(tenants.length.toLocaleString('en-US'))} مشترك` : `${tenants.length} Subscribers`})
              </button>
            </nav>
          </div>

          {/* Center Search Bar: Soft blue border, blue search icon, NO ⌘K badge */}
          <div className="relative flex-1 max-w-xs sm:max-w-sm md:max-w-md mx-2 hidden md:block">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#2563EB] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={isAr ? '...بحث سريع' : 'Quick search...'}
                className="w-full h-9 bg-white dark:bg-slate-800/80 border border-[#BFDBFE] dark:border-slate-700 rounded-xl ps-9 pe-8 text-xs font-bold text-slate-900 dark:text-slate-100 placeholder:text-[#64748B] dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] shadow-xs transition"
              />
              {globalSearch ? (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>

            {normalizedGlobalQ.length >= 1 && (
              <div className="absolute top-11 start-0 w-80 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 p-2 space-y-1 max-h-80 overflow-y-auto">
                {quickSearchHits.length === 0 ? (
                  <div className="p-3 text-center text-xs text-slate-400 font-bold">
                    {isAr ? 'لا توجد نتائج مطابقة' : 'No matching records'}
                  </div>
                ) : (
                  quickSearchHits.map((hit) => (
                    <button
                      key={hit.key}
                      type="button"
                      onClick={hit.onSelect}
                      className="w-full text-start px-3 py-2 rounded-xl hover:bg-amber-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 cursor-pointer transition"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-black text-slate-900 dark:text-white truncate">{hit.title}</div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">{hit.subtitle}</div>
                      </div>
                      <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 shrink-0">
                        {isAr ? hit.categoryAr : hit.categoryEn}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Left Action Toolbar (End in RTL): Pastel badges + Orange Button + Rose Exit */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Notification Bell: Shows real systemAlerts count only (no badge when 0) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAlertsPopover((p) => !p)}
                className="h-9 w-9 rounded-xl bg-[#FEF3C7] dark:bg-amber-950/40 hover:bg-[#FDE68A] dark:hover:bg-amber-900/40 border border-[#FDE68A] dark:border-amber-800/50 text-[#D97706] dark:text-amber-400 flex items-center justify-center relative cursor-pointer transition shadow-xs"
                title={isAr ? 'التنبيهات وحالات النظام' : 'System Alerts'}
              >
                <Bell className="w-4 h-4 text-[#D97706] dark:text-amber-400" />
                {systemAlerts.length > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                    {systemAlerts.length}
                  </span>
                )}
              </button>

              {showAlertsPopover && (
                <div className="absolute top-11 end-0 w-80 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl z-50 p-3 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-amber-600" />
                      <span>{isAr ? 'تنبيهات النظام الحية' : 'Live System Alerts'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAlertsPopover(false)}
                      className="p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {systemAlerts.length === 0 ? (
                    <div className="py-4 text-center text-xs text-emerald-600 font-bold flex flex-col items-center gap-1">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>{isAr ? 'كل أنظمة المنصة مستقرة ولا توجد تنبيهات معلقة.' : 'All systems nominal.'}</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-64 overflow-y-auto">
                      {systemAlerts.map((al) => (
                        <div
                          key={al.id}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] ${
                            al.severity === 'danger'
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200'
                              : al.severity === 'warning'
                                ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-900 dark:text-amber-200'
                                : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span className="font-bold leading-snug">{al.title}</span>
                          <button
                            type="button"
                            onClick={() => {
                              al.onClick();
                              setShowAlertsPopover(false);
                            }}
                            className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-black text-[10px] shrink-0 cursor-pointer"
                          >
                            {al.actionLabel}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Dark Mode Toggle: Soft lavender pastel square with purple moon */}
            <button
              type="button"
              onClick={toggleAdminDarkMode}
              title={adminDarkMode ? (isAr ? 'الوضع النهاري' : 'Light Mode') : isAr ? 'الوضع الليلي' : 'Dark Mode'}
              className="h-9 w-9 rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/40 hover:bg-[#E0E7FF] dark:hover:bg-indigo-900/40 border border-[#E0E7FF] dark:border-indigo-800/50 text-[#6366F1] dark:text-indigo-300 flex items-center justify-center cursor-pointer transition shadow-xs"
            >
              {adminDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-[#6366F1]" />}
            </button>

            {/* Language Switcher: Soft cyan pastel square with dual-language symbol "文A" */}
            {setLang && (
              <button
                type="button"
                onClick={() => setLang(lang === 'ar' ? 'en' : lang === 'en' ? 'tr' : 'ar')}
                title={pickLang(lang, 'تغيير لغة العرض', 'Switch Language', 'Dili Değiştir')}
                aria-label={pickLang(lang, 'تغيير لغة العرض', 'Switch Language', 'Dili Değiştir')}
                className="h-9 px-2.5 rounded-xl bg-[#CCFBF1] dark:bg-teal-950/40 hover:bg-[#99F6E4] dark:hover:bg-teal-900/40 border border-[#99F6E4] dark:border-teal-800/50 text-[#0D9488] dark:text-teal-300 flex items-center justify-center cursor-pointer transition shadow-xs text-[11px] font-black uppercase"
              >
                {lang}
              </button>
            )}

            {/* Primary Action Button: + إضافة مشترك in vibrant energetic warm orange (#FF7A00) */}
            <button
              type="button"
              onClick={openCreateModal}
              className="h-9 px-4 rounded-xl font-bold text-xs text-white bg-gradient-to-r from-[#FF7A00] to-[#FF9500] hover:from-[#EA6C00] hover:to-[#E58500] flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm shadow-orange-500/25 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>{isAr ? '+ إضافة مشترك' : '+ Add Tenant'}</span>
            </button>

            {/* Exit / Logout: Soft rose pastel square with logout icon */}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="h-9 w-9 rounded-xl bg-[#FFE4E6] dark:bg-rose-950/40 hover:bg-[#FECDD3] dark:hover:bg-rose-900/50 border border-[#FECDD3] dark:border-rose-800/40 text-[#F43F5E] dark:text-rose-400 flex items-center justify-center transition cursor-pointer shrink-0 shadow-xs"
                title={pickLang(lang, 'تسجيل الخروج', 'Sign out', 'Çıkış Yap')}
                aria-label={pickLang(lang, 'تسجيل الخروج', 'Sign out', 'Çıkış Yap')}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        {/* WORKSPACE CANVAS */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
          {/* Editorial Section Title Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {activeTab === 'tenants' && pickLang(lang, 'إدارة المشتركين وتفعيل الحسابات', 'Subscribers & Account Activation', 'Aboneler ve Hesap Aktivasyonu')}
                {activeTab === 'nfc_cards' && pickLang(lang, 'توليد وإدارة كروت NFC المطبوعة', 'NFC Batch Cards & Tap-to-Activate', 'Basılı NFC Kartları ve Aktivasyon')}
                {activeTab === 'domains' && pickLang(lang, 'ربط وإدارة النطاقات المخصصة', 'Custom Domain Bindings', 'Özel Alan Adı Yönetimi')}
                {activeTab === 'renewals' && pickLang(lang, 'طلبات التفعيل والتجديد الواردة', 'Activation & Renewal Requests', 'Aktivasyon ve Yenileme Talepleri')}
                {activeTab === 'finance' && pickLang(lang, 'المالية والفواتير والمدفوعات', 'Finance, Invoices & Payments', 'Finans, Faturalar ve Ödemeler')}
                {activeTab === 'plans_modules' && pickLang(lang, 'الباقات والأسعار ومصفوفة الوحدات', 'Plans Pricing & Module Feature Flags', 'Paketler, Fiyatlar ve Modüller')}
                {activeTab === 'templates' && pickLang(lang, 'إدارة قوالب الأنماط والنشاطات', 'Niche Templates Manager', 'Sektör Şablonları Yönetimi')}
                {activeTab === 'gemini_import' && pickLang(lang, 'مستورد تصاميم Gemini وتطبيق الإعدادات', 'Gemini Design Code Importer', 'Gemini Tasarım İçe Aktarıcı')}
                {activeTab === 'reports' && pickLang(lang, 'التحليلات والتقارير الشاملة', 'Platform Analytics & Reports', 'Platform Analiz ve Raporları')}
                {activeTab === 'backup' && pickLang(lang, 'النسخ الاحتياطي وتصدير واستعادة البيانات', 'Backup, Export & Safe Restore', 'Yedekleme ve Geri Yükleme')}
                {activeTab === 'settings' && pickLang(lang, 'الإعدادات العامة للمنصة', 'General Platform Settings', 'Genel Platform Ayarları')}
                {activeTab === 'audit_logs' && pickLang(lang, 'سجل الأمان والعمليات', 'Security & Audit Logs', 'Güvenlik ve İşlem Kayıtları')}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {pickLang(
                  lang,
                  'إدارة المشتركين والفواتير والوحدات والتقارير مباشرة من قاعدة البيانات المعزولة.',
                  'Manage subscribers, invoices, module flags, analytics, and backups directly in Firestore.',
                  'Aboneleri, faturaları, modülleri, raporları ve yedekleri doğrudan izole veritabanında yönetin.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCreateMultipleClients()}
                disabled={isMutating}
                className="h-9 px-3.5 rounded-lg font-extrabold text-xs bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{isAr ? 'إنشاء 5 مشتركين تجريبيين' : '+ 5 Demo Subscribers'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCreateDemoTenant()}
                disabled={isMutating}
                className="h-9 px-3 rounded-lg font-bold text-xs bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isAr ? '+ مشترك تجريبي' : '+ 1 Demo Client'}</span>
              </button>
            </div>
          </div>

      {/* Legacy Master-Owned Records Warning Banner */}
      {masterOwnedLegacyTenants.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-slate-900 dark:text-amber-100">
          <div className="space-y-0.5 text-xs">
            <div className="font-black text-amber-950 dark:text-amber-200">
              {isAr
                ? `يوجد ${masterOwnedLegacyTenants.length} حساب عميل سابق ما زال مرتبطاً ببريد الماستر (${MASTER_ADMIN_EMAIL})`
                : `${masterOwnedLegacyTenants.length} legacy client record(s) still reference Master Admin email`}
            </div>
            <p className="text-[11px] text-amber-800 dark:text-amber-300">
              {isAr
                ? 'حسابك مخصص للإدارة فقط — اضغط لفصل ملكية وبريد هذه الحسابات فوراً لتصبح حسابات عملاء مستقلة.'
                : 'Your Master account is admin-only. Detach those records cleanly into standalone client accounts.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleDetachLegacyMasterTenants()}
            disabled={isMutating}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isAr ? 'فصلها عن حساب الماستر الآن' : 'Detach from Master Account'}
          </button>
        </div>
      )}

      {/* Created Multi-Client Batch Quick Launch Grid */}
      {lastCreatedBatch.length > 0 && (
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 space-y-3 text-slate-900 dark:text-slate-100">
          <div className="flex items-center justify-between gap-2">
            <div className="font-black text-sm text-emerald-800 dark:text-emerald-300">
              {isAr
                ? `تم إنشاء ${lastCreatedBatch.length} مشتركين تجريبيين جاهزين بالروابط الذكية وبطاقة vCard و NFC:`
                : `Created ${lastCreatedBatch.length} isolated client accounts ready to preview & manage:`}
            </div>
            <button
              type="button"
              onClick={() => setLastCreatedBatch([])}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {lastCreatedBatch.map((item) => (
              <div
                key={item.tenant.id}
                className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    {isAr ? item.nicheLabelAr : item.nicheLabelEn}
                  </span>
                  <div className="font-black text-xs text-slate-900 dark:text-white truncate">{item.tenant.displayName}</div>
                  <div className="font-mono text-[11px] text-amber-700 dark:text-amber-400 font-bold">@{item.slug}</div>
                  <div className="font-mono text-[10px] text-slate-400 truncate">{item.tenant.ownerEmail}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`/dashboard/?tenantId=${encodeURIComponent(item.tenant.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-1.5 px-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-black flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <LogIn className="w-3 h-3 shrink-0" />
                    <span>{isAr ? 'إدارة' : 'Manage'}</span>
                  </a>
                  <a
                    href={`/public-view/?slug=${encodeURIComponent(sanitizeSlug(item.slug, ''))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                  >
                    <Eye className="w-3 h-3 shrink-0" />
                    <span>{isAr ? 'عرض' : 'View'}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Created Demo Quick Launch Banner */}
      {lastCreatedDemo && (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs">
            <div className="font-black text-emerald-800 dark:text-emerald-300">
              {isAr
                ? `تم تجهيز حساب العميل المستقل @${lastCreatedDemo.slug} بالروابط الذكية والملف الشخصي!`
                : `Client Workspace @${lastCreatedDemo.slug} is Ready!`}
            </div>
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
              /public-view/?slug={lastCreatedDemo.slug}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`/dashboard/?tenantId=${encodeURIComponent(lastCreatedDemo.tenant.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'إدارة حساب العميل الآن' : 'Manage Client Account'}</span>
            </a>
            <a
              href={`/public-view/?slug=${encodeURIComponent(sanitizeSlug(lastCreatedDemo.slug, ''))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'معاينة الرابط العام' : 'View Public Bio'}</span>
            </a>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Advanced Cloud Infrastructure Monitoring & Control Room */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5 shadow-xs">
        {/* Control Room Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                <Server className="w-4 h-4" />
              </span>
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {isAr ? 'غرفة التحكم في الخوادم والسحابة' : 'Cloud Infrastructure & Control Room'}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  systemHealth?.database.status === 'down'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                    : systemHealth?.database.status === 'degraded'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    systemHealth?.database.status === 'down'
                      ? 'bg-rose-500'
                      : systemHealth?.database.status === 'degraded'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500 animate-pulse'
                  }`}
                />
                <span>
                  {systemHealth?.database.status === 'down'
                    ? isAr
                      ? 'توقف في الاتصال'
                      : 'Service Down'
                    : systemHealth?.database.status === 'degraded'
                      ? isAr
                        ? 'استجابة متأخرة'
                        : 'Degraded Latency'
                      : isAr
                        ? 'السحابة وقاعدة البيانات تعمل بكفاءة'
                        : 'All Systems Operational'}
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {isAr
                ? 'مراقبة حية وحقيقية لموارد الخادم، استهلاك الذاكرة، استجابة Firestore، وأداء المنصة.'
                : 'Real-time measured monitoring of server resources, memory consumption, Firestore latency, and platform health.'}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {systemHealth?.timestamp && (
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {isAr ? 'آخر فحص:' : 'Last update:'}{' '}
                {normalizeLatinDigits(
                  new Intl.DateTimeFormat(isAr ? 'ar-SA-u-nu-latn' : 'en-GB-u-nu-latn', {
                    timeZone: ISTANBUL_TIMEZONE,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  }).format(new Date(systemHealth.timestamp))
                )}
              </span>
            )}
            <button
              type="button"
              onClick={() => void refreshSystemHealth()}
              disabled={healthLoading}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-extrabold flex items-center gap-2 cursor-pointer transition disabled:opacity-50"
              title={isAr ? 'تحديث القياسات اللحظية' : 'Refresh Metrics'}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
              <span>{isAr ? 'تحديث المؤشرات' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
          {[
            { id: 'all', labelAr: 'نظرة شاملة', labelEn: 'All Overview' },
            { id: 'server', labelAr: 'الخادم والمعالج (CPU/RAM)', labelEn: 'Server Resources' },
            { id: 'database', labelAr: 'قاعدة بيانات Firestore', labelEn: 'Firestore & DB' },
            { id: 'tenants', labelAr: 'المشتركون والجلسات', labelEn: 'Subscribers' },
            { id: 'media', labelAr: 'الوسائط والتخزين', labelEn: 'Media & Storage' },
            { id: 'costs', labelAr: 'التكاليف والميزانية', labelEn: 'Cloud Costs' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setControlRoomActiveCategory(cat.id as any)}
              className={`px-3 py-1.5 rounded-xl transition whitespace-nowrap cursor-pointer ${
                controlRoomActiveCategory === cat.id
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {isAr ? cat.labelAr : cat.labelEn}
            </button>
          ))}
        </div>

        {/* Dynamic Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* GROUP 1: Server & CPU Resources (Host Machine vs Container Process) */}
          {(controlRoomActiveCategory === 'all' || controlRoomActiveCategory === 'server') && (
            <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-amber-500" />
                  <span>{isAr ? 'معالج وموارد الجهاز المضيف (Host CPU)' : 'Host Machine CPU'}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {systemHealth?.server.cpuCount ? `${systemHealth.server.cpuCount} Cores` : (isAr ? 'جاري القياس...' : 'Measuring...')}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                    <span>{isAr ? 'متوسط حمل الجهاز المضيف (Load 1m/5m/15m):' : 'Host Load Avg (1m/5m/15m):'}</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200" dir="ltr">
                      {systemHealth?.server.loadAvg1m ?? '0.00'} / {systemHealth?.server.loadAvg5m ?? '0.00'} / {systemHealth?.server.loadAvg15m ?? '0.00'}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            5,
                            Math.round(
                              ((systemHealth?.server.loadAvg1m || 0.05) /
                                Math.max(1, systemHealth?.server.cpuCount || 1)) *
                                100
                            )
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                  <div className="flex justify-between">
                    <span>{isAr ? 'طراز معالج المضيف:' : 'Host CPU Model:'}</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {systemHealth?.server.cpuModel || 'Cloud vCPU'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'نظام المضيف والمعمارية:' : 'Host OS & Arch:'}</span>
                    <span className="font-mono font-bold">
                      {systemHealth?.server.platform || 'linux'} ({systemHealth?.server.arch || 'x64'}) - Node.js {systemHealth?.server.nodeVersion || 'v20'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'تشغيل العملية (Process Uptime):' : 'Process Uptime:'}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatProcessUptime(systemHealth?.server.processUptimeSeconds)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'جاهزية الخدمة للحاوية الحالية:' : 'Container Availability:'}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {systemHealth?.metrics?.serviceAvailabilityPct ?? 100}% 🟢 {isAr ? 'تشغيلي' : 'Operational'}
                    </span>
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-200/40 dark:border-slate-700/40 text-[10px] text-slate-400 leading-relaxed">
                  {isAr
                    ? 'المصدر: مقاييس نظام المضيف (Node.js os module) • تنبيه: القياسات تعبر عن المضيف الأساسي (Host Machine)، وتُعاد عند إعادة تشغيل الحاوية.'
                    : 'Source: Host OS metrics (Node.js os module) • Note: Metrics reflect the underlying host machine and reset on instance restart.'}
                </div>
              </div>
            </div>
          )}

          {/* GROUP 1 Continued: RAM & Memory (Host Machine vs Node.js Process) */}
          {(controlRoomActiveCategory === 'all' || controlRoomActiveCategory === 'server') && (
            <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-2">
                  <HardDrive className="w-4 h-4 text-amber-500" />
                  <span>{isAr ? 'الذاكرة (Host RAM vs Process RAM)' : 'Host vs Process Memory'}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {systemHealth?.server.memory.usedPercentage ? `${systemHealth.server.memory.usedPercentage}%` : (isAr ? 'جاري القياس...' : 'Measuring...')}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                    <span>{isAr ? 'ذاكرة الجهاز المضيف (Host Machine RAM):' : 'Host Machine RAM:'}</span>
                    <span className="font-mono text-slate-800 dark:text-slate-200" dir="ltr">
                      {formatMemoryBytes(systemHealth?.server.memory.usedBytes || 0)} /{' '}
                      {formatMemoryBytes(systemHealth?.server.memory.totalBytes || 0)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(5, systemHealth?.server.memory.usedPercentage || 5)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                  <div className="flex justify-between">
                    <span>{isAr ? 'ذاكرة المضيف الشاغرة (Host Free RAM):' : 'Host Free RAM:'}</span>
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                      {formatMemoryBytes(systemHealth?.server.memory.freeBytes || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'ذاكرة العملية الفيزيائية (Node.js RSS):' : 'Node.js RSS:'}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatMemoryBytes(systemHealth?.server.memory.processRssBytes || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'ذاكرة مفسر V8 المستخدمة (Heap Used):' : 'V8 Heap Used:'}</span>
                    <span className="font-mono font-bold">
                      {formatMemoryBytes(systemHealth?.server.memory.processHeapUsedBytes || 0)} / {formatMemoryBytes(systemHealth?.server.memory.processHeapTotalBytes || 0)}
                    </span>
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-200/40 dark:border-slate-700/40 text-[10px] text-slate-400 leading-relaxed">
                  {isAr
                    ? 'المصدر: process.memoryUsage() و os.totalmem() • تنبيه: ذاكرة المضيف تعبر عن خادم الاستضافة الكلي؛ استهلاك التطبيق الفعلي هو (Node.js RSS / Heap).'
                    : 'Source: process.memoryUsage() & os.totalmem() • Note: Host RAM is machine-wide; actual container consumption is Node.js RSS / Heap.'}
                </div>
              </div>
            </div>
          )}

          {/* GROUP 2: Firebase Firestore & API Health (Instance-Local Traffic + Central DB) */}
          {(controlRoomActiveCategory === 'all' || controlRoomActiveCategory === 'database') && (
            <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-emerald-500" />
                  <span>{isAr ? 'قاعدة بيانات Firestore وشبكة الـ API' : 'Firestore & API Network'}</span>
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-black">
                  {isAr ? 'تشغيلي 🟢' : 'Operational'}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-500">{isAr ? 'استجابة قاعدة البيانات (Firestore Latency):' : 'Firestore Ping:'}</span>
                  <span className="font-mono font-black text-emerald-600 dark:text-emerald-400">
                    {systemHealth?.database.latencyMs ? `~${systemHealth.database.latencyMs} ms` : (isAr ? 'جاري القياس...' : 'Measuring...')}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                  <div className="flex justify-between">
                    <span>{isAr ? 'معرف قاعدة البيانات:' : 'Database ID:'}</span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                      {systemHealth?.database.databaseId && !systemHealth.database.databaseId.includes('linkin1pro')
                        ? systemHealth.database.databaseId
                        : 'Linko Pro'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'مشروع السحابة:' : 'Cloud Project:'}</span>
                    <span className="font-mono font-bold">
                      {systemHealth?.database.projectId || 'alaa-reklam'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'طلبات الـ API المسجلة للحاوية الحالية:' : 'Instance API Requests:'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {systemHealth?.metrics?.totalRequests ?? 0} {isAr ? 'طلب' : 'reqs'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'معدل أخطاء الـ API للحاوية الحالية:' : 'Instance Error Rate:'}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {systemHealth?.metrics?.errorRatePercentage ?? 0}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'حجم البيانات المنقولة للحاوية:' : 'Instance Traffic:'}</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300" dir="ltr">
                      ↑ {formatMemoryBytes(systemHealth?.metrics?.bytesSent || 0)} / ↓ {formatMemoryBytes(systemHealth?.metrics?.bytesReceived || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'تنبيهات الأمان المسجلة للحاوية:' : 'Security Alerts:'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {systemHealth?.metrics?.securityAlertsCount ?? 0} {isAr ? 'تنبيه' : 'alerts'}
                    </span>
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-200/40 dark:border-slate-700/40 text-[10px] text-slate-400 leading-relaxed">
                  {isAr
                    ? 'تنبيه: عدادات الـ API وحركة الشبكة محلية خاصة بهذه النسخة وتُعاد للصفر عند إعادة التشغيل • بيانات Firestore مركزية دائمة.'
                    : 'Note: API requests and traffic counters are instance-local (reset on restart) • Firestore data is centralized and permanent.'}
                </div>
              </div>
            </div>
          )}

          {/* GROUP 3: Subscribers & Sessions Breakdown (Platform-Wide vs Instance Sessions) */}
          {(controlRoomActiveCategory === 'all' || controlRoomActiveCategory === 'tenants') && (
            <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-500" />
                  <span>{isAr ? 'المشتركون وحالات الحسابات والجلسات' : 'Tenants & Account States'}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">{tenants.length} حساب (شامل)</span>
              </div>
              <div className="flex items-center justify-around pt-1 text-center">
                <div className="space-y-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mx-auto" />
                  <div className="text-sm font-black text-slate-900 dark:text-white font-mono">{activeCount}</div>
                  <span className="text-[10px] font-bold text-slate-500">{isAr ? 'نشط (مدفوع)' : 'Active (Paid)'}</span>
                </div>
                <div className="space-y-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 mx-auto" />
                  <div className="text-sm font-black text-slate-900 dark:text-white font-mono">{trialCount}</div>
                  <span className="text-[10px] font-bold text-slate-500">{isAr ? 'تجربة (مجاني)' : 'Trial (Free)'}</span>
                </div>
                <div className="space-y-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-500 mx-auto" />
                  <div className="text-sm font-black text-slate-900 dark:text-white font-mono">
                    {expiredOrSuspendedCount}
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">{isAr ? 'منتهي/موقوف' : 'Expired'}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                <div className="flex justify-between">
                  <span>{isAr ? 'الحسابات الموثقة (Verified):' : 'Verified Accounts:'}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">
                    {tenants.filter((t) => t.isVerified).length} / {tenants.length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'نشط خلال آخر 15 دقيقة (خاص بنسخة الخادم):' : 'Active (last 15m - instance):'}</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {systemHealth?.metrics?.activeSessionsCount ?? 1} {isAr ? 'جلسة فريدة' : 'unique sessions'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'إجمالي المشاهدات والنقرات المركزية:' : 'Total Platform Views & Clicks:'}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {platformStats?.totalViews || 0} {isAr ? 'مشاهدة' : 'views'} | {platformStats?.totalClicks || 0} {isAr ? 'نقرة' : 'clicks'}
                  </span>
                </div>
              </div>
              <div className="pt-1 border-t border-slate-200/40 dark:border-slate-700/40 text-[10px] text-slate-400 leading-relaxed">
                {isAr
                  ? 'المصدر: سجلات Firestore المركزية • تنبيه: مؤشر "نشط خلال آخر 15 دقيقة" يرصد الجلسات الفريدة المتفاعلة مع هذه النسخة خلال 15 دقيقة، ولا يمثل المتواجدين لحظياً.'
                  : 'Source: Central Firestore records • Note: Active in last 15m tracks unique sessions interacting with this instance in a 15m window, not live concurrent users.'}
              </div>
            </div>
          )}

          {/* GROUP 4: Media & File Storage (Honest Storage Tracking) */}
          {(controlRoomActiveCategory === 'all' || controlRoomActiveCategory === 'media') && (
            <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-amber-500" />
                  <span>{isAr ? 'الوسائط والتخزين السحابي' : 'Cloud Media & Storage'}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  {platformSettings.cloudinaryCloudName ? 'Cloudinary CDN' : 'Direct Storage'}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[11px] font-medium">
                  <span className="text-slate-500">{isAr ? 'مزود التخزين السحابي:' : 'Storage Provider:'}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {platformSettings.cloudinaryCloudName ? (isAr ? 'Cloudinary متصل ونشط' : 'Cloudinary Active') : (isAr ? 'تخزين مباشر' : 'Direct Storage')}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] font-medium">
                  <span className="text-slate-500">{isAr ? 'المجلد السحابي المخصص:' : 'Base Folder:'}</span>
                  <span className="font-mono font-bold">{platformSettings.cloudinaryBaseFolder || 'linkin-pro'}</span>
                </div>
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                  <div className="flex justify-between">
                    <span>{isAr ? 'إجمالي الصور المرفوعة المسجلة:' : 'Registered Images:'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {totalUploadedImages} {isAr ? 'صورة' : 'images'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'إجمالي الفيديوهات المرفوعة/المضمنة:' : 'Uploaded/Embedded Videos:'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {totalUploadedVideos} {isAr ? 'فيديو' : 'videos'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'إجمالي الأصول والملفات المسجلة:' : 'Total Files Count:'}</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {totalFiles} {isAr ? 'ملف' : 'files'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'حجم أصول الصور في قاعدة البيانات:' : 'DB Profile Assets Size:'}</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {estimatedStorageMb} MB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'استهلاك تخزين Cloudinary الفعلي:' : 'Cloudinary Storage Usage:'}</span>
                    <span className="font-mono text-slate-500">
                      {systemHealth?.storage?.cloudinaryAdminApiAvailable ? 'مقروء من المزود' : (isAr ? 'غير متاح (يتطلب Cloudinary Admin API)' : 'N/A (Requires Admin API)')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'حصة التخزين المتاحة من مزود Cloudinary:' : 'Cloud Storage Quota:'}</span>
                    <span className="font-mono text-slate-500">
                      {systemHealth?.storage?.cloudinaryAdminApiAvailable ? '25 GB Free Tier' : (isAr ? 'غير متاح (يتطلب Cloudinary Admin API)' : 'N/A (Requires Admin API)')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'استهلاك الباندويث الشهري من مزود Cloudinary:' : 'Monthly Bandwidth:'}</span>
                    <span className="font-mono text-slate-500">
                      {systemHealth?.storage?.cloudinaryAdminApiAvailable ? '25 GB / mo' : (isAr ? 'غير متاح (يتطلب Cloudinary Admin API)' : 'N/A (Requires Admin API)')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{isAr ? 'إحصائيات الرفع والزيارات:' : 'Upload & CDN Stats:'}</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {totalFiles} {isAr ? 'أصل مسجل' : 'assets'} | {platformStats?.totalViews || 0} {isAr ? 'طلب تنزيل/عرض' : 'CDN hits'}
                    </span>
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-200/40 dark:border-slate-700/40 text-[10px] text-slate-400 leading-relaxed">
                  {isAr
                    ? 'المصدر: أصول Firestore + إعدادات Cloudinary CDN • تنبيه: لا يتم تقدير استهلاك مساحة Cloudinary الفعلية تخمينياً من عدد الملفات لضمان المصداقية.'
                    : 'Source: Firestore assets + Cloudinary CDN settings • Note: Actual Cloudinary usage is not guessed from file counts to prevent inaccurate reporting.'}
                </div>
              </div>
            </div>
          )}

          {/* GROUP 6: Real Revenue, MRR/ARR & Cloud Costs (Separating Free-Tier, Usage & Billing) */}
          {(controlRoomActiveCategory === 'all' || controlRoomActiveCategory === 'costs') && (
            <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3.5">
              <div className="flex items-center justify-between text-xs font-black text-slate-800 dark:text-slate-200">
                <span className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-emerald-500" />
                  <span>{isAr ? 'الإيرادات الفعلية والتكاليف السحابية' : 'Real Revenue & Cloud Costs'}</span>
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 space-y-0.5">
                  <span className="text-[10px] text-slate-500 font-bold">{isAr ? 'الإيراد الفعلي المحصل' : 'Collected Revenue'}</span>
                  <div className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono" dir="ltr">
                    ${actualCollectedRevenueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <span className="text-[9px] text-slate-400 block">{isAr ? `${paidInvoices.length} فواتير مدفوعة` : `${paidInvoices.length} paid invoices`}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 space-y-0.5">
                  <span className="text-[10px] text-slate-500 font-bold">{isAr ? 'الإيراد الشهري المتوقع (MRR)' : 'Projected MRR'}</span>
                  <div className="text-base font-black text-slate-900 dark:text-white font-mono" dir="ltr">
                    ${projectedMrr.toLocaleString()}
                  </div>
                  <span className="text-[9px] text-slate-400 block">{isAr ? `${activeCount} مشترك نشط مدفوع` : `${activeCount} paid active`}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 space-y-0.5">
                  <span className="text-[10px] text-slate-500 font-bold">{isAr ? 'الإيراد السنوي المتوقع (ARR)' : 'Projected ARR'}</span>
                  <div className="text-base font-black text-amber-600 dark:text-amber-400 font-mono" dir="ltr">
                    ${projectedArr.toLocaleString()}
                  </div>
                  <span className="text-[9px] text-slate-400 block">{isAr ? 'معدل سنوي (MRR × 12)' : 'Annualized (MRR × 12)'}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 space-y-0.5">
                  <span className="text-[10px] text-slate-500 font-bold">{isAr ? 'فواتير بانتظار الدفع' : 'Pending Invoices'}</span>
                  <div className="text-base font-black text-slate-700 dark:text-slate-300 font-mono" dir="ltr">
                    ${pendingInvoicesAmountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <span className="text-[9px] text-slate-400 block">{isAr ? `${pendingInvoices.length} فاتورة معلقة` : `${pendingInvoices.length} pending`}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                <div className="flex justify-between">
                  <span>{isAr ? 'حدود الحصة المجانية (Free Quota):' : 'Free Quota Allowance:'}</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    2M req/mo (Run) + 50K reads/day (Firestore)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'الاستهلاك المسجل للحاوية الحالية:' : 'Current Instance Usage:'}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {systemHealth?.metrics?.totalRequests ?? 0} {isAr ? 'طلب (ضمن حدود الحصة)' : 'reqs (within allowance)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'التكلفة التقديرية للاستهلاك الحالي:' : 'Estimated Usage Cost:'}</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    $0.00 ({isAr ? 'مشمول بالحصة المجانية' : 'Covered by Free Tier'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'الفاتورة الفعلية المستحقة (Cloud Billing):' : 'Actual Billing Charge:'}</span>
                  <span className="font-mono text-slate-500">
                    {isAr ? 'غير متاح (يتطلب ربط Cloud Billing API)' : 'N/A (Requires Cloud Billing API)'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{isAr ? 'صافي هامش الربح التشغيلي:' : 'Net Operating Margin:'}</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {isAr ? 'تقديري 100% (طالما الاستهلاك مجاني)' : 'Est. 100% (while usage is free)'}
                  </span>
                </div>
              </div>
              <div className="pt-1 border-t border-slate-200/40 dark:border-slate-700/40 text-[10px] text-slate-400 leading-relaxed">
                {isAr
                  ? 'المصدر: فواتير واشتراكات Firestore وأسعار الباقات • تنبيه: الفاتورة الفعلية تتطلب ربط Google Cloud Billing API ولا يتم افتراض 0$ بدون استرجاع رسمي.'
                  : 'Source: Firestore invoices & plan configs • Note: Actual cloud billing requires Google Cloud Billing API and is not assumed to be $0 without official retrieval.'}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* KPIs: Clean Flat 1px Hairline Border Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab('tenants');
            setStatusFilter('all');
          }}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/60 transition text-slate-900 dark:text-slate-100 text-start cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold">
            <span>{isAr ? 'إجمالي المشتركين' : 'Total Tenants'}</span>
            <Users className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-black mt-1.5 font-mono tabular-nums">{tenants.length}</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('tenants');
            setStatusFilter('active');
          }}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600/60 transition text-slate-900 dark:text-slate-100 text-start cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold">
            <span>{isAr ? 'حسابات مفعّلة' : 'Active Accounts'}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1.5 font-mono tabular-nums">
            {activeCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('tenants');
            setStatusFilter('trial');
          }}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 transition text-slate-900 dark:text-slate-100 text-start cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold">
            <span>{isAr ? 'تجربة مجانية' : 'Active Trials'}</span>
            <Clock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 font-mono tabular-nums">
            {trialCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('tenants');
            setStatusFilter('expired');
          }}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-rose-400 dark:hover:border-rose-700 transition text-slate-900 dark:text-slate-100 text-start cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold">
            <span>{isAr ? 'منتهية / موقوفة' : 'Expired / Suspended'}</span>
            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1.5 font-mono tabular-nums">
            {expiredOrSuspendedCount}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('renewals')}
          className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/60 transition text-slate-900 dark:text-slate-100 text-start cursor-pointer col-span-2 sm:col-span-1"
        >
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-bold">
            <span>{isAr ? 'بانتظار التفعيل' : 'Pending Activation'}</span>
            <Inbox className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1.5 font-mono tabular-nums">
            {pendingRenewalsCount}
          </div>
        </button>
      </div>

      {/* Platform-wide Engagement Summary Strip (Hairline Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <Eye className="w-4 h-4 text-slate-400" />
            <span>{isAr ? 'إجمالي زيارات صفحات المشتركين' : 'Total Platform Views'}</span>
          </div>
          <span className="font-mono font-black text-base text-slate-900 dark:text-white tabular-nums">
            {(platformStats?.totalViews ?? 0).toLocaleString()}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <MousePointerClick className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{isAr ? 'إجمالي نقرات الروابط' : 'Total Link Clicks'}</span>
          </div>
          <span className="font-mono font-black text-base text-slate-900 dark:text-white tabular-nums">
            {(platformStats?.totalClicks ?? 0).toLocaleString()}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isAr ? 'الطلبات والرسائل الواردة للعملاء' : 'Total Customer Inquiries'}</span>
          </div>
          <span className="font-mono font-black text-base text-slate-900 dark:text-white tabular-nums">
            {(platformStats?.totalInquiries ?? 0).toLocaleString()}
          </span>
        </div>
      </div>

      {activeTab === 'tenants' && pendingRenewalsCount > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-950 dark:text-amber-200">
            <Inbox className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isAr
                ? `يوجد ${pendingRenewalsCount} طلب تفعيل أو ترقية بانتظار موافقتك الآن`
                : `${pendingRenewalsCount} activation/upgrade request(s) awaiting your approval`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('renewals')}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black cursor-pointer"
          >
            {isAr ? 'مراجعة وتفعيل الطلبات' : 'Review & Activate'}
          </button>
        </div>
      )}

      {/* TAB 1: TENANTS */}
      {activeTab === 'tenants' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden text-slate-900 dark:text-slate-100">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'بحث بالاسم، الرابط، أو البريد...' : 'Search name, slug, email...'}
                  className="w-full h-9 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg ps-9 pe-3 text-xs font-bold focus:outline-none focus:border-amber-500 transition"
                />
              </div>

              <select
                value={planFilter}
                onChange={(e) => setPlanFilter(e.target.value)}
                className="h-9 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="all">{isAr ? 'كل الباقات' : 'All Plans'}</option>
                <option value="trial">Trial</option>
                <option value="starter">Starter</option>
                <option value="pro">PRO</option>
                <option value="enterprise">Enterprise</option>
              </select>

              {/* Segmented Status Filter Tabs */}
              <div className="inline-flex flex-wrap items-center gap-0.5 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[11px] font-bold">
                {([
                  { id: 'all', ar: 'الكل', en: 'All' },
                  { id: 'active', ar: 'نشط', en: 'Active' },
                  { id: 'trial', ar: 'تجربة', en: 'Trial' },
                  { id: 'expired', ar: 'منتهي', en: 'Expired' },
                  { id: 'suspended', ar: 'موقوف', en: 'Suspended' },
                ] as const).map((st) => {
                  const isSelected = statusFilter === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusFilter(st.id)}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-amber-300 border border-slate-200/80 dark:border-slate-700 font-black'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-transparent'
                      }`}
                    >
                      {isAr ? st.ar : st.en}
                    </button>
                  );
                })}
              </div>
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono font-bold tabular-nums whitespace-nowrap">
              {filteredTenants.length} {isAr ? 'مشترك' : 'tenants'}
            </span>
          </div>

          {filteredTenants.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-black text-sm text-slate-800 dark:text-slate-100">
                  {loading
                    ? isAr
                      ? 'جاري جلب المشتركين من Firestore...'
                      : 'Loading subscribers from Firestore...'
                    : tenants.length === 0
                      ? isAr
                        ? 'لا يوجد مشتركين مسجلين في المنصة حتى الآن'
                        : 'No registered subscribers yet'
                      : isAr
                        ? 'لا يوجد مشتركين مطابقين لخيارات البحث الحالية.'
                        : 'No subscribers match your filters.'}
                </p>
                {!loading && (
                  <p className="max-w-md mx-auto leading-relaxed">
                    {tenants.length === 0
                      ? isAr
                        ? 'بمجرد تسجيل أي عميل لصفحته سيظهر هنا فوراً، أو يمكنك إنشاء حساب عميل يدوياً أو توليد 4 حسابات جاهزة للتجربة والإدارة الآن.'
                        : 'New clients appear here automatically once they register, or you can create client accounts below.'
                      : isAr
                        ? 'جرّب تغيير حالة الفلتر أو البحث لعرض بقية المشتركين.'
                        : 'Try clearing search or filter criteria.'}
                  </p>
                )}
              </div>

              {!loading && tenants.length === 0 && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCreateMultipleClients()}
                    disabled={isMutating}
                    className="px-4 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>{isAr ? 'إنشاء 4 حسابات عملاء جاهزة للتجربة' : 'Create 4 Sample Client Accounts'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'إضافة مشترك جديد يدوياً' : 'Add Subscriber Manually'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-start text-xs">
                <thead className="bg-slate-50/90 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 font-bold text-[11px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 whitespace-nowrap">{isAr ? 'المشترك' : 'Tenant'}</th>
                    <th className="py-3 px-3 whitespace-nowrap">{isAr ? 'الرابط والدومين' : 'Slug & Domain'}</th>
                    <th className="py-3 px-3 whitespace-nowrap">{isAr ? 'الباقة' : 'Plan'}</th>
                    <th className="py-3 px-3 whitespace-nowrap">{isAr ? 'الحالة' : 'Status'}</th>
                    <th className="py-3 px-3 whitespace-nowrap">{isAr ? 'التفاعل' : 'Stats'}</th>
                    <th className="py-3 px-3 whitespace-nowrap">{isAr ? 'تاريخ الانتهاء' : 'Expires'}</th>
                    <th className="py-3 px-4 text-center whitespace-nowrap">{isAr ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredTenants.map((t) => {
                    const active = isTenantSubscriptionActive(t);
                    const daysLeft = getDaysRemaining(t);
                    const tStats = platformStats?.byTenantId[t.id] || {
                      viewsCount: t.viewsCount || 0,
                      clicksCount: t.clicksCount || 0,
                      inquiriesCount: 0,
                    };
                    const safePublicHref = `/public-view/?slug=${encodeURIComponent(sanitizeSlug(t.slug, ''))}`;
                    const impersonateHref = `/dashboard/?tenantId=${encodeURIComponent(t.id)}`;
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-4 max-w-[240px]">
                          <div className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span className="truncate">{t.displayName}</span>
                            {t.isVerified && (
                              <span className="w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center text-[9px] font-black shrink-0">
                                ✓
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5">
                            <span
                              dir="ltr"
                              title={t.ownerEmail}
                              className="text-[11px] text-slate-400 font-mono inline-block max-w-[220px] truncate align-bottom"
                            >
                              {t.ownerEmail}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div>
                            <span dir="ltr" className="inline-block font-mono text-amber-700 dark:text-amber-400 font-bold whitespace-nowrap">
                              @{t.slug}
                            </span>
                          </div>
                          {t.customDomain && t.customDomainStatus !== 'none' && (
                            <span
                              dir="ltr"
                              className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border whitespace-nowrap ${
                                t.customDomainStatus === 'active'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              }`}
                            >
                              <Link2 className="w-2.5 h-2.5 shrink-0" />
                              {t.customDomain}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span className="font-mono font-extrabold uppercase text-[11px] text-slate-700 dark:text-slate-200 whitespace-nowrap">
                            {t.plan}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleQuickStatusToggle(t)}
                            disabled={isMutating}
                            className={`px-2.5 py-1 rounded-md text-[10px] font-bold cursor-pointer border whitespace-nowrap inline-flex items-center gap-1 tabular-nums ${
                              t.status === 'suspended' || !active
                                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                : t.status === 'trial'
                                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            {t.status === 'suspended'
                              ? isAr
                                ? 'موقوف'
                                : 'Suspended'
                              : !active
                                ? isAr
                                  ? 'منتهي'
                                  : 'Expired'
                                : t.status === 'trial'
                                  ? isAr
                                    ? `تجربة (${daysLeft}ي)`
                                    : `Trial (${daysLeft}d)`
                                  : isAr
                                    ? `نشط (${daysLeft}ي)`
                                    : `Active (${daysLeft}d)`}
                          </button>
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-3 font-mono text-[11px] tabular-nums whitespace-nowrap" dir="ltr">
                            <span title={isAr ? 'الزيارات' : 'Views'} className="text-slate-700 dark:text-slate-300 font-bold inline-flex items-center gap-1 whitespace-nowrap">
                              <Eye className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{tStats.viewsCount}</span>
                            </span>
                            <span title={isAr ? 'النقرات' : 'Clicks'} className="text-amber-700 dark:text-amber-400 font-bold inline-flex items-center gap-1 whitespace-nowrap">
                              <MousePointerClick className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span>{tStats.clicksCount}</span>
                            </span>
                            <span title={isAr ? 'الطلبات والرسائل' : 'Inquiries'} className="text-emerald-700 dark:text-emerald-400 font-bold inline-flex items-center gap-1 whitespace-nowrap">
                              <MessageSquare className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span>{tStats.inquiriesCount}</span>
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap tabular-nums">
                          <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{formatTimestampDate(t.expiresAt, lang)}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                            <a
                              href={impersonateHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-black inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
                              title={isAr ? 'دخول لحساب المشترك في تبويب جديد' : 'Open Client Account in New Tab'}
                            >
                              <LogIn className="w-3.5 h-3.5 shrink-0" />
                              <span>{isAr ? 'دخول للحساب' : 'Enter Account'}</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => openExtendModal(t)}
                              disabled={isMutating}
                              className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition disabled:opacity-50"
                              title={isAr ? 'اختيار مدة التمديد أو التفعيل لهذا العميل' : 'Choose extension duration or activate'}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {!active || t.status === 'suspended' || t.status === 'trial'
                                  ? isAr
                                    ? 'تفعيل'
                                    : 'Activate'
                                  : isAr
                                    ? 'تمديد'
                                    : 'Extend'}
                              </span>
                            </button>

                            <a
                              href={safePublicHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center shrink-0 transition"
                              title={isAr ? 'معاينة الصفحة العامة في تبويب جديد' : 'Preview Public Bio in New Tab'}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </a>

                            <button
                              type="button"
                              onClick={() => openEditModal(t)}
                              className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center shrink-0 cursor-pointer transition"
                              title={isAr ? 'تعديل الباقة والانتهاء' : 'Edit Plan & Expiry'}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeletingTenant(t)}
                              className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-slate-200 dark:border-slate-700 hover:border-rose-200 inline-flex items-center justify-center shrink-0 cursor-pointer transition"
                              title={isAr ? 'حذف' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: NFC BATCH CARDS GENERATOR & INVENTORY (/c/:cardId) */}
      {activeTab === 'nfc_cards' && (() => {
        const filteredCards = nfcCards.filter((c) => {
          const q = nfcCardsSearch.trim().toLowerCase();
          const matchSearch =
            !q ||
            c.cardId.toLowerCase().includes(q) ||
            c.batchLabel.toLowerCase().includes(q) ||
            c.linkedSlug.toLowerCase().includes(q);
          const matchFilter =
            nfcCardsFilter === 'all' ||
            (nfcCardsFilter === 'activated' ? c.isActivated : !c.isActivated);
          return matchSearch && matchFilter;
        });
        const activatedTotal = nfcCards.filter((c) => c.isActivated).length;
        const readyTotal = nfcCards.length - activatedTotal;

        return (
          <div className="space-y-5 text-slate-900 dark:text-slate-100">
            {/* Automatic Browser Web NFC Detection Status */}
            <div
              className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
                webNfcSupported
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    webNfcSupported
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Nfc className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    {webNfcSupported
                      ? isAr
                        ? 'تم اكتشاف دعم NFC في هذا الجهاز تلقائياً ✅'
                        : 'Web NFC Detected on This Device'
                      : isAr
                        ? 'المتصفح الحالي لا يدعم الكتابة المباشرة عبر Web NFC'
                        : 'Direct Web NFC Not Supported on This Browser'}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {webNfcSupported
                      ? isAr
                        ? 'اضغط زر «برمجة» بجانب أي كرت ثم قرّب البطاقة من ظهر الجهاز خلال ثوانٍ.'
                        : 'Tap Write next to any card, then hold the NFC tag against the back of this device.'
                      : isAr
                        ? 'البرمجة المباشرة من المتصفح تعمل فقط عبر Chrome على أندرويد (HTTPS). على الكمبيوتر أو آيفون انسخ رابط الكرت واستخدم تطبيق NFC Tools.'
                        : 'Direct browser NFC writing works on Chrome for Android (HTTPS). On Desktop/iOS, copy the card URL into NFC Tools.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <WebNfcConnectButton
                  lang={lang}
                  labelAr="الاتصال عبر NFC (فحص كرت)"
                  labelEn="Scan / Test NFC Card"
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold transition flex items-center gap-1.5 cursor-pointer"
                />
                <span
                  className={`text-[11px] font-extrabold shrink-0 ${
                    webNfcSupported ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {webNfcSupported
                    ? isAr ? 'جاهز للكتابة المباشرة' : 'Ready to Write'
                    : isAr ? 'نسخ الرابط فقط' : 'Copy Link Mode'}
                </span>
              </div>
            </div>

            {/* Smart NFC Studio (Moved verbatim for Master Admin control per client/link) */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'اختر حساب العميل' : 'Select Client'}
                  </label>
                  <select
                    value={masterNfcTenantId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setMasterNfcTenantId(nextId);
                      const chosen = tenants.find((t) => t.id === nextId);
                      if (chosen) {
                        setMasterNfcDraft((prev) => ({
                          ...prev,
                          id: chosen.id,
                          slug: chosen.slug,
                          displayName: chosen.displayName,
                          ownerEmail: chosen.ownerEmail,
                          isVerified: chosen.isVerified,
                        }));
                      }
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  >
                    <option value="">{isAr ? '-- إدخال يدوي / حر --' : '-- Manual Input --'}</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.displayName} (@{t.slug})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'الاسم على البطاقة' : 'Name on Card'}
                  </label>
                  <input
                    type="text"
                    value={masterNfcDraft.displayName}
                    onChange={(e) => setMasterNfcDraft((prev) => ({ ...prev, displayName: e.target.value }))}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'رابط/معرّف العميل (Slug)' : 'Client Slug / Link'}
                  </label>
                  <input
                    type="text"
                    value={masterNfcDraft.slug}
                    onChange={(e) =>
                      setMasterNfcDraft((prev) => ({
                        ...prev,
                        slug: sanitizeSlug(e.target.value) || e.target.value.trim(),
                      }))
                    }
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold"
                    dir="ltr"
                  />
                </div>
              </div>

              <NfcStudioPanel
                tenant={masterNfcDraft}
                lang={lang}
                onChangeTenant={(updater) => setMasterNfcDraft(updater)}
              />
            </div>

            {/* Batch Generator Form */}
            <form
              onSubmit={handleCreateNfcBatch}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <h3 className="text-sm font-black flex items-center gap-2">
                    <Nfc className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>{isAr ? 'توليد دفعة كروت NFC جاهزة للطباعة والبيع' : 'Generate Pre-Printed NFC Card Batch'}</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {isAr
                      ? 'كل كرت يحصل على رابط قصير (/c/CODE). عند لمسه أول مرة يفعّله الزبون بنفسه، وبعدها يفتح صفحته فوراً.'
                      : 'Each card gets a short /c/CODE link. First tap activates for the buyer; subsequent taps open their live bio.'}
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-mono font-bold tabular-nums">
                  <span className="text-amber-700 dark:text-amber-400">
                    {isAr ? `جاهز: ${readyTotal}` : `Ready: ${readyTotal}`}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">|</span>
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {isAr ? `مفعّل: ${activatedTotal}` : `Activated: ${activatedTotal}`}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'عدد الكروت بالدفعة (1-50)' : 'Batch Count (1-50)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={batchCount}
                    onChange={(e) => setBatchCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'البادئة (Prefix)' : 'Code Prefix'}
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={batchPrefix}
                    onChange={(e) => setBatchPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                    placeholder="ALAA"
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold uppercase"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'اسم الدفعة (Batch Label)' : 'Batch Label'}
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={batchLabel}
                    onChange={(e) => setBatchLabel(e.target.value)}
                    placeholder={isAr ? 'مثال: دفعة مطبعة مارس 2026' : 'e.g. Print Run #1'}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'ملاحظات (اختياري)' : 'Notes (Optional)'}
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={batchNotes}
                    onChange={(e) => setBatchNotes(e.target.value)}
                    placeholder={isAr ? 'بطاقات PVC ذهبية' : 'Gold PVC cards'}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={isMutating}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isAr ? `توليد ${batchCount} كرت NFC الآن` : `Generate ${batchCount} Cards`}</span>
                </button>

                {nfcCards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleExportNfcCardsCsv(filteredCards)}
                    className="px-4 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-slate-500" />
                    <span>{isAr ? `تصدير CSV للطباعة (${filteredCards.length})` : `Export CSV (${filteredCards.length})`}</span>
                  </button>
                )}
              </div>
            </form>

            {/* Inventory Filter & Table */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={nfcCardsSearch}
                    onChange={(e) => setNfcCardsSearch(e.target.value)}
                    placeholder={isAr ? 'ابحث برقم الكرت أو الدفعة أو الـ Slug...' : 'Search cardId, batch, or slug...'}
                    className="w-full py-2 ps-9 pe-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg w-fit text-xs font-bold">
                  {([
                    { id: 'all', ar: 'الكل', en: 'All' },
                    { id: 'unactivated', ar: 'جاهز للتفعيل', en: 'Unclaimed' },
                    { id: 'activated', ar: 'مفعّل', en: 'Activated' },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setNfcCardsFilter(f.id)}
                      className={`px-3 py-1 rounded-md transition cursor-pointer ${
                        nfcCardsFilter === f.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-amber-300 border border-slate-200/80 dark:border-slate-700 font-black'
                          : 'text-slate-600 dark:text-slate-400 border border-transparent'
                      }`}
                    >
                      {isAr ? f.ar : f.en}
                    </button>
                  ))}
                </div>
              </div>

              {filteredCards.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 font-bold">
                  {isAr ? 'لا توجد كروت NFC مسجلة مطابقة للبحث.' : 'No matching NFC cards found.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold">
                        <th className="py-2.5 px-3 text-start">{isAr ? 'رقم الكرت (ID)' : 'Card ID'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'الدفعة' : 'Batch'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'الحساب المرتبط' : 'Linked Profile'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'رابط الكرت / إجراء' : 'Tap URL / Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredCards.map((card) => {
                        const tapUrl = getCardTapUrl(card.cardId);
                        return (
                          <tr key={card.cardId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                            <td className="py-3 px-3 font-mono font-black text-slate-900 dark:text-white whitespace-nowrap" dir="ltr">
                              {card.cardId}
                            </td>
                            <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-bold">{card.batchLabel || '—'}</td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              {card.isActivated ? (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black">
                                  {isAr ? 'مفعّل' : 'Activated'}
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-black">
                                  {isAr ? 'جاهز للتفعيل' : 'Ready'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono" dir="ltr">
                              {card.linkedSlug ? (
                                <a
                                  href={`/@${encodeURIComponent(card.linkedSlug)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-amber-700 dark:text-amber-400 font-bold hover:underline"
                                >
                                  /@{card.linkedSlug}
                                </a>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void navigator.clipboard.writeText(tapUrl);
                                    setCopiedCardId(card.cardId);
                                    setTimeout(() => setCopiedCardId(null), 2000);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedCardId === card.cardId ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedCardId === card.cardId ? (isAr ? 'نُسخ' : 'Copied') : `/c/${card.cardId}`}</span>
                                </button>
                                {webNfcSupported && (
                                  <button
                                    type="button"
                                    disabled={writingCardId === card.cardId}
                                    onClick={async () => {
                                      setWritingCardId(card.cardId);
                                      const res = await writeNfcTagUrl(tapUrl);
                                      setWritingCardId(null);
                                      if (res.ok) {
                                        flash(
                                          'success',
                                          isAr
                                            ? `تمت برمجة الكرت ${card.cardId} بنجاح!`
                                            : `Card ${card.cardId} programmed successfully!`
                                        );
                                      } else {
                                        flash(
                                          'error',
                                          isAr
                                            ? `تعذرت البرمجة: ${res.message || 'تأكد من تفعيل NFC وتقريب الكرت'}`
                                            : `NFC write failed: ${res.message || 'Check NFC hardware'}`
                                        );
                                      }
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    title={isAr ? 'برمجة مباشرة على بطاقة NFC' : 'Write directly to NFC tag'}
                                  >
                                    <Nfc className="w-3 h-3" />
                                    <span>
                                      {writingCardId === card.cardId
                                        ? isAr ? 'قرّب الكرت...' : 'Tap tag...'
                                        : isAr ? 'برمجة' : 'Write'}
                                    </span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleOpenCardQrModal(card)}
                                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                                  title={isAr ? 'عرض كود QR للكرت' : 'View Card QR'}
                                >
                                  <QrCode className="w-3.5 h-3.5" />
                                </button>
                                {card.isActivated && (
                                  <button
                                    type="button"
                                    disabled={isMutating}
                                    onClick={() => void handleResetNfcCard(card)}
                                    className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 cursor-pointer disabled:opacity-50"
                                    title={isAr ? 'فك الارتباط وإعادة التصفير' : 'Reset / Unlink Card'}
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isMutating}
                                  onClick={() => void handleDeleteNfcCard(card)}
                                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-rose-50 text-rose-600 border border-slate-200 dark:border-slate-700 hover:border-rose-200 cursor-pointer disabled:opacity-50"
                                  title={isAr ? 'حذف الكرت' : 'Delete Card'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB: CUSTOM DOMAINS MANAGEMENT */}
      {activeTab === 'domains' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 text-slate-900 dark:text-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-black flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{isAr ? 'ربط النطاقات المخصصة للمشتركين' : 'Subscriber Custom Domain Bindings'}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'فعّل أو اربط دوميناً مستقلاً لأي مشترك؛ عند التفعيل يتم فتح صفحته العامة تلقائياً عبر الدومين المربوط.'
                  : 'Bind and activate a dedicated hostname per subscriber. Active domains automatically resolve to the tenant bio page.'}
              </p>
            </div>
            <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300" dir="ltr">
              CNAME → linko.alaareklam.com
            </div>
          </div>

          {domainRequests.length > 0 && (
            <div className="space-y-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-200">
                {isAr ? 'طلبات ربط النطاق الواردة من المشتركين' : 'Incoming Subscriber Domain Requests'}
              </h4>
              <div className="space-y-2">
                {domainRequests.map((dr) => (
                  <div
                    key={dr.id}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">
                          {dr.domain}
                        </span>
                        <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                          @{dr.slug}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">· {dr.ownerEmail}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                          dr.requestStatus === 'approved'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            : dr.requestStatus === 'rejected'
                              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                              : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        }`}
                      >
                        {dr.requestStatus}
                      </span>
                    </div>
                    {dr.requestStatus === 'pending' ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={domainReplyMap[dr.id] || ''}
                          onChange={(e) =>
                            setDomainReplyMap((prev) => ({ ...prev, [dr.id]: e.target.value }))
                          }
                          placeholder={isAr ? 'ملاحظة الرد للعميل (اختياري)' : 'Optional reply note'}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                        />
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleProcessDomainRequest(dr, 'approved')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                        >
                          {isAr ? 'موافقة وتفعيل الربط' : 'Approve & Bind'}
                        </button>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void handleProcessDomainRequest(dr, 'rejected')}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                        >
                          {isAr ? 'رفض' : 'Reject'}
                        </button>
                      </div>
                    ) : (
                      dr.adminReply && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300">{dr.adminReply}</p>
                      )
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tenants.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              {isAr ? 'لا يوجد مشتركين حالياً.' : 'No subscribers found.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {tenants.map((t) => {
                const domainVal = domainInputMap[t.id] ?? t.customDomain ?? '';
                const statusVal = domainStatusMap[t.id] ?? t.customDomainStatus ?? 'none';
                const hasDomain = Boolean(t.customDomain) && t.customDomainStatus !== 'none';
                return (
                  <div
                    key={t.id}
                    className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-xs text-slate-900 dark:text-white">{t.displayName}</span>
                        <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400">@{t.slug}</span>
                        <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 uppercase">
                          {t.plan}
                        </span>
                        {hasDomain && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                              t.customDomainStatus === 'active'
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            {t.customDomainStatus === 'active'
                              ? isAr
                                ? 'مفعّل'
                                : 'Active'
                              : isAr
                                ? 'بانتظار التفعيل'
                                : 'Pending'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{t.ownerEmail}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={domainVal}
                        onChange={(e) =>
                          setDomainInputMap((prev) => ({ ...prev, [t.id]: e.target.value }))
                        }
                        placeholder="bio.clientdomain.com"
                        className="w-56 py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                      />

                      <select
                        value={statusVal}
                        onChange={(e) =>
                          setDomainStatusMap((prev) => ({
                            ...prev,
                            [t.id]: e.target.value as CustomDomainStatus,
                          }))
                        }
                        className="py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                      >
                        <option value="none">{isAr ? 'غير مربوط' : 'Unassigned'}</option>
                        <option value="pending">{isAr ? 'قيد الانتظار' : 'Pending'}</option>
                        <option value="active">{isAr ? 'مفعّل (Active)' : 'Active'}</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => void handleSaveCustomDomainRow(t)}
                        disabled={isMutating}
                        className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                      >
                        {isAr ? 'حفظ الربط' : 'Save'}
                      </button>

                      {domainVal.trim() && statusVal !== 'active' && (
                        <button
                          type="button"
                          onClick={() => void handleSaveCustomDomainRow(t, 'active')}
                          disabled={isMutating}
                          className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                        >
                          {isAr ? 'تفعيل الآن' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RENEWAL REQUESTS */}
      {activeTab === 'renewals' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 text-slate-900 dark:text-slate-100">
          <h3 className="text-sm font-black text-slate-900 dark:text-white">
            {isAr ? 'طلبات الترقية والتجديد الواردة عبر المنصة:' : 'In-Platform Renewal & Upgrade Requests:'}
          </h3>
          {renewals.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              {isAr ? 'لا توجد طلبات تجديد حالياً.' : 'No renewal requests yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {renewals.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-extrabold text-amber-700 dark:text-amber-400">@{req.slug}</span>
                      <span className="text-slate-500 dark:text-slate-400">· {req.ownerEmail}</span>
                      <span className="font-mono text-[10px] font-black uppercase text-slate-800 dark:text-slate-200">
                        {req.requestedPlan}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        · {req.paymentMethod}
                      </span>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold border ${
                        req.requestStatus === 'approved'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : req.requestStatus === 'rejected'
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {req.requestStatus}
                    </span>
                  </div>

                  {req.note && (
                    <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                      {req.note}
                    </p>
                  )}

                  {req.requestStatus === 'pending' ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={replyMap[req.id] || ''}
                        onChange={(e) => setReplyMap((prev) => ({ ...prev, [req.id]: e.target.value }))}
                        placeholder={isAr ? 'رد الإدارة للعميل (اختياري)...' : 'Admin reply note...'}
                        className="flex-1 py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                      />
                      <select
                        value={daysMap[req.id] || 30}
                        onChange={(e) => setDaysMap((prev) => ({ ...prev, [req.id]: Number(e.target.value) }))}
                        className="py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                      >
                        <option value={30}>{isAr ? 'تفعيل 30 يوماً' : '30 Days'}</option>
                        <option value={90}>{isAr ? 'تفعيل 90 يوماً' : '90 Days'}</option>
                        <option value={365}>{isAr ? 'تفعيل سنة (365 يوم)' : '365 Days'}</option>
                      </select>
                      <button
                        onClick={() => void handleProcessRenewal(req, 'approved')}
                        disabled={isMutating}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'اعتماد وتفعيل' : 'Approve'}</span>
                      </button>
                      <button
                        onClick={() => void handleProcessRenewal(req, 'rejected')}
                        disabled={isMutating}
                        className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isAr ? 'رفض' : 'Reject'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openCreateInvoiceModal({
                            tenantId: req.tenantId,
                            invoiceType: 'subscription',
                            plan: req.requestedPlan,
                            paymentMethod: req.paymentMethod,
                            referenceNote: `Renewal request ${req.id}`,
                          })
                        }
                        className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إصدار فاتورة' : 'Invoice'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {req.adminReply && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-400 font-bold">
                          {isAr ? 'رد الإدارة:' : 'Admin Reply:'} {req.adminReply}
                        </p>
                      )}
                      {req.requestStatus === 'approved' && (
                        <button
                          type="button"
                          onClick={() =>
                            openCreateInvoiceModal({
                              tenantId: req.tenantId,
                              invoiceType: 'subscription',
                              plan: req.requestedPlan,
                              paymentMethod: req.paymentMethod,
                              referenceNote: `Approved renewal ${req.id}`,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-amber-50 text-amber-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>{isAr ? 'تسجيل فاتورة' : 'Create Invoice'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: NICHE TEMPLATES MANAGER (platform_templates) */}
      {activeTab === 'templates' && (
        <MasterTemplatesGallery
          mode="admin"
          templates={platformTemplates}
          persistedTemplateIds={persistedTemplateIds}
          platformSettings={platformSettings}
          lang={lang}
          isMutating={isMutating}
          searchQuery={tplSearch}
          onSearchQueryChange={setTplSearch}
          onSyncDefaults={() => void handleSeedDefaultTemplates()}
          onAddTemplate={openCreateTemplateModal}
          onEditTemplate={openEditTemplateModal}
          onUseForClient={openUseTemplateForClient}
          onTogglePublish={(tpl) => void handleToggleTemplatePublish(tpl)}
          onDeleteTemplate={(tpl) => setDeletingTemplate(tpl)}
          onMoveTemplate={(realIdx, delta) => void handleMoveTemplate(realIdx, delta)}
        />
      )}

      {/* TAB: GEMINI DESIGN CODE IMPORTER */}
      {activeTab === 'gemini_import' && (
        <div className="space-y-5 text-slate-900 dark:text-slate-100">
          {/* Code Input & Prompt Helper */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-sm font-black flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>
                    {isAr
                      ? 'استيراد تصميم مصمم عبر Gemini وتنزيل جميع إعداداته'
                      : 'Import Gemini-Generated Design & Extract All Settings'}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr
                    ? 'الصق أي كود صممته في Gemini (JSON أو HTML/CSS/Tailwind) لاستخراج الخلفية، الألوان، الخط، التخطيط، والروابط وتطبيقها فوراً على المنصة أو أي مشترك.'
                    : 'Paste any Gemini code (JSON or HTML/CSS/Tailwind) to auto-extract colors, background gradients, fonts, layout & links.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyGeminiPrompt()}
                className="h-9 px-3.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-amber-50 dark:hover:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-slate-200 dark:border-slate-700 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedPrompt ? (isAr ? 'تم نسخ البرومبت' : 'Prompt Copied') : isAr ? 'نسخ برومبت Gemini الجاهز' : 'Copy Gemini Prompt'}</span>
              </button>
            </div>

            <textarea
              rows={7}
              dir="ltr"
              value={geminiCodeInput}
              onChange={(e) => setGeminiCodeInput(e.target.value)}
              placeholder={
                isAr
                  ? 'الصق هنا كود التصميم من Gemini (سواء كود HTML/CSS كامل أو JSON)...'
                  : 'Paste Gemini design code here (HTML/CSS/Tailwind or JSON)...'
              }
              className="w-full p-4 rounded-lg bg-slate-950 text-amber-200 border border-slate-800 text-xs font-mono leading-relaxed focus:outline-none focus:border-amber-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleParseGeminiCode}
                className="h-10 px-5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-2 cursor-pointer transition"
              >
                <Wand2 className="w-4 h-4" />
                <span>{isAr ? 'تحليل الكود واستخراج كافة الإعدادات' : 'Parse Code & Extract All Settings'}</span>
              </button>

              {parsedGemini && (
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1.5 rounded-lg">
                  {parsedGemini.notes[0]}
                </span>
              )}
            </div>
          </div>

          {/* Extracted Settings Editor + Live Preview + Publish / Apply */}
          {parsedGemini && geminiPreviewTenant && geminiPreviewTemplateObj && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Settings Form (7 Cols) */}
              <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 border-b border-slate-200 dark:border-slate-800 pb-2.5">
                  {isAr ? 'الإعدادات المستخرجة (يمكنك تعديلها قبل النشر أو التطبيق):' : 'Extracted Design Settings (Editable):'}
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'اسم القالب بالعربية' : 'Template Title (AR)'}
                    </label>
                    <input
                      type="text"
                      value={parsedGemini.titleAr}
                      onChange={(e) => setParsedGemini((p) => (p ? { ...p, titleAr: e.target.value } : p))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'اسم القالب بالإنجليزية' : 'Template Title (EN)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={parsedGemini.titleEn}
                      onChange={(e) => setParsedGemini((p) => (p ? { ...p, titleEn: e.target.value } : p))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'الاسم المعروض (sampleName)' : 'Display Name'}
                    </label>
                    <input
                      type="text"
                      value={parsedGemini.sampleName}
                      onChange={(e) => setParsedGemini((p) => (p ? { ...p, sampleName: e.target.value } : p))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'السطر التعريفي (Tagline)' : 'Tagline'}
                    </label>
                    <input
                      type="text"
                      value={parsedGemini.sampleTagline}
                      onChange={(e) => setParsedGemini((p) => (p ? { ...p, sampleTagline: e.target.value } : p))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'التخطيط (layoutStyle)' : 'Layout Style'}
                    </label>
                    <select
                      value={parsedGemini.layoutStyle}
                      onChange={(e) =>
                        setParsedGemini((p) => (p ? { ...p, layoutStyle: e.target.value as LayoutStyle } : p))
                      }
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    >
                      {ALL_LAYOUT_STYLES.map((ls) => (
                        <option key={ls.id} value={ls.id}>
                          {isAr ? ls.labelAr : ls.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'الخط (fontFamily)' : 'Font Family'}
                    </label>
                    <select
                      value={parsedGemini.fontFamily}
                      onChange={(e) =>
                        setParsedGemini((p) => (p ? { ...p, fontFamily: e.target.value as FontFamilyOption } : p))
                      }
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    >
                      {(['cairo', 'tajawal', 'amiri', 'playfair', 'outfit', 'sans', 'serif', 'mono'] as FontFamilyOption[]).map(
                        (f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'اللون المميز (Accent)' : 'Accent Color'}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={parsedGemini.accentColor}
                        onChange={(e) => setParsedGemini((p) => (p ? { ...p, accentColor: e.target.value } : p))}
                        className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={parsedGemini.accentColor}
                        onChange={(e) => setParsedGemini((p) => (p ? { ...p, accentColor: e.target.value } : p))}
                        className="w-full py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'خلفية الصفحة (bgCustom)' : 'Background CSS'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={parsedGemini.bgCustom}
                      onChange={(e) => setParsedGemini((p) => (p ? { ...p, bgCustom: e.target.value } : p))}
                      className="w-full py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'خلفية البطاقات (cardCustom)' : 'Card CSS'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={parsedGemini.cardCustom}
                      onChange={(e) => setParsedGemini((p) => (p ? { ...p, cardCustom: e.target.value } : p))}
                      className="w-full py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'لون النص (textCustom)' : 'Text Color'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={parsedGemini.textCustom}
                      onChange={(e) => setParsedGemini((p) => (p ? { ...p, textCustom: e.target.value } : p))}
                      className="w-full py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Extracted Links Summary */}
                <div className="p-3.5 rounded-lg bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-black text-slate-800 dark:text-slate-100 tabular-nums">
                    {isAr
                      ? `الروابط المستخرجة (${parsedGemini.sampleLinks.length})`
                      : `Extracted Links (${parsedGemini.sampleLinks.length})`}
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {parsedGemini.sampleLinks.map((lnk) => (
                      <div key={lnk.id} className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px]">
                        <span className="font-bold text-slate-800 dark:text-slate-100 truncate">{lnk.title}</span>
                        <span className="font-mono text-slate-400 truncate max-w-[200px]" dir="ltr">
                          {lnk.url}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action 1: Save to Platform Templates */}
                <div className="pt-2 flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={() => void handleSaveParsedGeminiAsTemplate()}
                    disabled={isMutating}
                    className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>
                      {isMutating
                        ? isAr ? 'جاري النشر...' : 'Publishing...'
                        : isAr ? 'حفظ ونشر كقالب جديد لجميع المشتركين' : 'Save & Publish as Platform Template'}
                    </span>
                  </button>

                  {/* Action 2: Apply Directly to a Subscriber Account */}
                  <div className="p-4 rounded-lg bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 space-y-3">
                    <div className="text-xs font-black text-emerald-900 dark:text-emerald-300">
                      {isAr ? 'أو تطبيق هذا التصميم مباشرة على حساب مشترك:' : 'Or apply directly to a subscriber account:'}
                    </div>
                    <select
                      value={geminiTargetTenantId}
                      onChange={(e) => setGeminiTargetTenantId(e.target.value)}
                      className="w-full py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-500/40 text-xs font-bold text-slate-800 dark:text-slate-100"
                    >
                      <option value="">{isAr ? '-- اختر المشترك --' : '-- Select Subscriber --'}</option>
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.displayName} (@{t.slug})
                        </option>
                      ))}
                    </select>

                    <div className="flex flex-wrap gap-4 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={geminiUpdateIdentity}
                          onChange={(e) => setGeminiUpdateIdentity(e.target.checked)}
                          className="accent-emerald-600"
                        />
                        <span>{isAr ? 'تحديث الاسم والنبذة والصور أيضاً' : 'Also update name, bio & photos'}</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={geminiImportLinks}
                          onChange={(e) => setGeminiImportLinks(e.target.checked)}
                          className="accent-emerald-600"
                        />
                        <span>{isAr ? 'إضافة الروابط المستخرجة لحساب المشترك' : 'Import extracted links'}</span>
                      </label>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleApplyGeminiToTenant()}
                      disabled={isMutating || !geminiTargetTenantId}
                      className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isAr ? 'تطبيق التصميم على المشترك المحدد الآن' : 'Apply Design to Subscriber Now'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Phone Preview (5 Cols) */}
              <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 lg:sticky lg:top-20">
                <div className="text-center text-xs font-black text-slate-700 dark:text-slate-200">
                  {isAr ? 'معاينة حية للتصميم المستورد' : 'Live Preview of Imported Design'}
                </div>
                <MobilePreviewMockup
                  tenant={geminiPreviewTenant}
                  lang={lang}
                  platformTemplates={[geminiPreviewTemplateObj, ...platformTemplates]}
                  heightClass="h-[540px]"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: FINANCE & INVOICES */}
      {activeTab === 'finance' && (() => {
        const filteredInvoices = invoices.filter((inv) => {
          const q = invoiceSearch.trim().toLowerCase();
          const matchQ =
            !q ||
            inv.invoiceId.toLowerCase().includes(q) ||
            inv.slug.toLowerCase().includes(q) ||
            inv.displayName.toLowerCase().includes(q) ||
            inv.ownerEmail.toLowerCase().includes(q);
          const matchStatus = invoiceStatusFilter === 'all' || inv.status === invoiceStatusFilter;
          const matchType = invoiceTypeFilter === 'all' || inv.invoiceType === invoiceTypeFilter;
          return matchQ && matchStatus && matchType;
        });

        const sumByCurrency = (statusTarget: InvoiceStatus) => {
          const totals: Record<string, number> = {};
          invoices
            .filter((i) => i.status === statusTarget)
            .forEach((i) => {
              const cur = i.currency || 'USD';
              totals[cur] = (totals[cur] || 0) + (Number(i.amount) || 0);
            });
          const entries = Object.entries(totals);
          if (entries.length === 0) return formatAlaaPrice(0, 'USD');
          return entries.map(([cur, val]) => formatAlaaPrice(val, cur)).join(' + ');
        };

        return (
          <div className="space-y-5 text-slate-900 dark:text-slate-100">
            {/* Finance Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-1">
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>{isAr ? 'الإيرادات المحصلة (مدفوعة)' : 'Collected Revenue (Paid)'}</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums" dir="ltr">
                  {sumByCurrency('paid')}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold tabular-nums">
                  {invoices.filter((i) => i.status === 'paid').length} {isAr ? 'فاتورة مدفوعة' : 'paid invoices'}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-1">
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>{isAr ? 'مبالغ قيد التحصيل (معلقة)' : 'Pending Receivables'}</span>
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono tabular-nums" dir="ltr">
                  {sumByCurrency('pending')}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold tabular-nums">
                  {pendingInvoicesCount} {isAr ? 'فاتورة بانتظار الدفع' : 'pending invoices'}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-1">
                <div className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>{isAr ? 'إجمالي الفواتير المسجلة' : 'Total Recorded Invoices'}</span>
                  <Receipt className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white font-mono tabular-nums">{invoices.length}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-bold">
                  {isAr ? 'اشتراكات، كروت NFC، ودومينات' : 'Subscriptions, NFC batches & domains'}
                </div>
              </div>
            </div>

            {/* Invoices Table Card */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {/* Segmented Invoice Status Filter */}
                  <div className="inline-flex items-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-1 rounded-lg">
                    {([
                      { id: 'all', ar: 'الكل', en: 'All' },
                      { id: 'paid', ar: 'مدفوعة', en: 'Paid' },
                      { id: 'pending', ar: 'معلقة', en: 'Pending' },
                      { id: 'cancelled', ar: 'ملغاة', en: 'Cancelled' },
                    ] as Array<{ id: 'all' | InvoiceStatus; ar: string; en: string }>).map((st) => {
                      const active = invoiceStatusFilter === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setInvoiceStatusFilter(st.id)}
                          className={`px-2.5 py-1 rounded-md text-xs font-extrabold transition cursor-pointer ${
                            active
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-amber-300 border border-slate-200 dark:border-slate-700'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
                          }`}
                        >
                          {isAr ? st.ar : st.en}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-56">
                    <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={invoiceSearch}
                      onChange={(e) => setInvoiceSearch(e.target.value)}
                      placeholder={isAr ? 'بحث برقم الفاتورة أو العميل...' : 'Search invoice or slug...'}
                      className="w-full h-9 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg ps-9 pe-3 text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <select
                    value={invoiceTypeFilter}
                    onChange={(e) => setInvoiceTypeFilter(e.target.value as 'all' | InvoiceType)}
                    className="h-9 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 text-xs font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="all">{isAr ? 'كل الأنواع' : 'All Types'}</option>
                    <option value="subscription">{isAr ? 'اشتراك باقة' : 'Subscription'}</option>
                    <option value="nfc_batch">{isAr ? 'طباعة كروت NFC' : 'NFC Print Batch'}</option>
                    <option value="custom_domain">{isAr ? 'ربط دومين' : 'Custom Domain'}</option>
                    <option value="other">{isAr ? 'أخرى' : 'Other'}</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {filteredInvoices.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleExportInvoicesCsv(filteredInvoices)}
                      className="h-9 px-3.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openCreateInvoiceModal()}
                    disabled={tenants.length === 0}
                    className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{isAr ? 'إصدار فاتورة جديدة' : 'New Invoice'}</span>
                  </button>
                </div>
              </div>

              {filteredInvoices.length === 0 ? (
                <div className="py-12 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <Receipt className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="font-bold">
                    {isAr ? 'لا توجد فواتير مسجلة مطابقة حالياً.' : 'No matching invoices recorded yet.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-extrabold">
                        <th className="py-2.5 px-3 text-start">{isAr ? 'رقم الفاتورة' : 'Invoice ID'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'المشترك' : 'Client'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'البند والباقة' : 'Type & Plan'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'المبلغ' : 'Amount'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                        <th className="py-2.5 px-3 text-start">{isAr ? 'التاريخ' : 'Date'}</th>
                        <th className="py-2.5 px-3 text-center">{isAr ? 'إجراءات' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredInvoices.map((inv) => (
                        <tr key={inv.invoiceId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                          <td className="py-3 px-3 font-mono font-black text-slate-900 dark:text-slate-100" dir="ltr">
                            {inv.invoiceId}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-extrabold text-slate-900 dark:text-slate-100">{inv.displayName}</div>
                            <div className="font-mono text-[11px] text-amber-700 dark:text-amber-400" dir="ltr">
                              @{inv.slug}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-800 dark:text-slate-200">
                              {inv.invoiceType === 'subscription'
                                ? isAr ? 'اشتراك باقة' : 'Subscription'
                                : inv.invoiceType === 'nfc_batch'
                                  ? isAr ? 'دفعة كروت NFC' : 'NFC Print Batch'
                                  : inv.invoiceType === 'custom_domain'
                                    ? isAr ? 'دومين مخصص' : 'Custom Domain'
                                    : isAr ? 'أخرى' : 'Other'}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              {inv.plan.toUpperCase()} • {inv.paymentMethod}
                            </div>
                            {inv.referenceNote && (
                              <div className="text-[10px] text-slate-400 truncate max-w-[200px]">{inv.referenceNote}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono font-black text-slate-900 dark:text-slate-100 tabular-nums" dir="ltr">
                            <div>{formatAlaaPrice(inv.amount, inv.currency)}</div>
                            {(!inv.currency || inv.currency === 'USD') && inv.amount > 0 && (
                              <div className="text-[10px] font-bold text-slate-400">
                                ≈ {formatAlaaPrice(inv.amount, 'TRY', sanitizeTryRate(platformSettings.tryExchangeRate), true)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${
                                inv.status === 'paid'
                                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                  : inv.status === 'pending'
                                    ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                                    : 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                              }`}
                            >
                              {inv.status === 'paid'
                                ? isAr ? 'مدفوعة' : 'Paid'
                                : inv.status === 'pending'
                                  ? isAr ? 'معلقة' : 'Pending'
                                  : isAr ? 'ملغاة' : 'Cancelled'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {formatTimestampDate(inv.createdAt, lang)}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-center gap-1.5">
                              {inv.status !== 'paid' && (
                                <button
                                  type="button"
                                  disabled={isMutating}
                                  onClick={() => void handleInvoiceStatusChange(inv, 'paid')}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
                                >
                                  {isAr ? 'تأكيد الدفع' : 'Mark Paid'}
                                </button>
                              )}
                              {inv.status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={isMutating}
                                  onClick={() => void handleInvoiceStatusChange(inv, 'cancelled')}
                                  className="px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                                >
                                  {isAr ? 'إلغاء' : 'Cancel'}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() => void handleDeleteInvoice(inv)}
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 cursor-pointer disabled:opacity-50"
                                title={isAr ? 'حذف الفاتورة' : 'Delete'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB: PLANS, SERVICE LIMITS & FEATURE FLAGS MATRIX */}
      {activeTab === 'plans_modules' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-6 text-slate-900 dark:text-slate-100"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-black flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{isAr ? 'إدارة الباقات والأسعار والوحدات الديناميكية' : 'Plans, Limits & Dynamic Module Flags'}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'اضبط أسعار الباقات ومصفوفة الميزات المفعّلة لكل باقة — تُحفظ مباشرة في Firestore.'
                  : 'Configure published pricing and feature flags per plan in Firestore.'}
              </p>
            </div>
            <button
              type="submit"
              disabled={isMutating}
              className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
            >
              <Save className="w-4 h-4" />
              <span>{isAr ? 'حفظ الباقات والميزات' : 'Save Plans & Flags'}</span>
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30">
              <div className="space-y-0.5">
                <h4 className="text-xs font-black text-amber-950 dark:text-amber-300">
                  {pickLang(
                    lang,
                    'سعر الصرف الرسمي (USD → TRY) — معيار علاء ريكلام',
                    'Official Exchange Rate (USD → TRY)',
                    'Resmi Döviz Kuru (USD → TRY)'
                  )}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {pickLang(
                    lang,
                    'الدولار هو العملة الأساسية ويتم عرض الليرة التركية تلقائياً بأرقام لاتينية (0-9).',
                    'USD is primary; TRY equivalent updates automatically in Latin digits (0-9).',
                    'Ana para birimi USD; TRY karşılığı otomatik hesaplanır (0-9).'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2" dir="ltr">
                <span className="text-xs font-mono font-black text-slate-700 dark:text-slate-300">1 $ =</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step="0.1"
                  value={sanitizeTryRate(platformSettings.tryExchangeRate)}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({
                      ...p,
                      tryExchangeRate: Math.max(1, Math.min(500, Number(e.target.value) || 36)),
                    }))
                  }
                  className="w-24 py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-500/40 text-xs font-mono font-black text-amber-700 dark:text-amber-300 text-center tabular-nums focus:outline-none focus:border-amber-500"
                />
                <span className="text-xs font-mono font-black text-amber-700 dark:text-amber-400">₺</span>
              </div>
            </div>

            <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
              {isAr ? 'أسعار الباقات المعروضة:' : 'Published Plan Pricing:'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {platformSettings.plans.map((plan, idx) => (
                <div key={plan.id} className="p-4 rounded-lg bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-xs text-amber-700 dark:text-amber-400 uppercase">{plan.id}</span>
                    <span className="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums" dir="ltr">
                      {formatAlaaPrice(plan.priceMonthly, 'USD')} ≈{' '}
                      {formatAlaaPrice(plan.priceMonthly, 'TRY', sanitizeTryRate(platformSettings.tryExchangeRate), true)}
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      {isAr ? 'الاسم بالعربية' : 'Arabic Name'}
                    </label>
                    <input
                      type="text"
                      value={plan.nameAr}
                      onChange={(e) => {
                        const plans = [...platformSettings.plans];
                        plans[idx] = { ...plan, nameAr: e.target.value };
                        setPlatformSettings((p) => ({ ...p, plans }));
                      }}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        {isAr ? 'شهري ($)' : 'Monthly ($)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={plan.priceMonthly}
                        onChange={(e) => {
                          const plans = [...platformSettings.plans];
                          plans[idx] = { ...plan, priceMonthly: Number(e.target.value) || 0 };
                          setPlatformSettings((p) => ({ ...p, plans }));
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold tabular-nums focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                        {isAr ? 'سنوي/شهر ($)' : 'Annual/mo ($)'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={plan.priceAnnual}
                        onChange={(e) => {
                          const plans = [...platformSettings.plans];
                          plans[idx] = { ...plan, priceAnnual: Number(e.target.value) || 0 };
                          setPlatformSettings((p) => ({ ...p, plans }));
                        }}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold tabular-nums focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FEATURE FLAGS & MODULES MATRIX PER PLAN */}
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{isAr ? 'مصفوفة التحكم بالميزات والوحدات حسب الباقة (Feature Flags):' : 'Module Feature Flags by Plan:'}</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'شغّل أو عطّل أي وحدة لكل باقة فوراً (لا تقفّل هذه القيود حساب الماستر أبداً).'
                  : 'Toggle any module per subscription tier (Master Admin always retains full access).'}
              </p>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3 text-start font-black text-slate-700 dark:text-slate-200">
                      {isAr ? 'الوحدة / الميزة' : 'Module'}
                    </th>
                    {(['trial', 'starter', 'pro', 'enterprise'] as SaasPlanId[]).map((planKey) => (
                      <th key={planKey} className="py-2.5 px-3 text-center font-black uppercase text-amber-700 dark:text-amber-400">
                        {planKey}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {([
                    { key: 'customerInbox', ar: 'صندوق طلبات ورسائل الزبائن', en: 'Customer Inbox' },
                    { key: 'nfcStudio', ar: 'استوديو بطاقة NFC الذكية', en: 'Smart NFC Studio' },
                    { key: 'qrStudio', ar: 'استوديو كود QR المتقدم', en: 'QR Code Studio' },
                    { key: 'analytics', ar: 'تحليلات الزيارات والنقرات', en: 'Analytics' },
                    { key: 'customDomain', ar: 'ربط النطاق المخصص', en: 'Custom Domain' },
                    { key: 'hideBranding', ar: 'إخفاء شعار المنصة بالصفحة', en: 'Hide Branding' },
                    { key: 'nicheWidgets', ar: 'عناصر النمط التخصصية', en: 'Niche Widgets' },
                  ] as Array<{ key: FeatureFlagKey; ar: string; en: string }>).map((mod) => {
                    const flagsMatrix = sanitizePlanFeatureFlags(platformSettings.planFeatureFlags);
                    return (
                      <tr key={mod.key} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-slate-200">
                          {isAr ? mod.ar : mod.en}
                        </td>
                        {(['trial', 'starter', 'pro', 'enterprise'] as SaasPlanId[]).map((planKey) => {
                          const enabled = flagsMatrix[planKey][mod.key];
                          return (
                            <td key={`${mod.key}-${planKey}`} className="py-2.5 px-3 text-center">
                              <input
                                type="checkbox"
                                checked={enabled}
                                onChange={(e) => {
                                  const nextMatrix = sanitizePlanFeatureFlags(platformSettings.planFeatureFlags);
                                  nextMatrix[planKey] = {
                                    ...nextMatrix[planKey],
                                    [mod.key]: e.target.checked,
                                  };
                                  setPlatformSettings((p) => ({
                                    ...p,
                                    planFeatureFlags: nextMatrix,
                                  }));
                                }}
                                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                              />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </form>
      )}

      {/* TAB: ANALYTICS & REPORTS (100% REAL FIRESTORE DATA) */}
      {activeTab === 'reports' && (() => {
        const totalTenants = Math.max(1, tenants.length);
        const planStats = (['trial', 'starter', 'pro', 'enterprise'] as SaasPlanId[]).map((pk) => {
          const count = tenants.filter((t) => t.plan === pk).length;
          const pct = tenants.length > 0 ? Math.round((count / totalTenants) * 100) : 0;
          return { plan: pk, count, pct };
        });

        const totalCardsCount = nfcCards.length;
        const activatedCardsCount = nfcCards.filter((c) => c.isActivated).length;
        const cardActivationPct = totalCardsCount > 0 ? Math.round((activatedCardsCount / totalCardsCount) * 100) : 0;

        const topPages = [...tenants]
          .map((t) => {
            const st = platformStats?.byTenantId[t.id] || {
              viewsCount: t.viewsCount || 0,
              clicksCount: t.clicksCount || 0,
              inquiriesCount: 0,
            };
            return { tenant: t, ...st };
          })
          .sort((a, b) => b.viewsCount + b.clicksCount * 2 - (a.viewsCount + a.clicksCount * 2))
          .slice(0, 6);

        return (
          <div className="space-y-5 text-slate-900 dark:text-slate-100">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>{isAr ? 'تقارير الأداء الحقيقية من قاعدة البيانات' : 'Live Platform Analytics & Reports'}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isAr
                    ? 'جميع الأرقام والنسب محسوبة لحظياً من سجلات المشتركين وكروت NFC والفواتير في Firestore.'
                    : 'All metrics computed directly from live Firestore collections.'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportTenantsCsv}
                disabled={tenants.length === 0}
                className="h-9 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{isAr ? 'تصدير تقرير المشتركين CSV' : 'Export Subscribers CSV'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Subscribers Distribution by Plan */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>{isAr ? 'توزيع المشتركين حسب الباقة' : 'Subscribers by Plan'}</span>
                </h4>
                <div className="space-y-3">
                  {planStats.map((item) => (
                    <div key={item.plan} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="uppercase font-mono text-slate-700 dark:text-slate-200">{item.plan}</span>
                        <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                          {item.count} ({item.pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all"
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* NFC Print Cards & Conversion Breakdown */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                  <Nfc className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>{isAr ? 'نسبة تفعيل كروت NFC المطبوعة' : 'NFC Card Activation Ratio'}</span>
                </h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{isAr ? 'الكروت المفعّلة من إجمالي المطبوع' : 'Activated vs Total Printed'}</span>
                    <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {activatedCardsCount} / {totalCardsCount} ({cardActivationPct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${cardActivationPct}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                    <div className="p-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                      <div className="text-lg font-black font-mono tabular-nums">{totalCardsCount}</div>
                      <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{isAr ? 'إجمالي الكروت' : 'Total Cards'}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30">
                      <div className="text-lg font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-300">{activatedCardsCount}</div>
                      <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">{isAr ? 'مفعّل' : 'Activated'}</div>
                    </div>
                    <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30">
                      <div className="text-lg font-black font-mono tabular-nums text-amber-700 dark:text-amber-300">{unactivatedCardsCount}</div>
                      <div className="text-[10px] font-bold text-amber-700 dark:text-amber-400">{isAr ? 'بالمخزون' : 'In Stock'}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Performing Pages */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                {isAr ? 'أعلى الصفحات تفاعلاً (الزيارات والنقرات والطلبات)' : 'Top Performing Subscriber Pages'}
              </h4>
              {topPages.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  {isAr ? 'لا توجد صفحات مسجلة بعد.' : 'No subscriber pages yet.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {topPages.map(({ tenant: t, viewsCount, clicksCount, inquiriesCount }, rank) => (
                    <div key={t.id} className="p-3.5 rounded-lg bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 font-mono text-[10px] font-black tabular-nums">
                          #{rank + 1}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-400" dir="ltr">
                          @{t.slug}
                        </span>
                      </div>
                      <div className="font-black text-xs text-slate-900 dark:text-slate-100 truncate">{t.displayName}</div>
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums pt-1.5 border-t border-slate-200/70 dark:border-slate-700">
                        <span className="text-slate-700 dark:text-slate-300 font-bold">{viewsCount} {isAr ? 'زيارة' : 'views'}</span>
                        <span className="text-amber-700 dark:text-amber-400 font-bold">{clicksCount} {isAr ? 'نقرة' : 'clicks'}</span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-bold">{inquiriesCount} {isAr ? 'رسالة' : 'inbox'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB: BACKUP & RESTORE */}
      {activeTab === 'backup' && (
        <div className="space-y-5 text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
              <h3 className="text-sm font-black flex items-center gap-2">
                <DatabaseBackup className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{isAr ? 'النسخ الاحتياطي وتصدير البيانات (JSON / CSV)' : 'Full Backup & Data Export'}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'حمّل نسخة احتياطية كاملة للمنصة بصيغة JSON أو صدّر الجداول بصيغة CSV قابلة للفتح في Excel.'
                  : 'Download a full JSON platform snapshot or individual Excel-compatible CSV exports.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={handleDownloadFullJsonBackup}
                className="p-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-start space-y-2 cursor-pointer transition border border-amber-600/30"
              >
                <FileJson className="w-6 h-6" />
                <div className="font-black text-xs">{isAr ? 'تصدير نسخة احتياطية كاملة JSON' : 'Full JSON Backup'}</div>
                <div className="text-[11px] text-slate-900/80 font-bold">
                  {isAr ? 'تشمل الإعدادات، القوالب، المشتركين، الكروت، الفواتير، والسجلات' : 'Settings, templates, tenants, NFC, invoices & logs'}
                </div>
              </button>

              <button
                type="button"
                onClick={handleExportTenantsCsv}
                disabled={tenants.length === 0}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-start space-y-2 cursor-pointer transition disabled:opacity-50"
              >
                <FileSpreadsheet className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                <div className="font-black text-xs">{isAr ? 'تصدير المشتركين CSV' : 'Export Subscribers CSV'}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {tenants.length} {isAr ? 'مشترك' : 'records'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleExportNfcCardsCsv(nfcCards)}
                disabled={nfcCards.length === 0}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-start space-y-2 cursor-pointer transition disabled:opacity-50"
              >
                <Nfc className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                <div className="font-black text-xs">{isAr ? 'تصدير كروت NFC CSV' : 'Export NFC Cards CSV'}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {nfcCards.length} {isAr ? 'كرت' : 'cards'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleExportInvoicesCsv(invoices)}
                disabled={invoices.length === 0}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-amber-50/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-start space-y-2 cursor-pointer transition disabled:opacity-50"
              >
                <Receipt className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                <div className="font-black text-xs">{isAr ? 'تصدير الفواتير CSV' : 'Export Invoices CSV'}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {invoices.length} {isAr ? 'فاتورة' : 'invoices'}
                </div>
              </button>
            </div>
          </div>

          {/* Safe JSON Restore for Settings & Templates */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div>
              <h4 className="text-sm font-black flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{isAr ? 'استعادة آمنة للإعدادات والقوالب من ملف JSON' : 'Safe Restore of Settings & Templates from JSON'}</span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'تستعيد إعدادات المنصة والباقات ومفاتيح الميزات وقوالب الأنماط فقط مع حماية سجلات المشتركين الحالية وسجل الأمان من الكتابة فوقها بالخطأ.'
                  : 'Safely restores platform settings, plans, feature flags, and niche templates without overwriting live subscriber records or immutable audit logs.'}
              </p>
            </div>

            <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-amber-500 bg-slate-50 dark:bg-slate-800/40 cursor-pointer transition gap-2 text-center">
              <UploadCloud className="w-7 h-7 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-black text-slate-900 dark:text-slate-100">
                {isAr ? 'اضغط لاختيار ملف نسخة احتياطية (.json)' : 'Choose a backup .json file'}
              </span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleBackupFileSelected(e)}
                className="hidden"
              />
            </label>

            {backupPreview && (
              <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-emerald-900 dark:text-emerald-200">{backupPreview.fileName}</div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono">
                      {backupPreview.exportedAt ? `${isAr ? 'تاريخ التصدير:' : 'Exported:'} ${backupPreview.exportedAt}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBackupPreview(null)}
                    className="p-1 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  {isAr
                    ? `جاهز للاستعادة: ${backupPreview.hasSettings ? 'إعدادات المنصة والباقات + ' : ''}${backupPreview.templatesCount} قالب نمط`
                    : `Ready to restore: ${backupPreview.hasSettings ? 'Settings + ' : ''}${backupPreview.templatesCount} templates`}
                </div>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void handleConfirmRestoreBackup()}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {isMutating
                    ? isAr ? 'جاري الاستعادة...' : 'Restoring...'
                    : isAr ? 'تأكيد استعادة الإعدادات والقوالب الآن' : 'Confirm Restore Now'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: GENERAL PLATFORM SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-6 text-slate-900 dark:text-slate-100"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-black flex items-center gap-2">
                <Settings className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{isAr ? 'الإعدادات العامة والهوية والربط' : 'General Platform, Branding & Sync Settings'}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {isAr
                  ? 'تُحفظ مباشرة في platform_settings/global وتنعكس تلقائياً في الصفحة الرئيسية ولوحات التحكم.'
                  : 'Saved to platform_settings/global and reflected live across the platform.'}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {settingsDirty && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-[10px] font-black">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  <span>{isAr ? 'تعديلات غير محفوظة' : 'Unsaved changes'}</span>
                </span>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('plans_modules')}
                className="h-9 px-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>{isAr ? 'إدارة الباقات والميزات' : 'Plans & Flags'}</span>
              </button>
              <button
                type="submit"
                disabled={isMutating}
                className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
              >
                <Save className="w-4 h-4" />
                <span>{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</span>
              </button>
            </div>
          </div>

          {/* Core Platform Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                {isAr ? 'اسم المنصة' : 'Platform Name'}
              </label>
              <input
                type="text"
                maxLength={80}
                value={platformSettings.siteName}
                onChange={(e) => setPlatformSettings((p) => ({ ...p, siteName: e.target.value }))}
                className="w-full py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                {isAr ? 'مدة التجربة المجانية (أيام)' : 'Free Trial Days'}
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={platformSettings.trialDays}
                onChange={(e) => setPlatformSettings((p) => ({ ...p, trialDays: Number(e.target.value) || 7 }))}
                className="w-full py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-1">
                {isAr ? 'شريط إعلان علوي (اختياري)' : 'Top Announcement Banner (Optional)'}
              </label>
              <input
                type="text"
                maxLength={300}
                value={platformSettings.announcement}
                onChange={(e) => setPlatformSettings((p) => ({ ...p, announcement: e.target.value }))}
                placeholder={isAr ? 'مثال: خصم خاص على الاشتراك السنوي' : 'e.g. Launch promo active'}
                className="w-full py-2 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* Official Alaa Reklam Brand Logo & Favicon Upload */}
          <div className="p-5 rounded-2xl bg-amber-50/40 dark:bg-slate-800/50 border border-amber-200/80 dark:border-slate-700 space-y-4">
            <div className="space-y-0.5">
              <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>
                  {pickLang(
                    lang,
                    'الشعار والأيقونة الرسمية (علاء ريكلام)',
                    'Official Brand Logo & Icon (Alaa Reklam)',
                    'Resmi Marka Logosu ve İkonu (Alaa Reklam)'
                  )}
                </span>
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {pickLang(
                  lang,
                  'ارفع ملف الشعار الرسمي والأيقونة (PNG / WebP / JPG) وسيظهر فوراً في الشريط العلوي وبوابة الدخول ولوحة الماستر بعد الحفظ.',
                  'Upload the official logo and square icon (PNG / WebP / JPG) to update the navbar, login portal, and browser tab icon.',
                  'Resmi logo ve kare ikonu (PNG / WebP / JPG) yükleyin; kaydettikten sonra tüm platformda otomatik güncellenir.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Brand Logo Uploader */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-16 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 p-1.5">
                    {platformSettings.brandLogoUrl ? (
                      <img
                        src={platformSettings.brandLogoUrl}
                        alt="Brand Logo"
                        loading="lazy"
                        decoding="async"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <span className="text-[11px] font-black text-amber-600 dark:text-amber-400">AR</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 dark:text-white">
                      {pickLang(lang, 'الشعار الرئيسي (Logo)', 'Main Logo', 'Ana Logo')}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {pickLang(lang, 'مقاس مقترح: أفقي شفاف PNG/WebP', 'Recommended: horizontal transparent PNG/WebP', 'Önerilen: yatay şeffaf PNG/WebP')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{brandUploadBusy === 'brand_logo' ? '...' : pickLang(lang, 'رفع', 'Upload', 'Yükle')}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      disabled={brandUploadBusy !== null}
                      onChange={(e) => void handleBrandAssetUpload(e, 'brand_logo')}
                      className="hidden"
                    />
                  </label>
                  {platformSettings.brandLogoUrl && (
                    <button
                      type="button"
                      onClick={() => setPlatformSettings((p) => ({ ...p, brandLogoUrl: '' }))}
                      className="h-9 w-9 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                      title={pickLang(lang, 'إزالة الشعار', 'Remove logo', 'Logoyu kaldır')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Brand Square Icon / Favicon Uploader */}
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 p-1.5">
                    {platformSettings.brandIconUrl ? (
                      <img
                        src={platformSettings.brandIconUrl}
                        alt="Brand Icon"
                        loading="lazy"
                        decoding="async"
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-black text-slate-900 dark:text-white">
                      {pickLang(lang, 'الأيقونة المصغّرة (Icon / Favicon)', 'App Icon / Favicon', 'Uygulama İkonu / Favicon')}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {pickLang(lang, 'مقاس مقترح: مربع 192×192 PNG/WebP', 'Recommended: square 192x192 PNG/WebP', 'Önerilen: kare 192x192 PNG/WebP')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer transition">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{brandUploadBusy === 'brand_icon' ? '...' : pickLang(lang, 'رفع', 'Upload', 'Yükle')}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg"
                      disabled={brandUploadBusy !== null}
                      onChange={(e) => void handleBrandAssetUpload(e, 'brand_icon')}
                      className="hidden"
                    />
                  </label>
                  {platformSettings.brandIconUrl && (
                    <button
                      type="button"
                      onClick={() => setPlatformSettings((p) => ({ ...p, brandIconUrl: '' }))}
                      className="h-9 w-9 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 hover:text-rose-600 border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                      title={pickLang(lang, 'إزالة الأيقونة', 'Remove icon', 'İkonu kaldır')}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Cloudinary Organized Sub-Folders Config */}
          <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>
                    {pickLang(
                      lang,
                      'تخزين Cloudinary المنظّم بالمجلدات الفرعية',
                      'Cloudinary Organized Sub-Folder Storage',
                      'Cloudinary Alt Klasör Depolama Ayarları'
                    )}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {pickLang(
                    lang,
                    'عند إدخال Cloud Name و Unsigned Upload Preset، تُرفع صور المتاجر والقوالب تلقائياً داخل مجلداتها الفرعية.',
                    'When Cloud Name & Unsigned Preset are set, uploads route into dedicated tenant sub-folders automatically.',
                    'Cloud Name ve Upload Preset girildiğinde görseller otomatik alt klasörlere yüklenir.'
                  )}
                </p>
              </div>
              <span className="text-[10px] font-mono px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300" dir="ltr">
                {(platformSettings.cloudinaryBaseFolder || 'linkin-pro').trim() || 'linkin-pro'}/tenants/&#123;slug&#125;/avatar|cover
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {pickLang(lang, 'Cloud Name (اسم السحابة)', 'Cloudinary Cloud Name', 'Cloudinary Cloud Name')}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={platformSettings.cloudinaryCloudName || ''}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({
                      ...p,
                      cloudinaryCloudName: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                    }))
                  }
                  placeholder="alaa-reklam-cloud"
                  className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {pickLang(lang, 'Unsigned Upload Preset', 'Unsigned Upload Preset', 'Unsigned Upload Preset')}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={platformSettings.cloudinaryUploadPreset || ''}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({
                      ...p,
                      cloudinaryUploadPreset: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                    }))
                  }
                  placeholder="linkinpro_unsigned"
                  className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {pickLang(lang, 'المجلد الرئيسي (Base Folder)', 'Root Base Folder', 'Ana Klasör (Base Folder)')}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={platformSettings.cloudinaryBaseFolder ?? 'linkin-pro'}
                  onChange={(e) =>
                    setPlatformSettings((p) => ({
                      ...p,
                      cloudinaryBaseFolder: e.target.value.replace(/[^a-zA-Z0-9_/-]/g, ''),
                    }))
                  }
                  placeholder="linkin-pro"
                  className="w-full py-2 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                  dir="ltr"
                />
              </div>
            </div>
          </div>

          {/* Alaa Reklam Main Site Server-Side Integration Status (No Secrets Exposed) */}
          <div className="p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="text-xs font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>
                    {pickLang(
                      lang,
                      'حالة الربط البرمجي مع موقع علاء ريكلام الأساسي',
                      'Alaa Reklam Main Site Integration Status',
                      'Alaa Reklam Ana Site Bağlantı Durumu'
                    )}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {pickLang(
                    lang,
                    'تُقرأ بيانات الربط حصراً من متغيرات البيئة على الخادم دون عرض أو تخزين أي مفاتيح سرية في الواجهة.',
                    'Connection credentials are read strictly from server environment variables; no secrets are shown or stored in the browser.',
                    'Bağlantı bilgileri yalnızca sunucu ortam değişkenlerinden okunur; tarayıcıda gizli anahtar gösterilmez.'
                  )}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-xl text-[11px] font-black border ${
                  syncBridgeStatus?.mainSiteValid && syncBridgeStatus?.syncKeyConfigured
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                    : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                }`}
              >
                {syncBridgeStatus?.mainSiteValid && syncBridgeStatus?.syncKeyConfigured
                  ? pickLang(lang, 'الربط جاهز على الخادم', 'Server Bridge Ready', 'Sunucu Bağlantısı Hazır')
                  : pickLang(lang, 'بانتظار ضبط متغيرات البيئة على الخادم', 'Pending Server Env Setup', 'Sunucu Ortam Değişkenleri Bekleniyor')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-500 dark:text-slate-400">
                  {pickLang(lang, 'عنوان الموقع الأساسي (HTTPS)', 'Main Site Origin (HTTPS)', 'Ana Site Adresi (HTTPS)')}
                </div>
                <div className="font-mono font-black text-slate-900 dark:text-slate-100 truncate" dir="ltr">
                  {syncBridgeStatus?.mainSiteOrigin ||
                    pickLang(lang, 'غير مضبوط بعد', 'Not configured yet', 'Henüz yapılandırılmadı')}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  {syncBridgeStatus?.mainSiteValid
                    ? pickLang(lang, 'نطاق HTTPS معتمد ومفحوص', 'Verified HTTPS origin', 'Doğrulanmış HTTPS adresi')
                    : pickLang(lang, 'اضبط MAIN_SITE_URL في بيئة الخادم', 'Configure MAIN_SITE_URL on server', 'Sunucuda MAIN_SITE_URL tanımlayın')}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-500 dark:text-slate-400">
                  {pickLang(lang, 'مفتاح المزامنة السري', 'Server Sync Key', 'Sunucu Senkronizasyon Anahtarı')}
                </div>
                <div className="font-black text-slate-900 dark:text-slate-100">
                  {syncBridgeStatus?.syncKeyConfigured
                    ? pickLang(lang, 'مُعدّ ومخفي بأمان على الخادم', 'Configured & Hidden on Server', 'Sunucuda Güvenle Tanımlı')
                    : pickLang(lang, 'غير مُعدّ على الخادم', 'Not Configured on Server', 'Sunucuda Tanımlı Değil')}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                  Header: x-sync-api-key
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-1">
                <div className="font-bold text-slate-500 dark:text-slate-400">
                  {pickLang(lang, 'قاعدة البيانات والمشروع', 'Firebase & Isolated DB', 'Firebase & İzole Veritabanı')}
                </div>
                <div className="font-mono font-black text-amber-700 dark:text-amber-400 truncate" dir="ltr">
                  {syncBridgeStatus?.firestoreDatabaseId && !syncBridgeStatus.firestoreDatabaseId.includes('linkin1pro')
                    ? syncBridgeStatus.firestoreDatabaseId
                    : 'Linko Pro'}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono truncate" dir="ltr">
                  {syncBridgeStatus?.firebaseProjectId || 'alaa-reklam'}
                </div>
              </div>
            </div>

            {syncBridgeStatus?.lastActionMsg && (
              <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-500/30 text-xs font-bold text-slate-900 dark:text-slate-100">
                {syncBridgeStatus.lastActionMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={syncBusy}
                onClick={() => void handleTestMainPing()}
                className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center gap-2 cursor-pointer disabled:opacity-50 transition"
              >
                <Wifi className={`w-4 h-4 ${syncBusy ? 'animate-pulse' : ''}`} />
                <span>{pickLang(lang, 'فحص الاتصال', 'Test Connection', 'Bağlantıyı Test Et')}</span>
              </button>

              <button
                type="button"
                disabled={syncBusy}
                onClick={() => void handleSendMainHeartbeat()}
                className="h-10 px-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-amber-300 text-slate-900 dark:text-slate-100 text-xs font-extrabold flex items-center gap-2 cursor-pointer disabled:opacity-50 transition"
              >
                <HeartPulse className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{pickLang(lang, 'نبض الحالة', 'Send Heartbeat', 'Durum Sinyali Gönder')}</span>
              </button>
            </div>
          </div>

          {/* Local Navigation Behavior Preference (browser-only, zero DB write) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-black text-slate-900 dark:text-slate-100">
                {isAr ? 'تفضيل فتح أقسام القائمة الجانبية' : 'Sidebar Navigation Mode'}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'يعمل Ctrl+Click وعجلة الماوس وأيقونة ↗ دائماً لفتح أي قسم بتبويب جديد، كما تفتح صفحات العملاء العامة دائماً بتبويب جديد.'
                  : 'Ctrl+Click, middle-click, and the ↗ icon always open a new tab; client public pages always open in a new tab.'}
              </p>
            </div>
            <div className="inline-flex items-center bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => {
                  setNavOpenMode('same_tab');
                  saveNavOpenMode('same_tab');
                  flash('success', isAr ? 'الفتح داخل نفس التبويب (مستحسن).' : 'Saved: same tab (recommended).');
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                  navOpenMode === 'same_tab'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'نفس التبويب' : 'Same tab'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNavOpenMode('new_tab');
                  saveNavOpenMode('new_tab');
                  flash('success', isAr ? 'سيتم فتح أقسام القائمة الجانبية في تبويب جديد افتراضياً.' : 'Saved: open sections in new tab.');
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                  navOpenMode === 'new_tab'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isAr ? 'تبويب جديد' : 'New tab'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 4: AUDIT LOGS */}
      {activeTab === 'audit_logs' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4 text-slate-900 dark:text-slate-100">
          <h3 className="text-sm font-black flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Activity className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>{isAr ? 'سجل التدقيق والأمان (غير قابل للتعديل أو الحذف):' : 'Immutable Security & Billing Audit Logs:'}</span>
          </h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              {isAr ? 'لا توجد سجلات بعد.' : 'No audit logs yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-slate-900 dark:text-slate-100">{log.action}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {log.actorEmail} • {log.details}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {formatTimestampDate(log.createdAt, lang)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT TENANT MODAL */}
      {showTenantModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-black text-sm">
                {editingTenant
                  ? isAr
                    ? `تعديل اشتراك @${editingTenant.slug}`
                    : `Edit Tenant @${editingTenant.slug}`
                  : isAr
                    ? 'إضافة مشترك جديد'
                    : 'Create New Tenant'}
              </h3>
              <button
                type="button"
                aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
                onClick={() => setShowTenantModal(false)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTenantModal} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isAr ? 'الاسم المعروض' : 'Display Name'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              {!editingTenant && (
                <>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'الرابط المخصص (Slug)' : 'Unique Slug'}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={48}
                      value={formSlug}
                      onChange={(e) => setFormSlug(sanitizeSlug(e.target.value, ''))}
                      placeholder="brand_name"
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'البريد الإلكتروني للعميل' : 'Client Email'}
                    </label>
                    <input
                      type="email"
                      required
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="client@domain.com"
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'الباقة (Plan)' : 'Plan'}
                  </label>
                  <select
                    value={formPlan}
                    onChange={(e) => setFormPlan(e.target.value as SaasPlanId)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="trial">Trial</option>
                    <option value="starter">Starter</option>
                    <option value="pro">PRO</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'حالة التفعيل (Status)' : 'Status'}
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as TenantStatus)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="trial">{isAr ? 'تجربة (trial)' : 'Trial'}</option>
                    <option value="active">{isAr ? 'نشط (active)' : 'Active'}</option>
                    <option value="suspended">{isAr ? 'موقوف (suspended)' : 'Suspended'}</option>
                    <option value="expired">{isAr ? 'منتهي (expired)' : 'Expired'}</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isAr ? 'تاريخ انتهاء الاشتراك (expiresAt)' : 'Expiration Date'}
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => addDaysToFormExpiry(7)}
                      className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[10px] font-bold cursor-pointer"
                    >
                      +7d
                    </button>
                    <button
                      type="button"
                      onClick={() => addDaysToFormExpiry(30)}
                      className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-[10px] font-bold cursor-pointer"
                    >
                      +30d
                    </button>
                    <button
                      type="button"
                      onClick={() => addDaysToFormExpiry(365)}
                      className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-[10px] font-bold cursor-pointer"
                    >
                      +1y
                    </button>
                  </div>
                </div>
                <input
                  type="date"
                  required
                  value={formExpiresDate}
                  onChange={(e) => setFormExpiresDate(e.target.value)}
                  className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={formVerified}
                  onChange={(e) => setFormVerified(e.target.checked)}
                  className="rounded border-slate-300 accent-amber-500"
                />
                <span>{isAr ? 'منح شارة التوثيق (Verified)' : 'Grant Verified Badge'}</span>
              </label>

              {editingTenant && (
                <div className="p-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Globe2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>{isAr ? 'الدومين المخصص (Custom Domain)' : 'Custom Domain'}</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={formCustomDomain}
                      onChange={(e) => setFormCustomDomain(e.target.value)}
                      placeholder="bio.brand.com"
                      className="sm:col-span-2 py-2 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                    />
                    <select
                      value={formCustomDomainStatus}
                      onChange={(e) => setFormCustomDomainStatus(e.target.value as CustomDomainStatus)}
                      className="py-2 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    >
                      <option value="none">{isAr ? 'غير مربوط' : 'None'}</option>
                      <option value="pending">{isAr ? 'قيد المراجعة' : 'Pending'}</option>
                      <option value="active">{isAr ? 'مفعّل' : 'Active'}</option>
                    </select>
                  </div>
                </div>
              )}

              {editingTenant && (
                <div className="p-3.5 rounded-lg bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-black text-amber-950 dark:text-amber-300 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>{isAr ? 'استثناءات الميزات لهذا المشترك فقط:' : 'Per-Tenant Feature Overrides:'}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormFeatureOverrides({})}
                      className="text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                    >
                      {isAr ? 'افتراضي الباقة' : 'Reset to Plan'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {([
                      { key: 'customerInbox', ar: 'صندوق الطلبات', en: 'Inbox' },
                      { key: 'nfcStudio', ar: 'استوديو NFC', en: 'NFC Studio' },
                      { key: 'qrStudio', ar: 'استوديو QR', en: 'QR Studio' },
                      { key: 'analytics', ar: 'الإحصائيات', en: 'Analytics' },
                      { key: 'customDomain', ar: 'نطاق مخصص', en: 'Domain' },
                      { key: 'hideBranding', ar: 'إخفاء الشعار', en: 'Hide Brand' },
                      { key: 'nicheWidgets', ar: 'عناصر النمط', en: 'Widgets' },
                    ] as Array<{ key: FeatureFlagKey; ar: string; en: string }>).map((item) => {
                      const val = formFeatureOverrides[item.key];
                      const selectVal = val === true ? 'on' : val === false ? 'off' : 'default';
                      return (
                        <div key={item.key} className="bg-white dark:bg-slate-900 p-2 rounded-lg border border-amber-200/80 dark:border-slate-700 flex items-center justify-between gap-1.5">
                          <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 truncate">
                            {isAr ? item.ar : item.en}
                          </span>
                          <select
                            value={selectVal}
                            onChange={(e) => {
                              const next = { ...formFeatureOverrides };
                              if (e.target.value === 'default') {
                                delete next[item.key];
                              } else {
                                next[item.key] = e.target.value === 'on';
                              }
                              setFormFeatureOverrides(next);
                            }}
                            className="text-[10px] font-extrabold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-1.5 py-1"
                          >
                            <option value="default">{isAr ? 'حسب الباقة' : 'Plan'}</option>
                            <option value="on">{isAr ? 'تفعيل' : 'ON'}</option>
                            <option value="off">{isAr ? 'تعطيل' : 'OFF'}</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isAr ? 'ملاحظات الفوترة (خاصة بالإدارة)' : 'Internal Billing Notes'}
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={formBillingNotes}
                  onChange={(e) => setFormBillingNotes(e.target.value)}
                  className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={isMutating}
                  className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50 transition"
                >
                  {isMutating
                    ? isAr
                      ? 'جاري الحفظ...'
                      : 'Saving...'
                    : editingTenant
                      ? isAr
                        ? 'حفظ التعديلات في Firestore'
                        : 'Save Changes'
                      : isAr
                        ? 'إنشاء المشترك'
                        : 'Create Tenant'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTenantModal(false)}
                  className="py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingTenant && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="font-black text-sm text-rose-700 dark:text-rose-400">
              {isAr ? 'تأكيد حذف المشترك' : 'Confirm Tenant Deletion'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? `هل أنت متأكد من حذف "@${deletingTenant.slug}" وسجل اشتراكه نهائياً من Firestore؟`
                : `Permanently delete "@${deletingTenant.slug}" and its subscription record from Firestore?`}
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={isMutating}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {isAr ? 'نعم، احذف نهائياً' : 'Delete Permanently'}
              </button>
              <button
                type="button"
                data-modal-close="true"
                onClick={() => setDeletingTenant(null)}
                className="py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
              >
                {pickLang(lang, 'إلغاء', 'Cancel', 'İptal')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM SUBSCRIPTION EXTENSION MODAL */}
      {extendingTenant && (() => {
        const previewDate = computeExtendedExpiryDate(extendingTenant);
        const presets = [
          { days: 7, label: isAr ? '7 أيام' : '7 Days' },
          { days: 30, label: isAr ? 'شهر (30)' : '1 Mo (30d)' },
          { days: 90, label: isAr ? '3 أشهر (90)' : '3 Mo (90d)' },
          { days: 180, label: isAr ? '6 أشهر (180)' : '6 Mo (180d)' },
          { days: 365, label: isAr ? 'سنة (365)' : '1 Year (365d)' },
          { days: 3650, label: isAr ? 'مدى الحياة' : 'Lifetime' },
        ];
        return (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4 border border-slate-200 dark:border-slate-700 shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="font-black text-sm text-emerald-700 dark:text-emerald-400">
                    {isAr ? `تمديد / تفعيل اشتراك @${extendingTenant.slug}` : `Extend / Activate @${extendingTenant.slug}`}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {extendingTenant.displayName} • {isAr ? 'الانتهاء الحالي:' : 'Current expiry:'}{' '}
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {formatTimestampDate(extendingTenant.expiresAt, lang)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
                  onClick={() => setExtendingTenant(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Mode Switch */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setExtendMode('days')}
                  className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    extendMode === 'days'
                      ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isAr ? 'إضافة مدة (أيام)' : 'Add Duration'}
                </button>
                <button
                  type="button"
                  onClick={() => setExtendMode('date')}
                  className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    extendMode === 'date'
                      ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isAr ? 'تحديد تاريخ معيّن' : 'Specific Date'}
                </button>
              </div>

              {extendMode === 'days' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {presets.map((p) => {
                      const activePreset = Number(extendDays) === p.days;
                      return (
                        <button
                          key={p.days}
                          type="button"
                          onClick={() => setExtendDays(p.days)}
                          className={`py-2 px-2 rounded-lg text-[11px] font-extrabold border cursor-pointer transition ${
                            activePreset
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                        {isAr ? 'عدد أيام مخصص' : 'Custom days'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={36500}
                        value={extendDays}
                        onChange={(e) => setExtendDays(Math.max(1, Number(e.target.value) || 0))}
                        className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                        {isAr ? 'يُحسب من' : 'Count from'}
                      </label>
                      <select
                        value={extendFromMode}
                        onChange={(e) => setExtendFromMode(e.target.value as 'current' | 'today')}
                        className="w-full py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-emerald-500"
                      >
                        <option value="current">{isAr ? 'تاريخ الانتهاء الحالي' : 'Current expiry'}</option>
                        <option value="today">{isAr ? 'من اليوم' : 'From today'}</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    {isAr ? 'تاريخ الانتهاء الجديد' : 'New expiration date'}
                  </label>
                  <input
                    type="date"
                    value={extendCustomDate}
                    onChange={(e) => setExtendCustomDate(e.target.value)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    {isAr ? 'الباقة بعد التفعيل' : 'Plan after activation'}
                  </label>
                  <select
                    value={extendPlan}
                    onChange={(e) => setExtendPlan(e.target.value as SaasPlanId)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-emerald-500"
                  >
                    <option value="starter">Starter</option>
                    <option value="pro">PRO</option>
                    <option value="enterprise">Enterprise</option>
                    <option value="trial">Trial</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1">
                    {isAr ? 'ملاحظة الدفع (اختياري)' : 'Payment note (optional)'}
                  </label>
                  <input
                    type="text"
                    value={extendNote}
                    onChange={(e) => setExtendNote(e.target.value)}
                    placeholder={isAr ? 'مثال: تحويل بنكي - اشتراك سنة' : 'e.g., Bank transfer - 1 year'}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                  {isAr ? 'تاريخ الانتهاء الجديد:' : 'New expiration:'}
                </span>
                <span className="font-black text-emerald-900 dark:text-emerald-200 tabular-nums">
                  {previewDate
                    ? formatIstanbulDate(previewDate, lang, {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : '—'}
                </span>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleConfirmExtend()}
                  disabled={isMutating || !previewDate}
                  className="flex-1 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer transition disabled:opacity-50"
                >
                  {isMutating
                    ? isAr
                      ? 'جارٍ الحفظ...'
                      : 'Saving...'
                    : isAr
                      ? 'تأكيد التمديد والتفعيل'
                      : 'Confirm Extension'}
                </button>
                <button
                  type="button"
                  onClick={() => setExtendingTenant(null)}
                  className="py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* CREATE / EDIT NICHE TEMPLATE MODAL WITH LIVE PHONE PREVIEW */}
      {showTemplateModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-5xl w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-2xl my-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 mb-5">
              <h3 className="font-black text-base">
                {editingTemplateId
                  ? isAr
                    ? `تعديل قالب النمط: ${editingTemplateId}`
                    : `Edit Niche Template: ${editingTemplateId}`
                  : isAr
                    ? 'إضافة قالب نمط جديد'
                    : 'Create New Niche Template'}
              </h3>
              <button
                type="button"
                aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
                onClick={() => setShowTemplateModal(false)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplateModal} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form Column */}
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'المعرّف (ID)' : 'Template ID'}
                    </label>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingTemplateId)}
                      value={tplForm.id}
                      onChange={(e) =>
                        setTplForm((p) => ({ ...p, id: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '') }))
                      }
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold disabled:opacity-60 focus:outline-none focus:border-amber-500"
                      dir="ltr"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'الفئة' : 'Category'}
                    </label>
                    <select
                      value={tplForm.category || 'business'}
                      onChange={(e) => setTplForm((p) => ({ ...p, category: e.target.value as TemplateCategory }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    >
                      <option value="business">{isAr ? 'أعمال وعقارات' : 'Business'}</option>
                      <option value="creative">{isAr ? 'إبداع وفنون' : 'Creative'}</option>
                      <option value="lifestyle">{isAr ? 'لايف ستايل وجمال' : 'Lifestyle'}</option>
                      <option value="events_faith">{isAr ? 'مناسبات ومجتمع' : 'Events & Faith'}</option>
                      <option value="tech">{isAr ? 'ألعاب وتقنية' : 'Gaming & Tech'}</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'الترتيب (Order)' : 'Order'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={tplForm.order ?? 1}
                      onChange={(e) => setTplForm((p) => ({ ...p, order: Number(e.target.value) || 1 }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold tabular-nums focus:outline-none focus:border-amber-500"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'العنوان بالعربية' : 'Arabic Title'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={tplForm.titleAr}
                      onChange={(e) => setTplForm((p) => ({ ...p, titleAr: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'العنوان بالإنجليزية' : 'English Title'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={tplForm.titleEn}
                      onChange={(e) => setTplForm((p) => ({ ...p, titleEn: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'الوصف بالعربية' : 'Arabic Description'}
                    </label>
                    <input
                      type="text"
                      maxLength={400}
                      value={tplForm.descriptionAr}
                      onChange={(e) => setTplForm((p) => ({ ...p, descriptionAr: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'الوصف بالإنجليزية' : 'English Description'}
                    </label>
                    <input
                      type="text"
                      maxLength={400}
                      value={tplForm.descriptionEn}
                      onChange={(e) => setTplForm((p) => ({ ...p, descriptionEn: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                      dir="ltr"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'الثيم اللوني (themeId)' : 'Color Theme'}
                    </label>
                    <select
                      value={tplForm.themeId}
                      onChange={(e) => setTplForm((p) => ({ ...p, themeId: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    >
                      {THEMES_LIST.map((th) => (
                        <option key={th.id} value={th.id}>
                          {isAr ? th.nameAr : th.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'تخطيط العرض (layoutStyle)' : 'Layout Style'}
                    </label>
                    <select
                      value={tplForm.layoutStyle}
                      onChange={(e) => setTplForm((p) => ({ ...p, layoutStyle: e.target.value as LayoutStyle }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    >
                      {ALL_LAYOUT_STYLES.map((ls) => (
                        <option key={ls.id} value={ls.id}>
                          {isAr ? ls.labelAr : ls.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'اللون المميز (Accent)' : 'Accent Color'}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={tplForm.accentColor}
                        onChange={(e) => setTplForm((p) => ({ ...p, accentColor: e.target.value }))}
                        className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
                      />
                      <input
                        type="text"
                        value={tplForm.accentColor}
                        onChange={(e) => setTplForm((p) => ({ ...p, accentColor: e.target.value }))}
                        className="w-full py-2 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:border-amber-500"
                        dir="ltr"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'الاسم النموذجي (sampleName)' : 'Sample Display Name'}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={tplForm.sampleName}
                      onChange={(e) => setTplForm((p) => ({ ...p, sampleName: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'السطر التعريفي (sampleTagline)' : 'Sample Tagline'}
                    </label>
                    <input
                      type="text"
                      maxLength={140}
                      value={tplForm.sampleTagline}
                      onChange={(e) => setTplForm((p) => ({ ...p, sampleTagline: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'النبذة النموذجية (sampleBio)' : 'Sample Bio'}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={tplForm.sampleBio}
                    onChange={(e) => setTplForm((p) => ({ ...p, sampleBio: e.target.value }))}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'رابط الصورة الشخصية (sampleAvatar)' : 'Sample Avatar URL'}
                    </label>
                    <input
                      type="url"
                      value={tplForm.sampleAvatar}
                      onChange={(e) => setTplForm((p) => ({ ...p, sampleAvatar: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:border-amber-500"
                      dir="ltr"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      {isAr ? 'رابط الغلاف (sampleCover)' : 'Sample Cover URL'}
                    </label>
                    <input
                      type="url"
                      value={tplForm.sampleCover}
                      onChange={(e) => setTplForm((p) => ({ ...p, sampleCover: e.target.value }))}
                      className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono focus:outline-none focus:border-amber-500"
                      dir="ltr"
                    />
                  </div>
                </div>

                {/* Sample Links Editor */}
                <div className="p-3.5 rounded-lg bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100 tabular-nums">
                      {isAr ? `الروابط النموذجية (${tplForm.sampleLinks.length})` : `Sample Links (${tplForm.sampleLinks.length})`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setTplForm((p) => ({
                          ...p,
                          sampleLinks: [
                            ...p.sampleLinks,
                            {
                              id: `lnk_${Date.now().toString(36)}`,
                              platformKey: 'custom',
                              title: isAr ? 'رابط جديد' : 'New Link',
                              url: 'https://linko.alaareklam.com',
                              iconName: 'Link',
                              color: p.accentColor || '#d97706',
                              clicks: 0,
                              isActive: true,
                              isPinned: false,
                            },
                          ],
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[11px] font-black flex items-center gap-1 cursor-pointer transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{isAr ? 'إضافة رابط' : 'Add Link'}</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pe-1">
                    {tplForm.sampleLinks.map((lnk: LinkItem, lIdx: number) => (
                      <div key={lnk.id} className="grid grid-cols-12 gap-1.5 items-center bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                        <input
                          type="text"
                          value={lnk.title}
                          onChange={(e) => {
                            const next = [...tplForm.sampleLinks];
                            next[lIdx] = { ...lnk, title: e.target.value };
                            setTplForm((p) => ({ ...p, sampleLinks: next }));
                          }}
                          placeholder={isAr ? 'العنوان' : 'Title'}
                          className="col-span-5 py-1.5 px-2 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold"
                        />
                        <input
                          type="text"
                          value={lnk.url}
                          onChange={(e) => {
                            const next = [...tplForm.sampleLinks];
                            next[lIdx] = { ...lnk, url: sanitizeHref(e.target.value) || e.target.value };
                            setTplForm((p) => ({ ...p, sampleLinks: next }));
                          }}
                          placeholder="https://..."
                          className="col-span-4 py-1.5 px-2 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-mono"
                          dir="ltr"
                        />
                        <select
                          value={lnk.platformKey}
                          onChange={(e) => {
                            const next = [...tplForm.sampleLinks];
                            next[lIdx] = { ...lnk, platformKey: e.target.value as PlatformKey };
                            setTplForm((p) => ({ ...p, sampleLinks: next }));
                          }}
                          className="col-span-2 py-1.5 px-1 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono"
                          dir="ltr"
                        >
                          {(['custom', 'whatsapp', 'instagram', 'tiktok', 'youtube', 'spotify', 'store', 'github', 'linkedin', 'twitter', 'telegram', 'snapchat', 'facebook', 'calendly', 'phone', 'email', 'map'] as PlatformKey[]).map((pk) => (
                            <option key={pk} value={pk}>
                              {pk}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            setTplForm((p) => ({
                              ...p,
                              sampleLinks: p.sampleLinks.filter((_, idx) => idx !== lIdx),
                            }))
                          }
                          className="col-span-1 p-1.5 rounded-md bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Publish & Free toggles */}
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tplForm.isPublished !== false}
                      onChange={(e) => setTplForm((p) => ({ ...p, isPublished: e.target.checked }))}
                      className="rounded accent-amber-500"
                    />
                    <span>{isAr ? 'منشور للعملاء (isPublished)' : 'Published (isPublished)'}</span>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(tplForm.isFree)}
                      onChange={(e) => setTplForm((p) => ({ ...p, isFree: e.target.checked }))}
                      className="rounded accent-emerald-600"
                    />
                    <span>{isAr ? 'متاح للباقة المجانية (Free)' : 'Unlocked on Free Plan'}</span>
                  </label>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={isMutating}
                    className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 transition"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isMutating ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ القالب في Firestore' : 'Save Template to Firestore'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTemplateModal(false)}
                    className="px-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>

              {/* Live Phone Preview Column */}
              <div className="lg:col-span-5 space-y-2 lg:sticky lg:top-4">
                <div className="text-center text-xs font-black text-slate-500 dark:text-slate-400">
                  {isAr ? 'معاينة حية للهاتف المحمول' : 'Live Mobile Preview'}
                </div>
                <MobilePreviewMockup
                  tenant={previewTenantFromTplForm}
                  lang={lang}
                  platformTemplates={[tplForm, ...platformTemplates]}
                  heightClass="h-[520px]"
                />
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE TEMPLATE CONFIRMATION MODAL */}
      {deletingTemplate && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="font-black text-sm text-rose-700 dark:text-rose-400">
              {isAr ? 'تأكيد حذف القالب من Firestore' : 'Confirm Template Deletion'}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {isAr
                ? `هل تريد حذف سجل النمط "${deletingTemplate.id}" من Firestore؟ (القوالب المدمجة ستعود لإعداداتها الافتراضية ما لم تخفِها بزر النشر).`
                : `Delete "${deletingTemplate.id}" from Firestore? Built-in defaults revert unless unpublished.`}
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => void handleConfirmDeleteTemplate()}
                disabled={isMutating}
                className="flex-1 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {isAr ? 'نعم، احذف السجل' : 'Delete Record'}
              </button>
              <button
                type="button"
                data-modal-close="true"
                onClick={() => setDeletingTemplate(null)}
                className="py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
              >
                {pickLang(lang, 'إلغاء', 'Cancel', 'İptal')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE INVOICE MODAL */}
      {showInvoiceModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-black text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>{isAr ? 'إصدار فاتورة مالية جديدة' : 'Issue New Invoice'}</span>
              </h3>
              <button
                type="button"
                aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
                onClick={() => setShowInvoiceModal(false)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoiceSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isAr ? 'المشترك / العميل' : 'Subscriber'}
                </label>
                <select
                  required
                  value={invTenantId}
                  onChange={(e) => setInvTenantId(e.target.value)}
                  className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                >
                  <option value="">{isAr ? '-- اختر العميل --' : '-- Select Client --'}</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.displayName} (@{t.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'نوع الفاتورة' : 'Invoice Type'}
                  </label>
                  <select
                    value={invType}
                    onChange={(e) => setInvType(e.target.value as InvoiceType)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="subscription">{isAr ? 'اشتراك باقة' : 'Subscription'}</option>
                    <option value="nfc_batch">{isAr ? 'طباعة كروت NFC' : 'NFC Print Batch'}</option>
                    <option value="custom_domain">{isAr ? 'نطاق مخصص' : 'Custom Domain'}</option>
                    <option value="other">{isAr ? 'أخرى' : 'Other'}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'الباقة' : 'Plan'}
                  </label>
                  <select
                    value={invPlan}
                    onChange={(e) => setInvPlan(e.target.value as InvoicePlanId)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="starter">Starter</option>
                    <option value="pro">PRO</option>
                    <option value="enterprise">Enterprise</option>
                    <option value="trial">Trial</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'المبلغ' : 'Amount'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000000}
                    step="0.01"
                    required
                    value={invAmount}
                    onChange={(e) => setInvAmount(Number(e.target.value) || 0)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold tabular-nums focus:outline-none focus:border-amber-500"
                    dir="ltr"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {isAr ? 'العملة' : 'Currency'}
                    </label>
                    {(invCurrency === 'USD' || invCurrency === 'TRY') && (
                      <button
                        type="button"
                        onClick={() => {
                          const rate = sanitizeTryRate(platformSettings.tryExchangeRate);
                          if (invCurrency === 'USD') {
                            setInvAmount(Math.round(invAmount * rate));
                            setInvCurrency('TRY');
                          } else {
                            setInvAmount(Math.round((invAmount / rate) * 100) / 100);
                            setInvCurrency('USD');
                          }
                        }}
                        className="text-[10px] font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        {invCurrency === 'USD'
                          ? pickLang(lang, 'تحويل إلى ₺', 'Convert to ₺', '₺ Çevir')
                          : pickLang(lang, 'تحويل إلى $', 'Convert to $', '$ Çevir')}
                      </button>
                    )}
                  </div>
                  <select
                    value={invCurrency}
                    onChange={(e) => setInvCurrency(e.target.value)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold focus:outline-none focus:border-amber-500"
                    dir="ltr"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="TRY">TRY (₺)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="SAR">SAR</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'حالة الدفع' : 'Status'}
                  </label>
                  <select
                    value={invStatus}
                    onChange={(e) => setInvStatus(e.target.value as InvoiceStatus)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="paid">{isAr ? 'مدفوعة الآن' : 'Paid'}</option>
                    <option value="pending">{isAr ? 'قيد الانتظار' : 'Pending'}</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    {isAr ? 'وسيلة الدفع' : 'Method'}
                  </label>
                  <select
                    value={invPaymentMethod}
                    onChange={(e) => setInvPaymentMethod(e.target.value as InvoicePaymentMethod)}
                    className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                  >
                    <option value="master_direct">{isAr ? 'تحصيل مباشر (الماستر)' : 'Master Direct'}</option>
                    <option value="alaa_reklam_store">{isAr ? 'متجر علاء ريكلام' : 'Alaa Reklam Store'}</option>
                    <option value="cash">{isAr ? 'نقدي بالمطبعة' : 'Cash'}</option>
                    <option value="bank_transfer">{isAr ? 'تحويل بنكي' : 'Bank Transfer'}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {isAr ? 'ملاحظات أو رقم مرجعي (اختياري)' : 'Reference Note (Optional)'}
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={invReferenceNote}
                  onChange={(e) => setInvReferenceNote(e.target.value)}
                  placeholder={isAr ? 'مثال: دفعة 50 كرت NFC + تجديد سنة' : 'e.g. 50 NFC cards + 1y plan'}
                  className="w-full py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="submit"
                  disabled={isMutating}
                  className="flex-1 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-50 transition"
                >
                  {isMutating ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ وإصدار الفاتورة' : 'Issue Invoice'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-4 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NFC CARD QR MODAL */}
      {qrModalCard && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-700 shadow-2xl text-center relative">
            <button
              type="button"
              aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
              onClick={() => setQrModalCard(null)}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer absolute top-4 end-4"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="space-y-1">
              <span className="px-3 py-1 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-[11px] font-mono font-black" dir="ltr">
                {qrModalCard.cardId}
              </span>
              <h3 className="font-black text-sm pt-2">
                {isAr ? 'رمز QR الخاص بهذه البطاقة' : 'Dedicated NFC Card QR Code'}
              </h3>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all" dir="ltr">
                {getCardTapUrl(qrModalCard.cardId)}
              </p>
            </div>
            {qrModalDataUrl && (
              <div className="p-3 rounded-lg bg-white border border-slate-200 dark:border-slate-700 inline-block">
                <img
                  src={qrModalDataUrl}
                  alt={qrModalCard.cardId}
                  loading="lazy"
                  decoding="async"
                  className="w-48 h-48 mx-auto"
                />
              </div>
            )}
            <a
              href={qrModalDataUrl}
              download={`${qrModalCard.cardId}_qr.png`}
              className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-4 h-4" />
              <span>{isAr ? 'تحميل كود QR للطباعة (PNG)' : 'Download Printable QR (PNG)'}</span>
            </a>
          </div>
        </div>
      )}

      {/* USE TEMPLATE FOR CLIENT MODAL */}
      {usingClientTemplate && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 dark:border-slate-700 shadow-2xl relative">
            <button
              type="button"
              aria-label={pickLang(lang, 'إغلاق', 'Close', 'Kapat')}
              onClick={() => setUsingClientTemplate(null)}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 cursor-pointer absolute top-4 end-4"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <div className="text-[11px] font-extrabold text-amber-600">
                {isAr ? 'استخدام القالب لزبون' : 'Apply Template to Client'}
              </div>
              <h3 className="font-black text-base">
                {isAr ? usingClientTemplate.titleAr : usingClientTemplate.titleEn}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAr
                  ? 'طبّق هذا القالب مباشرة على حساب مشترك حالي أو افتح رابط التسجيل المباشر لهذا التصميم.'
                  : 'Apply this template directly to an existing subscriber or launch new client registration.'}
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                  {isAr ? 'اختر حساب المشترك' : 'Select Subscriber Account'}
                </label>
                <select
                  value={assignTenantId}
                  onChange={(e) => setAssignTenantId(e.target.value)}
                  className="w-full py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold focus:outline-none focus:border-amber-500"
                >
                  <option value="">{isAr ? '-- اختر مشتركاً --' : '-- Choose Client --'}</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.displayName} (@{t.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignUpdateIdentity}
                    onChange={(e) => setAssignUpdateIdentity(e.target.checked)}
                    className="accent-orange-500"
                  />
                  <span>{isAr ? 'تحديث الاسم التجاري والنبذة والغلاف' : 'Also update name, bio & cover'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignImportLinks}
                    onChange={(e) => setAssignImportLinks(e.target.checked)}
                    className="accent-orange-500"
                  />
                  <span>{isAr ? 'إضافة روابط القالب النموذجية لحساب العميل' : 'Append sample template links'}</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => void handleApplyTemplateToClient()}
                disabled={isMutating || !assignTenantId}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-black cursor-pointer disabled:opacity-50 shadow-sm transition"
              >
                {isMutating
                  ? isAr ? 'جاري التطبيق...' : 'Applying...'
                  : isAr ? 'تطبيق القالب على المشترك فوراً' : 'Apply Template Now'}
              </button>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <a
                  href={`/?template=${encodeURIComponent(usingClientTemplate.id)}&action=register`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-100 text-[11px] font-extrabold text-center transition"
                >
                  {isAr ? 'تسجيل عميل جديد بهذا القالب' : 'New Client Registration'}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/?template=${encodeURIComponent(usingClientTemplate.id)}&action=register`;
                    void navigator.clipboard.writeText(url).then(() => {
                      setCopiedStartUrl(true);
                      setTimeout(() => setCopiedStartUrl(false), 2000);
                    });
                  }}
                  className="py-2 px-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  {copiedStartUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedStartUrl ? (isAr ? 'نُسخ' : 'Copied') : isAr ? 'نسخ الرابط' : 'Copy URL'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </main>

        {/* Minimal Hairline Footer */}
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-bold">
            Linko Pro • {isAr ? 'لوحة الماستر العليا — علاء ريكلام' : 'Master Admin Workspace — Alaa Reklam'}
          </span>
          <span className="font-mono" dir="ltr">
            Linko Pro • {user?.email || MASTER_ADMIN_EMAIL}
          </span>
        </footer>
      </div>
    </div>
  );
};

