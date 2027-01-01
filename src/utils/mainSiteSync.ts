import { auth } from '../firebase/config';

export type MainSiteEventType =
  | 'tenant_registered'
  | 'booking_created'
  | 'subscription_renew'
  | 'order_sync'
  | 'error'
  | 'operation_failed'
  | 'sync_failed'
  | 'security_alert';

export interface SubsiteConnectionStatus {
  ok: boolean;
  subsiteId?: string;
  mainSiteConfigured: boolean;
  mainSiteValid: boolean;
  mainSiteOrigin: string | null;
  syncKeyConfigured: boolean;
  firebaseProjectId?: string;
  firestoreDatabaseId?: string;
}

export interface SubsiteActionResponse {
  ok: boolean;
  endpoint?: string;
  upstreamStatus?: number;
  latencyMs?: number;
  status?: string;
  autoActivated?: boolean;
  errorCode?: string;
  error?: string;
  response?: unknown;
}

async function getBearerHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Server will enforce auth on protected routes
    }
  }
  return headers;
}

function getBrowserHttpsOrigin(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const origin = window.location?.origin || '';
  return origin.startsWith('https://') ? origin : undefined;
}

function generateEventId(prefix = 'evt'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export async function fetchSubsiteStatus(): Promise<SubsiteConnectionStatus> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/subsites/status', { headers });
  return (await res.json()) as SubsiteConnectionStatus;
}

export async function pingMainSite(testOrigin?: string): Promise<SubsiteActionResponse> {
  const headers = await getBearerHeaders();
  const origin = testOrigin || getBrowserHttpsOrigin();
  const res = await fetch('/api/subsites/test-ping', {
    method: 'POST',
    headers,
    body: JSON.stringify(origin ? { testOrigin: origin } : {}),
  });
  return (await res.json()) as SubsiteActionResponse;
}

export async function sendMainSiteHeartbeat(health: {
  serverOk: boolean;
  dbOk?: boolean;
  operationsOk?: boolean;
}): Promise<SubsiteActionResponse> {
  const headers = await getBearerHeaders();
  const body: Record<string, boolean> = { serverOk: health.serverOk };
  if (typeof health.dbOk === 'boolean') body.dbOk = health.dbOk;
  if (typeof health.operationsOk === 'boolean') body.operationsOk = health.operationsOk;

  const res = await fetch('/api/subsites/heartbeat', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  return (await res.json()) as SubsiteActionResponse;
}

export async function dispatchMainSiteEvent(payload: {
  type: MainSiteEventType;
  eventId?: string;
  title: string;
  message: string;
}): Promise<SubsiteActionResponse | null> {
  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/subsites/event', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        type: payload.type,
        eventId: payload.eventId || generateEventId('evt'),
        title: payload.title,
        message: payload.message,
      }),
    });
    return (await res.json()) as SubsiteActionResponse;
  } catch {
    return null;
  }
}

export async function syncOrderToMainSite(payload: {
  subsiteOrderId: string;
  subsiteOrigin?: string;
  currency?: string;
  notes?: string;
  customer: {
    name?: string;
    phone?: string;
    email?: string;
    city?: string;
  };
  items: Array<{
    name: string;
    quantity: number;
    sku?: string;
    note?: string;
  }>;
}): Promise<SubsiteActionResponse | null> {
  try {
    const headers = await getBearerHeaders();
    const subsiteOrigin = payload.subsiteOrigin || getBrowserHttpsOrigin();
    const res = await fetch('/api/subsites/sync-order', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subsiteOrderId: payload.subsiteOrderId,
        ...(subsiteOrigin ? { subsiteOrigin } : {}),
        currency: payload.currency || 'TRY',
        ...(payload.notes ? { notes: payload.notes } : {}),
        customer: payload.customer,
        items: payload.items,
      }),
    });
    return (await res.json()) as SubsiteActionResponse;
  } catch {
    return null;
  }
}

export async function notifyMainSiteRenewal(payload: {
  restaurantId: string;
  tenantId?: string;
  plan: 'monthly' | 'yearly';
  paymentReference?: string;
  amount: number;
  email: string;
}): Promise<SubsiteActionResponse | null> {
  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/v1/saas/renew-subscription', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    return (await res.json()) as SubsiteActionResponse;
  } catch {
    return null;
  }
}

export interface SsoExchangeResult {
  ok: boolean;
  customToken?: string;
  code?: string;
  error?: string;
}

export async function exchangeMainSiteSsoCode(
  code: string,
  slug?: string
): Promise<SsoExchangeResult> {
  try {
    const res = await fetch('/api/auth/sso-exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(slug ? { code, slug } : { code }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      customToken?: string;
      code?: string;
      error?: string;
    } | null;
    if (!res.ok || !data?.customToken) {
      return {
        ok: false,
        code: data?.code,
        error: data?.error || 'SSO exchange failed.',
      };
    }
    return { ok: true, customToken: data.customToken };
  } catch {
    return { ok: false, error: 'Could not reach SSO server endpoint.' };
  }
}

export async function performSsoCodeSignIn(
  code: string,
  slug?: string
): Promise<{ ok: boolean; code?: string; error?: string }> {
  const exchanged = await exchangeMainSiteSsoCode(code, slug);
  if (!exchanged.ok || !exchanged.customToken) {
    return { ok: false, code: exchanged.code, error: exchanged.error };
  }
  const { signInWithCustomToken } = await import('firebase/auth');
  await signInWithCustomToken(auth, exchanged.customToken);
  return { ok: true };
}

export interface SubscriptionStatusSyncResult {
  ok: boolean;
  status?: 'approved' | 'pending' | 'rejected' | 'none';
  plan?: string | null;
  rawPlan?: string | null;
  expiresAt?: string | null;
  requestId?: string | null;
  updatedTenant?: boolean;
  cached?: boolean;
  errorCode?: string;
  error?: string;
}

const SUBSCRIPTION_SYNC_CACHE_TTL_MS = 5 * 60 * 1000;
const subscriptionSyncMemoryCache = new Map<
  string,
  { at: number; result: SubscriptionStatusSyncResult }
>();

export async function syncMainSiteSubscriptionStatus(
  tenantId: string,
  options?: { forceRefresh?: boolean }
): Promise<SubscriptionStatusSyncResult | null> {
  const cleanTenantId = String(tenantId || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanTenantId) return null;

  const forceRefresh = Boolean(options?.forceRefresh);
  const now = Date.now();
  const cacheStorageKey = `lp_sub_status_${cleanTenantId}`;

  if (!forceRefresh) {
    const mem = subscriptionSyncMemoryCache.get(cleanTenantId);
    if (mem && now - mem.at < SUBSCRIPTION_SYNC_CACHE_TTL_MS) {
      return { ...mem.result, cached: true };
    }
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        const raw = window.sessionStorage.getItem(cacheStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as { at?: number; result?: SubscriptionStatusSyncResult };
          if (parsed?.result?.ok && parsed.at && now - parsed.at < SUBSCRIPTION_SYNC_CACHE_TTL_MS) {
            subscriptionSyncMemoryCache.set(cleanTenantId, { at: parsed.at, result: parsed.result });
            return { ...parsed.result, cached: true };
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
  }

  try {
    const headers = await getBearerHeaders();
    const qs = new URLSearchParams({ tenantId: cleanTenantId });
    if (forceRefresh) qs.set('refresh', '1');
    const res = await fetch(`/api/subsites/subscription-status?${qs.toString()}`, { headers });
    const data = (await res.json().catch(() => null)) as SubscriptionStatusSyncResult | null;
    if (!data) return null;
    if (res.ok && data.ok) {
      subscriptionSyncMemoryCache.set(cleanTenantId, { at: now, result: data });
      if (typeof window !== 'undefined' && window.sessionStorage) {
        try {
          window.sessionStorage.setItem(cacheStorageKey, JSON.stringify({ at: now, result: data }));
        } catch {
          // Ignore storage quota errors
        }
      }
    }
    return data;
  } catch {
    return null;
  }
}

const DEFAULT_BRAND_FAVICON = '/assets/brand/linko-pro-icon.svg';

/**
 * Dynamically updates the browser favicon when a custom brandIconUrl is configured in Master Admin settings.
 */
export function applyBrandFavicon(iconUrl?: string): void {
  if (typeof document === 'undefined') return;
  const trimmed = typeof iconUrl === 'string' ? iconUrl.trim() : '';
  const targetHref =
    trimmed &&
    (trimmed.startsWith('https://') ||
      trimmed.startsWith('data:image/') ||
      trimmed.startsWith('/assets/'))
      ? trimmed
      : DEFAULT_BRAND_FAVICON;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.href = targetHref;
}

export interface MasterSystemHealthData {
  ok: boolean;
  timestamp: string;
  server: {
    platform: string;
    arch: string;
    nodeVersion: string;
    cpuCount: number;
    cpuModel: string;
    cpuSpeedMhz: number;
    loadAvg1m: number;
    loadAvg5m: number;
    loadAvg15m: number;
    processUptimeSeconds: number;
    systemUptimeSeconds: number;
    memory: {
      totalBytes: number;
      usedBytes: number;
      freeBytes: number;
      usedPercentage: number;
      processRssBytes: number;
      processHeapUsedBytes: number;
      processHeapTotalBytes: number;
    };
  };
  database: {
    service: string;
    databaseId: string;
    projectId: string;
    status: 'operational' | 'degraded' | 'down';
    latencyMs: number;
    error?: string | null;
  };
  environment: {
    isCloudRun: boolean;
    cloudRunService: string | null;
    cloudRunRevision: string | null;
    port: number;
  };
  metrics?: {
    totalRequests: number;
    totalErrors: number;
    errorRatePercentage: number;
    bytesReceived: number;
    bytesSent: number;
    activeRequestsCount: number;
    activeSessionsCount: number;
    securityAlertsCount: number;
    serviceAvailabilityPct: number;
  };
  storage?: {
    cloudinaryAdminApiAvailable: boolean;
    cloudinaryAdminApiMessage: string;
  };
}

export async function fetchMasterSystemHealth(): Promise<MasterSystemHealthData | null> {
  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/master/system-health', { headers });
    if (!res.ok) return null;
    return (await res.json()) as MasterSystemHealthData;
  } catch {
    return null;
  }
}

