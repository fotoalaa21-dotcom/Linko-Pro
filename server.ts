import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import dns from 'node:dns/promises';
import { fileURLToPath } from 'node:url';
import express from 'express';
import compression from 'compression';
import type { Request, Response, NextFunction } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore, Timestamp } from 'firebase-admin/firestore';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import { isoBase64URL } from '@simplewebauthn/server/helpers';
import type { IndustryActivityTemplate } from './src/data/industryTemplates';
import {
  formatPublicTemplateSummary,
  MAIN_SITE_SPECIALTIES,
  mergeCatalogTemplates,
  sanitizeTemplateSlug,
} from './src/utils/templatePreview';

const CURRENT_MODULE_DIR =
  typeof __dirname !== 'undefined'
    ? __dirname
    : path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = fs.existsSync(path.resolve(CURRENT_MODULE_DIR, 'firebase-applet-config.json'))
  ? CURRENT_MODULE_DIR
  : fs.existsSync(path.resolve(CURRENT_MODULE_DIR, '..', 'firebase-applet-config.json'))
    ? path.resolve(CURRENT_MODULE_DIR, '..')
    : process.cwd();
const OFFICIAL_ORIGIN = 'https://linko.alaareklam.com';

const PORT = Number(process.env.PORT) || 3000;
const SUBSITE_ID = 'linkin-pro';
const SUBSITE_NAME = 'Linko pro';

const ALLOWED_EVENT_TYPES = new Set([
  'tenant_registered',
  'booking_created',
  'subscription_renew',
  'order_sync',
  'error',
  'operation_failed',
  'sync_failed',
  'security_alert',
] as const);

type AllowedEventType =
  | 'tenant_registered'
  | 'booking_created'
  | 'subscription_renew'
  | 'order_sync'
  | 'error'
  | 'operation_failed'
  | 'sync_failed'
  | 'security_alert';

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  try {
    const raw = fs.readFileSync(path.resolve(PROJECT_ROOT, 'firebase-applet-config.json'), 'utf8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return {};
  }
}

const firebaseAppletConfig = loadFirebaseAppletConfig();
const FIREBASE_PROJECT_ID =
  (process.env.FIREBASE_PROJECT_ID || '').trim() || firebaseAppletConfig.projectId || 'alaa-reklam';
const FIRESTORE_DATABASE_ID =
  (process.env.FIREBASE_DATABASE_ID || '').trim() ||
  firebaseAppletConfig.firestoreDatabaseId ||
  'ai-studio-linkin1pro-v2';
const MASTER_ADMIN_EMAIL = (
  (process.env.MASTER_ADMIN_EMAIL || '').trim() || 'fotoalaa21@gmail.com'
).toLowerCase();
const DEFAULT_RESTAURANT_ID = (process.env.ALAA_SUBSITE_RESTAURANT_ID || '').trim();

const adminApp =
  getApps().length > 0 ? getApp() : initializeApp({ projectId: FIREBASE_PROJECT_ID });
const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp, FIRESTORE_DATABASE_ID);

let cachedTemplatesAt = 0;
let cachedTemplatesList: IndustryActivityTemplate[] | null = null;
const TEMPLATE_CACHE_TTL_MS = 30_000;

async function loadPublishedTemplatesOnServer(): Promise<IndustryActivityTemplate[]> {
  const now = Date.now();
  if (cachedTemplatesList && now - cachedTemplatesAt < TEMPLATE_CACHE_TTL_MS) {
    return cachedTemplatesList;
  }

  try {
    const snap = await adminDb
      .collection('platform_templates')
      .where('isPublished', '==', true)
      .limit(100)
      .get();
    const docs = snap.docs.map((docSnap) => ({
      ...(docSnap.data() as Partial<IndustryActivityTemplate>),
      id: docSnap.id,
    }));
    const merged = mergeCatalogTemplates(docs, false);
    cachedTemplatesList = merged;
    cachedTemplatesAt = now;
    return merged;
  } catch {
    const fallback = mergeCatalogTemplates([], false);
    cachedTemplatesList = fallback;
    cachedTemplatesAt = now;
    return fallback;
  }
}

function isPrivateOrInternalIp(address: string): boolean {
  const lower = address.trim().toLowerCase();
  const v4Mapped = lower.startsWith('::ffff:') ? lower.slice(7) : lower;
  const ipVer = net.isIP(v4Mapped);

  if (ipVer === 4) {
    const parts = v4Mapped.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 192 && b === 0) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIP(lower) === 6) {
    if (
      lower === '::' ||
      lower === '::1' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe8') ||
      lower.startsWith('fe9') ||
      lower.startsWith('fea') ||
      lower.startsWith('feb') ||
      lower.startsWith('ff')
    ) {
      return true;
    }
    return false;
  }

  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower === 'metadata.google.internal' ||
    lower === 'metadata' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.endsWith('.localdomain')
  ) {
    return true;
  }
  if (net.isIP(lower) !== 0) {
    return isPrivateOrInternalIp(lower);
  }
  return false;
}

function parseSafeHttpsOrigin(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isBlockedHostname(parsed.hostname)) return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

function resolveMainSiteUrl(): {
  configured: boolean;
  valid: boolean;
  origin: string | null;
  hostname: string | null;
} {
  const raw = (process.env.MAIN_SITE_URL || '').trim();
  if (!raw) {
    return { configured: false, valid: false, origin: null, hostname: null };
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') {
      return { configured: true, valid: false, origin: null, hostname: null };
    }
    if (parsed.username || parsed.password) {
      return { configured: true, valid: false, origin: null, hostname: null };
    }
    if (isBlockedHostname(parsed.hostname)) {
      return { configured: true, valid: false, origin: null, hostname: null };
    }
    return {
      configured: true,
      valid: true,
      origin: parsed.origin,
      hostname: parsed.hostname,
    };
  } catch {
    return { configured: true, valid: false, origin: null, hostname: null };
  }
}

function isStaticTrustedSubsiteHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!host) return false;
  if (
    host === 'linko.alaareklam.com' ||
    host === 'www.linko.alaareklam.com' ||
    host.endsWith('.alaareklam.com') ||
    host.endsWith('.run.app')
  ) {
    return true;
  }
  const appOrigin = parseSafeHttpsOrigin(process.env.APP_URL);
  if (appOrigin) {
    try {
      if (new URL(appOrigin).hostname.toLowerCase() === host) return true;
    } catch {
      // ignore
    }
  }
  return false;
}

function resolveSubsiteOrigin(req: Request, explicitOrigin?: unknown): string | null {
  const fromBody = parseSafeHttpsOrigin(explicitOrigin);
  if (fromBody) return fromBody;

  const fromEnv = parseSafeHttpsOrigin(process.env.APP_URL);
  if (fromEnv) return fromEnv;

  const fromOriginHeader = parseSafeHttpsOrigin(req.headers.origin);
  if (fromOriginHeader) {
    try {
      const host = new URL(fromOriginHeader).hostname.toLowerCase();
      if (isStaticTrustedSubsiteHost(host)) return fromOriginHeader;
    } catch {
      // ignore
    }
  }

  const rawHost = clampString(req.headers['x-forwarded-host'] || req.headers.host, 200)
    .split(',')[0]
    .trim()
    .replace(/:\d+$/, '')
    .toLowerCase();
  if (rawHost && !/[\/\\@\s]/.test(rawHost) && isStaticTrustedSubsiteHost(rawHost)) {
    const candidate = parseSafeHttpsOrigin(`https://${rawHost}`);
    if (candidate) return candidate;
  }
  return OFFICIAL_ORIGIN;
}

function getSyncApiKey(): string {
  return (process.env.ALAA_SYNC_API_KEY || '').trim();
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

/**
 * Strips emails and phone numbers from operational event titles/messages
 * so no customer PII is ever forwarded to /api/subsites/event.
 */
function stripPiiForEventText(input: string, maxLen: number): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]')
    .replace(/(?:\+?\d[\d\s\-()]{6,}\d)/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

interface MainSiteCallResult {
  ok: boolean;
  status: number;
  latencyMs: number;
  data: unknown;
  errorCode?: string;
  error?: string;
}

type MainSiteEndpointPath =
  | '/api/subsites/test-ping'
  | '/api/subsites/heartbeat'
  | '/api/subsites/event'
  | '/api/subsites/sync-order'
  | '/api/v1/saas/renew-subscription'
  | '/api/subsites/sso/verify'
  | `/api/subsites/subscription-status?${string}`;

/**
 * Sends an authenticated server-to-server request to an approved Alaa Reklam Main Site endpoint.
 * - Reads MAIN_SITE_URL and ALAA_SYNC_API_KEY exclusively from process.env
 * - Sends secret exclusively in `x-sync-api-key`
 * - Enforces HTTPS, verifies DNS resolution resolves only to public IPs, and blocks redirects
 */
async function callMainSiteEndpoint(
  endpointPath: MainSiteEndpointPath,
  payload?: Record<string, unknown> | null,
  timeoutMs = 8000,
  method: 'GET' | 'POST' = 'POST'
): Promise<MainSiteCallResult> {
  const resolved = resolveMainSiteUrl();
  const syncKey = getSyncApiKey();

  if (!resolved.configured) {
    return {
      ok: false,
      status: 503,
      latencyMs: 0,
      data: null,
      errorCode: 'MISSING_MAIN_SITE_URL',
      error: 'MAIN_SITE_URL is not configured in server environment.',
    };
  }
  if (!resolved.valid || !resolved.origin || !resolved.hostname) {
    return {
      ok: false,
      status: 400,
      latencyMs: 0,
      data: null,
      errorCode: 'INVALID_MAIN_SITE_URL',
      error: 'MAIN_SITE_URL must be a valid external HTTPS origin.',
    };
  }
  if (!syncKey) {
    return {
      ok: false,
      status: 503,
      latencyMs: 0,
      data: null,
      errorCode: 'MISSING_SYNC_KEY',
      error: 'ALAA_SYNC_API_KEY is not configured in server environment.',
    };
  }

  // DNS resolution guard against private/internal address rebinding
  try {
    const records = await dns.lookup(resolved.hostname, { all: true });
    if (!records.length || records.some((r) => isPrivateOrInternalIp(r.address))) {
      return {
        ok: false,
        status: 403,
        latencyMs: 0,
        data: null,
        errorCode: 'BLOCKED_INTERNAL_ADDRESS',
        error: 'Target host resolved to a blocked internal network address.',
      };
    }
  } catch {
    return {
      ok: false,
      status: 502,
      latencyMs: 0,
      data: null,
      errorCode: 'DNS_LOOKUP_FAILED',
      error: 'Could not resolve MAIN_SITE_URL hostname.',
    };
  }

  const startedAt = Date.now();
  try {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'x-sync-api-key': syncKey,
    };
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
    }

    const upstream = await fetch(`${resolved.origin}${endpointPath}`, {
      method,
      redirect: 'manual',
      headers,
      ...(method === 'POST' ? { body: JSON.stringify(payload || {}) } : {}),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const latencyMs = Date.now() - startedAt;

    if (upstream.status >= 300 && upstream.status < 400) {
      return {
        ok: false,
        status: 502,
        latencyMs,
        data: null,
        errorCode: 'REDIRECT_BLOCKED',
        error: 'Upstream redirect was blocked for security.',
      };
    }

    const contentType = upstream.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
      ? await upstream.json().catch(() => null)
      : null;

    return {
      ok: upstream.ok,
      status: upstream.status,
      latencyMs,
      data,
      errorCode: upstream.ok ? undefined : 'UPSTREAM_ERROR',
      error: upstream.ok ? undefined : `Main site returned HTTP ${upstream.status}.`,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      latencyMs: Date.now() - startedAt,
      data: null,
      errorCode: 'UPSTREAM_UNREACHABLE',
      error: 'Could not reach Alaa Reklam main site endpoint.',
    };
  }
}

interface AuthedRequest extends Request {
  authUid?: string;
  authEmail?: string;
  isMaster?: boolean;
}

async function verifyBearerToken(req: Request): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  role?: string;
  isMasterAdmin?: boolean;
} | null> {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(match[1].trim());
    const isMasterRole = Boolean(
      decoded.isMasterAdmin === true ||
      decoded.role === 'master_admin' ||
      decoded.admin === true
    );
    return {
      uid: decoded.uid,
      email: (decoded.email || '').toLowerCase(),
      emailVerified: decoded.email_verified === true,
      role: typeof decoded.role === 'string' ? decoded.role : undefined,
      isMasterAdmin: isMasterRole,
    };
  } catch {
    return null;
  }
}

async function requireMasterAdmin(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const verified = await verifyBearerToken(req);
  if (!verified) {
    res.status(401).json({ ok: false, error: 'Missing or invalid Firebase ID token.' });
    return;
  }
  // Trusted cryptographic server-side check:
  // Must be verified email AND match designated master admin email OR hold trusted admin custom claim
  const isDesignatedMaster = verified.emailVerified && verified.email === MASTER_ADMIN_EMAIL;
  const hasTrustedAdminClaim = verified.isMasterAdmin === true;

  if (!isDesignatedMaster && !hasTrustedAdminClaim) {
    res.status(403).json({ ok: false, error: 'Master Admin access required.' });
    return;
  }
  req.authUid = verified.uid;
  req.authEmail = verified.email;
  req.isMaster = true;
  next();
}

async function requireVerifiedUser(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const verified = await verifyBearerToken(req);
  if (!verified) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return;
  }
  if (!verified.emailVerified) {
    res.status(403).json({ ok: false, error: 'Verified email required.' });
    return;
  }
  req.authUid = verified.uid;
  req.authEmail = verified.email;
  req.isMaster = verified.email === MASTER_ADMIN_EMAIL;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(
    compression({
      threshold: 1024,
      filter: (req: Request, res: Response) => {
        if (req.headers['x-no-compression']) return false;
        return compression.filter(req, res);
      },
    })
  );
  const isProd = process.env.NODE_ENV === 'production';
  const cspScriptSrc = isProd
    ? "'self' https://apis.google.com https://www.gstatic.com"
    : "'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com";

  const getAllowedCorsOrigin = (req: Request): string | null => {
    const rawOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    if (!rawOrigin) return null;
    try {
      const parsed = new URL(rawOrigin);
      const host = parsed.hostname.toLowerCase();
      if (!isProd && parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1')) {
        return parsed.origin;
      }
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return null;
      if (
        host === 'linko.alaareklam.com' ||
        host === 'www.linko.alaareklam.com' ||
        host === 'alaareklam.com' ||
        host === 'www.alaareklam.com'
      ) {
        return parsed.origin;
      }
      const appOrigin = parseSafeHttpsOrigin(process.env.APP_URL);
      if (appOrigin && appOrigin === parsed.origin) return parsed.origin;
      const mainOrigin = resolveMainSiteUrl().origin;
      if (mainOrigin && mainOrigin === parsed.origin) return parsed.origin;
    } catch {
      return null;
    }
    return null;
  };

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (isProd) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        "frame-ancestors 'self' https://alaareklam.com https://www.alaareklam.com",
        `script-src ${cspScriptSrc}`,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com https://api.cloudinary.com https://res.cloudinary.com https://linko.alaareklam.com https://alaareklam.com https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com",
        "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com",
        "form-action 'self'",
      ].join('; ')
    );

    const corsOrigin = getAllowedCorsOrigin(req);
    if (corsOrigin && req.path.startsWith('/api/')) {
      res.setHeader('Access-Control-Allow-Origin', corsOrigin);
      res.setHeader('Vary', 'Origin');
    }
    next();
  });

  // Live in-memory server & API metrics tracking (Real metrics, no fake data)
  const liveMetrics = {
    totalRequests: 0,
    totalErrors: 0,
    bytesReceived: 0,
    bytesSent: 0,
    activeRequests: 0,
    securityAlertsCount: 0,
    recentSessions: new Map<string, number>(),
  };

  app.use((req: Request, res: Response, next: NextFunction) => {
    liveMetrics.totalRequests += 1;
    liveMetrics.activeRequests += 1;

    // Track unique user session key (distinguishing actual user/visitor sessions from raw HTTP requests)
    const authHeader = req.headers.authorization;
    let sessionKey = '';
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const parts = authHeader.slice(7).trim().split('.');
      sessionKey = `auth:${parts[2] ? parts[2].slice(-16) : parts[0].slice(0, 16)}`;
    } else {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 24) : 'unknown';
      sessionKey = `guest:${clientIp}:${userAgent}`;
    }
    const now = Date.now();
    liveMetrics.recentSessions.set(sessionKey, now);

    // Prune stale sessions older than 15 minutes (sliding inactivity window)
    const cutoff = now - 15 * 60 * 1000;
    if (liveMetrics.recentSessions.size > 100) {
      for (const [key, timestamp] of liveMetrics.recentSessions.entries()) {
        if (timestamp < cutoff) liveMetrics.recentSessions.delete(key);
      }
    }

    const reqContentLength = Number(req.headers['content-length']) || 0;
    liveMetrics.bytesReceived += reqContentLength;

    let finalized = false;
    const finalizeMetrics = () => {
      if (finalized) return;
      finalized = true;
      liveMetrics.activeRequests = Math.max(0, liveMetrics.activeRequests - 1);
      if (res.statusCode >= 400) {
        liveMetrics.totalErrors += 1;
      }
      const resContentLength = Number(res.getHeader('content-length')) || 0;
      liveMetrics.bytesSent += resContentLength;
    };
    res.on('finish', finalizeMetrics);
    res.on('close', finalizeMetrics);

    next();
  });

  app.use(express.json({ limit: '512kb' }));

  const createRateLimiter = (maxPerMinute: number, maxBuckets = 5000) => {
    const buckets = new Map<string, { count: number; resetAt: number }>();
    return (key: string): boolean => {
      const now = Date.now();
      if (buckets.size > maxBuckets) {
        for (const [k, v] of buckets) {
          if (v.resetAt <= now) buckets.delete(k);
        }
        if (buckets.size >= maxBuckets) {
          const oldest = buckets.keys().next().value;
          if (oldest) buckets.delete(oldest);
        }
      }
      const existing = buckets.get(key);
      if (!existing || existing.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + 60_000 });
        return true;
      }
      if (existing.count >= maxPerMinute) {
        liveMetrics.securityAlertsCount += 1;
        return false;
      }
      existing.count += 1;
      return true;
    };
  };

  const checkSsoRateLimit = createRateLimiter(15);
  const checkPublicApiRateLimit = createRateLimiter(120);
  const checkAuthWriteRateLimit = createRateLimiter(45);

  const publicRateLimitMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    if (!checkPublicApiRateLimit(clientIp)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please slow down.' });
      return;
    }
    next();
  };

  const authWriteRateLimitMiddleware = (req: AuthedRequest, res: Response, next: NextFunction) => {
    const key = req.authUid || (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    if (!checkAuthWriteRateLimit(key)) {
      res.status(429).json({ ok: false, error: 'Too many write requests. Please wait a minute.' });
      return;
    }
    next();
  };

  // Container / Cloud Run lightweight health probe
  app.get('/healthz', (_req: Request, res: Response) => {
    res.set({ 'Cache-Control': 'no-store' });
    res.status(200).json({
      ok: true,
      subsiteId: SUBSITE_ID,
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  // Public non-sensitive health check (used by Main Site HTTPS health checks)
  app.get('/api/health', (_req: Request, res: Response) => {
    const mainSite = resolveMainSiteUrl();
    res.json({
      ok: true,
      appName: SUBSITE_NAME,
      brand: 'Alaa Reklam',
      subsiteId: SUBSITE_ID,
      mainSiteConfigured: mainSite.valid,
      syncKeyConfigured: Boolean(getSyncApiKey()),
    });
  });

  // Public Read-Only Niche Templates Catalog (used by Main Site interactive template gallery)
  app.options(['/api/public/templates', '/api/public/templates/:slug'], (req: Request, res: Response) => {
    const corsOrigin = getAllowedCorsOrigin(req);
    const headers: Record<string, string> = {
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
    if (corsOrigin) {
      headers['Access-Control-Allow-Origin'] = corsOrigin;
    }
    res.status(204).set(headers).end();
  });

  app.use('/api/public', publicRateLimitMiddleware);

  app.get('/api/public/templates', async (req: Request, res: Response) => {
    const corsOrigin = getAllowedCorsOrigin(req);
    res.set({
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
      Vary: 'Origin',
      'Cache-Control': 'public, max-age=60',
    });

    const subsiteOrigin = resolveSubsiteOrigin(req) || OFFICIAL_ORIGIN;
    const rawCategory = clampString(req.query.category, 64).toLowerCase();
    const rawTemplates = await loadPublishedTemplatesOnServer();
    const allFormatted = rawTemplates.map((tpl, idx) =>
      formatPublicTemplateSummary(tpl, idx, subsiteOrigin)
    );

    const categoryCounts = new Map<string, number>();
    for (const item of allFormatted) {
      categoryCounts.set(item.categoryKey, (categoryCounts.get(item.categoryKey) || 0) + 1);
    }

    const categories = [
      { key: 'all', labelAr: 'الكل', labelEn: 'All', count: allFormatted.length },
      ...MAIN_SITE_SPECIALTIES.map((spec) => ({
        key: spec.key,
        labelAr: spec.labelAr,
        labelEn: spec.labelEn,
        count: categoryCounts.get(spec.key) || 0,
      })),
    ];

    const filtered =
      !rawCategory || rawCategory === 'all' || rawCategory === 'الكل'
        ? allFormatted
        : allFormatted.filter(
            (item) =>
              item.categoryKey.toLowerCase() === rawCategory ||
              item.category.toLowerCase() === rawCategory ||
              item.categoryEn.toLowerCase() === rawCategory ||
              item.platformCategory.toLowerCase() === rawCategory
          );

    res.json({
      ok: true,
      brand: 'Alaa Reklam',
      subsiteId: SUBSITE_ID,
      total: filtered.length,
      totalAll: allFormatted.length,
      categories,
      templates: filtered,
    });
  });

  app.get('/api/public/templates/:slug', async (req: Request, res: Response) => {
    const corsOrigin = getAllowedCorsOrigin(req);
    res.set({
      ...(corsOrigin ? { 'Access-Control-Allow-Origin': corsOrigin } : {}),
      Vary: 'Origin',
      'Cache-Control': 'public, max-age=60',
    });

    const slug = sanitizeTemplateSlug(String(req.params.slug || ''));
    if (!slug) {
      res.status(400).json({ ok: false, error: 'Invalid template slug.' });
      return;
    }

    const subsiteOrigin = resolveSubsiteOrigin(req) || OFFICIAL_ORIGIN;
    const rawTemplates = await loadPublishedTemplatesOnServer();
    const idx = rawTemplates.findIndex((tpl) => sanitizeTemplateSlug(tpl.id) === slug);
    if (idx === -1) {
      res.status(404).json({ ok: false, error: 'Template not found.' });
      return;
    }

    res.json({
      ok: true,
      brand: 'Alaa Reklam',
      subsiteId: SUBSITE_ID,
      template: formatPublicTemplateSummary(rawTemplates[idx], idx, subsiteOrigin),
    });
  });

  // Lightweight privacy-safe visitor country detection from edge/proxy headers (no IP logging)
  app.get('/api/geo', publicRateLimitMiddleware, (req: Request, res: Response) => {
    res.set({
      'Cache-Control': 'no-store',
    });
    const candidates = [
      req.headers['cf-ipcountry'],
      req.headers['x-appengine-country'],
      req.headers['x-vercel-ip-country'],
      req.headers['x-country-code'],
    ];
    let country: string | null = null;
    for (const raw of candidates) {
      const value = (Array.isArray(raw) ? raw[0] : raw || '').trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(value) && value !== 'XX' && value !== 'ZZ' && value !== 'T1') {
        country = value;
        break;
      }
    }
    res.json({ ok: true, country });
  });

  type PublicProfileApiResult =
    | {
        state: 'ok';
        slug: string;
        profile: Record<string, unknown>;
        links: Array<Record<string, unknown>>;
      }
    | { state: 'not_found'; slug: string }
    | { state: 'paused'; slug: string }
    | { state: 'error'; slug: string; debugCode?: string };

  const decodeRestValue = (val: Record<string, unknown> | undefined): unknown => {
    if (!val || typeof val !== 'object') return undefined;
    if ('stringValue' in val) return typeof val.stringValue === 'string' ? val.stringValue : '';
    if ('booleanValue' in val) return Boolean(val.booleanValue);
    if ('integerValue' in val) return Number(val.integerValue ?? 0);
    if ('doubleValue' in val) return Number(val.doubleValue ?? 0);
    if ('timestampValue' in val) return typeof val.timestampValue === 'string' ? val.timestampValue : null;
    if ('nullValue' in val) return null;
    if ('arrayValue' in val) {
      const arr = (val.arrayValue as { values?: Array<Record<string, unknown>> } | undefined)?.values || [];
      return arr.map((item) => decodeRestValue(item));
    }
    if ('mapValue' in val) {
      const fields = (val.mapValue as { fields?: Record<string, Record<string, unknown>> } | undefined)?.fields || {};
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(fields)) out[k] = decodeRestValue(fields[k]);
      return out;
    }
    return undefined;
  };

  const decodeRestFields = (fields?: Record<string, Record<string, unknown>>): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    if (!fields) return out;
    for (const k of Object.keys(fields)) out[k] = decodeRestValue(fields[k]);
    return out;
  };

  const sanitizePublicSlugParam = (raw: unknown): string => {
    const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    const stripped = s.startsWith('@') ? s.slice(1) : s;
    return /^[a-z0-9_-]{3,48}$/.test(stripped) ? stripped : '';
  };

  const PUBLIC_PROFILE_CACHE_TTL_MS = 60_000;
  const publicProfileCache = new Map<string, { at: number; value: PublicProfileApiResult }>();

  const fetchPublicProfileSnapshot = async (rawSlug: unknown): Promise<PublicProfileApiResult> => {
    const cleanSlug = sanitizePublicSlugParam(rawSlug);
    if (!cleanSlug) {
      return { state: 'not_found', slug: '' };
    }

    const cached = publicProfileCache.get(cleanSlug);
    if (cached && Date.now() - cached.at < PUBLIC_PROFILE_CACHE_TTL_MS) {
      return cached.value;
    }

    const restBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_PROJECT_ID)}/databases/${encodeURIComponent(FIRESTORE_DATABASE_ID)}/documents`;
    const profileUrl = `${restBase}/public_profiles/${encodeURIComponent(cleanSlug)}`;
    const runQueryUrl = `${profileUrl}:runQuery`;

    try {
      const profileRes = await fetch(profileUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      });

      if (profileRes.status === 404) {
        return { state: 'not_found', slug: cleanSlug };
      }
      if (profileRes.status === 403) {
        return { state: 'paused', slug: cleanSlug };
      }
      if (!profileRes.ok) {
        return { state: 'error', slug: cleanSlug, debugCode: `fs_${profileRes.status}` };
      }

      const profileJson = (await profileRes.json()) as { fields?: Record<string, Record<string, unknown>> };
      const rawProfile = decodeRestFields(profileJson.fields);
      if (!rawProfile.slug) {
        return { state: 'not_found', slug: cleanSlug };
      }

      const needsMediaHydration =
        rawProfile.avatarUrl === 'media://avatar' || rawProfile.coverUrl === 'media://cover';

      // Only read links (+ media doc when sentinels require hydration); skip services & stats to save Firestore quota.
      const [linksRes, mediaRes] = await Promise.all([
        fetch(runQueryUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'links' }], limit: 50 } }),
          signal: AbortSignal.timeout(5000),
        }).catch(() => null),
        needsMediaHydration
          ? fetch(`${profileUrl}/media/assets`, {
              method: 'GET',
              signal: AbortSignal.timeout(4000),
            }).catch(() => null)
          : Promise.resolve(null),
      ]);

      // Strip internal identifiers before sending public profile payload to visitors.
      const profile: Record<string, unknown> = { ...rawProfile };
      delete profile.ownerUid;
      delete profile.tenantId;

      if (needsMediaHydration && mediaRes && mediaRes.ok) {
        const mediaJson = (await mediaRes.json()) as { fields?: Record<string, Record<string, unknown>> };
        const mediaData = decodeRestFields(mediaJson.fields);
        if (profile.avatarUrl === 'media://avatar') {
          profile.avatarUrl = typeof mediaData.avatarData === 'string' ? mediaData.avatarData : '';
        }
        if (profile.coverUrl === 'media://cover') {
          profile.coverUrl = typeof mediaData.coverData === 'string' ? mediaData.coverData : '';
        }
      }

      let links: Array<Record<string, unknown>> = [];
      if (linksRes && linksRes.ok) {
        const rows = (await linksRes.json()) as Array<{
          document?: { name?: string; fields?: Record<string, Record<string, unknown>> };
        }>;
        links = rows
          .filter((row) => Boolean(row.document?.fields))
          .map((row): Record<string, unknown> => {
            const fields = decodeRestFields(row.document?.fields);
            // Never expose internal per-link click counts to public visitors.
            delete fields.clicks;
            return {
              id: (row.document?.name || '').split('/').pop() || '',
              ...fields,
            };
          })
          .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
      }

      const result: PublicProfileApiResult = { state: 'ok', slug: cleanSlug, profile, links };
      if (publicProfileCache.size > 500) {
        const now = Date.now();
        for (const [k, v] of publicProfileCache) {
          if (now - v.at >= PUBLIC_PROFILE_CACHE_TTL_MS) publicProfileCache.delete(k);
        }
      }
      publicProfileCache.set(cleanSlug, { at: Date.now(), value: result });
      return result;
    } catch {
      return { state: 'error', slug: cleanSlug, debugCode: 'fs_err' };
    }
  };

  const RESERVED_PRELOAD_SEGMENTS = new Set([
    'dashboard',
    'master-admin',
    'public-view',
    'site',
    'assets',
    'downloads',
    'api',
    'c',
    'healthz',
    'favicon.ico',
    'manifest.json',
    'robots.txt',
    'sitemap.xml',
  ]);

  const escapeHtmlAttr = (raw: unknown): string => {
    const s = typeof raw === 'string' ? raw : '';
    return s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const DOMAIN_ALLOWLIST_TTL_MS = 5 * 60_000;
  const verifiedCustomDomainCache = new Map<string, { at: number; active: boolean }>();

  const isVerifiedCustomDomainHost = async (hostname: string): Promise<boolean> => {
    const cleanHost = hostname.trim().toLowerCase().replace(/\.$/, '');
    if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(cleanHost) || cleanHost.length > 120) {
      return false;
    }
    const now = Date.now();
    const cached = verifiedCustomDomainCache.get(cleanHost);
    if (cached && now - cached.at < DOMAIN_ALLOWLIST_TTL_MS) {
      return cached.active;
    }
    try {
      const snap = await adminDb.collection('custom_domains').doc(cleanHost).get();
      const active = Boolean(snap.exists && snap.data()?.isActive === true);
      if (verifiedCustomDomainCache.size > 500) {
        for (const [k, v] of verifiedCustomDomainCache) {
          if (now - v.at >= DOMAIN_ALLOWLIST_TTL_MS) verifiedCustomDomainCache.delete(k);
        }
        if (verifiedCustomDomainCache.size >= 500) {
          const oldest = verifiedCustomDomainCache.keys().next().value;
          if (oldest) verifiedCustomDomainCache.delete(oldest);
        }
      }
      verifiedCustomDomainCache.set(cleanHost, { at: now, active });
      return active;
    } catch {
      return false;
    }
  };

  const getPublicRequestOrigin = async (req: Request): Promise<string> => {
    const rawHostHeader = clampString(req.headers['x-forwarded-host'] || req.headers.host, 200)
      .split(',')[0]
      .trim();
    const forwardedProtoRaw = clampString(req.headers['x-forwarded-proto'], 30)
      .split(',')[0]
      .trim()
      .toLowerCase();

    if (rawHostHeader && !/[\/\\@\s]/.test(rawHostHeader)) {
      const isLocal = !isProd && /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(rawHostHeader);
      if (isLocal) {
        const proto = forwardedProtoRaw === 'https' ? 'https' : 'http';
        try {
          return new URL(`${proto}://${rawHostHeader}`).origin;
        } catch {
          // fall through
        }
      }
      const cleanHostname = rawHostHeader.replace(/:\d+$/, '').toLowerCase();
      if (
        isStaticTrustedSubsiteHost(cleanHostname) ||
        (await isVerifiedCustomDomainHost(cleanHostname))
      ) {
        const parsed = parseSafeHttpsOrigin(`https://${cleanHostname}`);
        if (parsed) return parsed;
      }
    }

    const fromEnv = parseSafeHttpsOrigin(process.env.APP_URL);
    if (fromEnv) return fromEnv;
    return OFFICIAL_ORIGIN;
  };

  const NFC_CARD_CACHE_TTL_MS = 120_000;
  const nfcCardSlugCache = new Map<string, { at: number; slug: string }>();

  const sanitizeNfcCardIdParam = (raw: unknown): string => {
    const s = typeof raw === 'string' ? raw.trim() : '';
    return /^[a-zA-Z0-9_-]{3,64}$/.test(s) ? s : '';
  };

  const resolveNfcCardSlug = async (rawCardId: unknown): Promise<string> => {
    const cardId = sanitizeNfcCardIdParam(rawCardId);
    if (!cardId) return '';
    const cached = nfcCardSlugCache.get(cardId);
    if (cached && Date.now() - cached.at < NFC_CARD_CACHE_TTL_MS) {
      return cached.slug;
    }
    try {
      const snap = await adminDb.collection('cards').doc(cardId).get();
      if (!snap.exists) return '';
      const data = snap.data() || {};
      const slug = data.isActivated === true ? sanitizePublicSlugParam(data.linkedSlug) : '';
      if (nfcCardSlugCache.size > 500) {
        const now = Date.now();
        for (const [k, v] of nfcCardSlugCache) {
          if (now - v.at >= NFC_CARD_CACHE_TTL_MS) nfcCardSlugCache.delete(k);
        }
      }
      if (slug) nfcCardSlugCache.set(cardId, { at: Date.now(), slug });
      return slug;
    } catch {
      return '';
    }
  };

  const extractPreloadSlugFromRequest = async (req: Request): Promise<string> => {
    if (req.path === '/public-view' || req.path === '/public-view/') {
      if (req.query.card) {
        return resolveNfcCardSlug(req.query.card);
      }
      return sanitizePublicSlugParam(req.query.slug);
    }
    const segments = (req.path || '/').split('/').filter(Boolean);
    if (segments.length === 2 && segments[0].toLowerCase() === 'c') {
      return resolveNfcCardSlug(segments[1]);
    }
    if (segments.length === 1) {
      const seg = segments[0].trim();
      if (
        seg.startsWith('@vite') ||
        seg.startsWith('@fs') ||
        seg.startsWith('@id') ||
        seg.startsWith('@react-refresh') ||
        seg.includes('.')
      ) {
        return '';
      }
      const lower = seg.toLowerCase();
      const bare = lower.startsWith('@') ? lower.slice(1) : lower;
      if (!bare || RESERVED_PRELOAD_SEGMENTS.has(bare)) return '';
      return sanitizePublicSlugParam(bare);
    }
    return '';
  };

  const serializeSafeJsonForScript = (payload: unknown): string =>
    JSON.stringify(payload)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');

  const safePreloadImageUrl = (raw: unknown): string => {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^\/assets\/[a-zA-Z0-9/_-]+\.(?:png|jpe?g|webp|avif|gif)$/i.test(trimmed) && !trimmed.includes('..')) {
      return trimmed;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:') {
        return parsed.href.replace(/"/g, '&quot;');
      }
    } catch {
      return '';
    }
    return '';
  };

  const parseSafeDataImageUri = (raw: unknown): { mime: string; buffer: Buffer } | null => {
    if (typeof raw !== 'string') return null;
    const m = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i.exec(raw.trim());
    if (!m) return null;
    const mime = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
    const b64 = m[2].replace(/\s+/g, '');
    if (b64.length > 7_000_000) return null; // ~5MB binary cap
    try {
      const buffer = Buffer.from(b64, 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) return null;
      return { mime, buffer };
    } catch {
      return null;
    }
  };

  const buildOgImageMeta = (
    raw: unknown,
    kind: 'cover' | 'avatar',
    slug: string,
    origin: string
  ): { url: string; type?: string; width?: number; height?: number; card: 'summary_large_image' | 'summary' } | null => {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;

    const dataParsed = parseSafeDataImageUri(trimmed);
    if (dataParsed) {
      return {
        url: `${origin}/api/public/media/${encodeURIComponent(slug)}/${kind}`,
        type: dataParsed.mime,
        card: kind === 'cover' ? 'summary_large_image' : 'summary',
      };
    }

    if (/^\/assets\/[a-zA-Z0-9/_-]+\.(?:png|jpe?g|webp|gif)$/i.test(trimmed) && !trimmed.includes('..')) {
      let chosenPath = trimmed;
      if (/\.webp$/i.test(trimmed)) {
        const jpgCandidate = trimmed.replace(/\.webp$/i, '.jpg');
        const diskPath = path.resolve(process.cwd(), 'public', jpgCandidate.replace(/^\//, ''));
        if (fs.existsSync(diskPath)) {
          chosenPath = jpgCandidate;
        }
      }
      const ext = path.extname(chosenPath).toLowerCase();
      const mime = ext === '.png' ? 'image/png' : ext === '.gif' ? 'image/gif' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      return {
        url: `${origin}${chosenPath}`,
        type: mime,
        card: kind === 'cover' ? 'summary_large_image' : 'summary',
      };
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'https:') return null;
      // Rewrite Unsplash images to JPEG for maximum WhatsApp crawler compatibility while keeping browser preload as WebP
      if (parsed.hostname.toLowerCase().includes('images.unsplash.com')) {
        const w = kind === 'cover' ? 1200 : 600;
        const h = kind === 'cover' ? 630 : 600;
        parsed.searchParams.set('fm', 'jpg');
        parsed.searchParams.set('q', '85');
        parsed.searchParams.set('w', String(w));
        parsed.searchParams.set('h', String(h));
        parsed.searchParams.set('fit', 'crop');
        return {
          url: parsed.toString(),
          type: 'image/jpeg',
          width: w,
          height: h,
          card: kind === 'cover' ? 'summary_large_image' : 'summary',
        };
      }
      const ext = path.extname(parsed.pathname).toLowerCase();
      const mime =
        ext === '.png'
          ? 'image/png'
          : ext === '.webp'
            ? 'image/webp'
            : ext === '.gif'
              ? 'image/gif'
              : ext === '.jpg' || ext === '.jpeg'
                ? 'image/jpeg'
                : undefined;
      return {
        url: parsed.toString(),
        type: mime,
        card: kind === 'cover' ? 'summary_large_image' : 'summary',
      };
    } catch {
      return null;
    }
  };

  const escapeVCardValueServer = (val: unknown): string => {
    if (typeof val !== 'string' || !val) return '';
    return val
      .replace(/\r\n|\r|\n/g, '\\n')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .trim();
  };

  const normalizePhoneServer = (raw: unknown): string => {
    if (typeof raw !== 'string') return '';
    const cleaned = raw.trim().replace(/[^0-9+]/g, '');
    if (!cleaned) return '';
    if (cleaned.startsWith('00') && cleaned.length > 8) {
      return `+${cleaned.slice(2)}`;
    }
    return cleaned;
  };

  const sanitizeServerWebUrl = (raw: unknown): string => {
    if (typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.toString();
      }
      return '';
    } catch {
      return '';
    }
  };

  const resolveServerLinkLabel = (platformKey: unknown, title: unknown): string => {
    const key = typeof platformKey === 'string' ? platformKey.toLowerCase() : '';
    const labels: Record<string, string> = {
      instagram: 'Instagram',
      tiktok: 'TikTok',
      youtube: 'YouTube',
      facebook: 'Facebook',
      linkedin: 'LinkedIn',
      snapchat: 'Snapchat',
      twitter: 'X',
      telegram: 'Telegram',
      whatsapp: 'WhatsApp',
      maps: 'Google Maps',
      menu: 'Menu',
      store: 'Store',
      booking: 'Booking',
    };
    if (labels[key]) return labels[key];
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    return cleanTitle ? cleanTitle.slice(0, 40) : 'Link';
  };

  const buildServerVCardString = (
    slug: string,
    profile: Record<string, unknown>,
    links: Array<Record<string, unknown>>,
    origin: string
  ): string => {
    const rawDisplayName = (typeof profile.displayName === 'string' ? profile.displayName : slug)
      .replace(/\r\n|\r|\n/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const safeFullName = escapeVCardValueServer(rawDisplayName || slug);

    let firstName = rawDisplayName || slug;
    let lastName = '';
    if (/[|/]|\s-\s/.test(rawDisplayName)) {
      firstName = rawDisplayName.split(/[|/]|\s-\s/)[0]?.trim() || rawDisplayName;
      lastName = '';
    } else {
      const parts = rawDisplayName.split(' ').filter(Boolean);
      if (parts.length > 1) {
        firstName = parts[0];
        lastName = parts.slice(1).join(' ');
      }
    }

    const effectiveWhatsapp = normalizePhoneServer(profile.contactWhatsapp);
    const effectivePhone = normalizePhoneServer(profile.contactPhone);
    const waDigits = effectiveWhatsapp.replace(/\D/g, '');
    const phoneDigits = effectivePhone.replace(/\D/g, '');
    const hasDistinctWhatsapp = Boolean(effectiveWhatsapp && waDigits !== phoneDigits);
    const primaryPhone = effectivePhone || effectiveWhatsapp;

    const effectiveEmail = typeof profile.contactEmail === 'string' ? profile.contactEmail.trim() : '';
    const effectiveTitle = (
      (typeof profile.contactJobTitle === 'string' && profile.contactJobTitle.trim()) ||
      (typeof profile.tagline === 'string' && profile.tagline.trim()) ||
      ''
    );
    const effectiveOrg = (
      (typeof profile.contactCompany === 'string' && profile.contactCompany.trim()) ||
      rawDisplayName
    );
    const effectiveAddress = typeof profile.contactAddress === 'string' ? profile.contactAddress.trim() : '';
    const effectiveNote = (
      (typeof profile.bio === 'string' && profile.bio.trim()) ||
      (typeof profile.tagline === 'string' && profile.tagline.trim()) ||
      ''
    );
    const liveProfileUrl = `${origin}/@${encodeURIComponent(slug)}`;

    const lines: string[] = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N;CHARSET=UTF-8:${escapeVCardValueServer(lastName)};${escapeVCardValueServer(firstName)};;;`,
      `FN;CHARSET=UTF-8:${safeFullName}`,
      effectiveOrg ? `ORG;CHARSET=UTF-8:${escapeVCardValueServer(effectiveOrg)}` : '',
      effectiveTitle ? `TITLE;CHARSET=UTF-8:${escapeVCardValueServer(effectiveTitle)}` : '',
      primaryPhone ? `TEL;TYPE=CELL,VOICE:${primaryPhone}` : '',
      hasDistinctWhatsapp ? `TEL;TYPE=WHATSAPP,MSG:${effectiveWhatsapp}` : '',
      effectiveEmail ? `EMAIL;TYPE=PREF,INTERNET:${escapeVCardValueServer(effectiveEmail)}` : '',
      `URL;TYPE=PREF:${liveProfileUrl}`,
      effectiveAddress ? `ADR;TYPE=WORK;CHARSET=UTF-8:;;${escapeVCardValueServer(effectiveAddress)};;;;` : '',
      effectiveNote ? `NOTE;CHARSET=UTF-8:${escapeVCardValueServer(effectiveNote)}` : '',
    ];

    const seenUrls = new Set<string>([liveProfileUrl.toLowerCase()]);
    let itemIdx = 1;
    const pushLabeledUrl = (rawUrl: unknown, label: string) => {
      const clean = sanitizeServerWebUrl(rawUrl);
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seenUrls.has(key) || itemIdx > 7) return;
      seenUrls.add(key);
      lines.push(`item${itemIdx}.URL:${clean}`);
      lines.push(`item${itemIdx}.X-ABLabel;CHARSET=UTF-8:${escapeVCardValueServer(label)}`);
      itemIdx += 1;
    };

    if (profile.contactWebsite) {
      pushLabeledUrl(profile.contactWebsite, 'Website');
    }
    for (const link of links) {
      if (!link || link.isActive === false) continue;
      if (link.platformKey === 'whatsapp' && primaryPhone) continue;
      pushLabeledUrl(link.url, resolveServerLinkLabel(link.platformKey, link.title));
      if (itemIdx > 7) break;
    }

    lines.push('REV:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z');
    lines.push('END:VCARD');
    return lines.filter(Boolean).join('\r\n');
  };

  const injectPreloadedProfileHtml = async (
    html: string,
    req: Request
  ): Promise<{ html: string; preloaded: boolean; state?: PublicProfileApiResult['state'] }> => {
    const slug = await extractPreloadSlugFromRequest(req);
    if (!slug) return { html, preloaded: false };
    const snapshot = await fetchPublicProfileSnapshot(slug);
    if (snapshot.state === 'error') {
      return { html, preloaded: false, state: 'error' };
    }
    let output = html;
    if (snapshot.state === 'ok' && output.includes('</head>')) {
      const origin = await getPublicRequestOrigin(req);
      const displayName = (typeof snapshot.profile.displayName === 'string' && snapshot.profile.displayName.trim()) || snapshot.slug;
      const tagline = typeof snapshot.profile.tagline === 'string' ? snapshot.profile.tagline.trim() : '';
      const bio = typeof snapshot.profile.bio === 'string' ? snapshot.profile.bio.trim() : '';
      const description = (tagline || bio || `${displayName} — Smart Bio & NFC Contact Card`).slice(0, 220);
      const canonicalUrl = `${origin}/@${encodeURIComponent(snapshot.slug)}`;

      const ogImage =
        buildOgImageMeta(snapshot.profile.coverUrl, 'cover', snapshot.slug, origin) ||
        buildOgImageMeta(snapshot.profile.avatarUrl, 'avatar', snapshot.slug, origin);

      const safeTitle = escapeHtmlAttr(displayName);
      const safeDesc = escapeHtmlAttr(description);
      const safeUrl = escapeHtmlAttr(canonicalUrl);

      // Replace static title & description so WhatsApp/Telegram/iMessage show the client's name and bio
      output = output
        .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle} | Linko pro</title>`)
        .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`)
        .replace(/<meta\s+property="og:[^"]*"\s+content="[^"]*"\s*\/?>\s*/gi, '')
        .replace(/<meta\s+name="twitter:[^"]*"\s+content="[^"]*"\s*\/?>\s*/gi, '');

      const headAdditions: string[] = [
        `<link rel="canonical" href="${safeUrl}" />`,
        `<meta property="og:title" content="${safeTitle}" />`,
        `<meta property="og:description" content="${safeDesc}" />`,
        `<meta property="og:type" content="profile" />`,
        `<meta property="og:url" content="${safeUrl}" />`,
        `<meta property="og:site_name" content="Linko pro" />`,
        `<meta name="twitter:title" content="${safeTitle}" />`,
        `<meta name="twitter:description" content="${safeDesc}" />`,
      ];

      if (ogImage) {
        const safeImgUrl = escapeHtmlAttr(ogImage.url);
        headAdditions.push(`<meta property="og:image" content="${safeImgUrl}" />`);
        if (ogImage.url.startsWith('https://')) {
          headAdditions.push(`<meta property="og:image:secure_url" content="${safeImgUrl}" />`);
        }
        if (ogImage.type) {
          headAdditions.push(`<meta property="og:image:type" content="${escapeHtmlAttr(ogImage.type)}" />`);
        }
        if (ogImage.width && ogImage.height) {
          headAdditions.push(`<meta property="og:image:width" content="${ogImage.width}" />`);
          headAdditions.push(`<meta property="og:image:height" content="${ogImage.height}" />`);
        }
        headAdditions.push(`<meta property="og:image:alt" content="${safeTitle}" />`);
        headAdditions.push(`<meta name="twitter:card" content="${ogImage.card}" />`);
        headAdditions.push(`<meta name="twitter:image" content="${safeImgUrl}" />`);
      } else {
        headAdditions.push(`<meta name="twitter:card" content="summary" />`);
      }

      const preloadUrls = Array.from(
        new Set([safePreloadImageUrl(snapshot.profile.coverUrl), safePreloadImageUrl(snapshot.profile.avatarUrl)].filter(Boolean))
      );
      for (const href of preloadUrls) {
        headAdditions.push(`<link rel="preload" as="image" href="${href}" fetchpriority="high" />`);
      }

      output = output.replace('</head>', `    ${headAdditions.join('\n    ')}\n  </head>`);
    }
    const scriptTag = `<script id="__linkinpro_public_data__" type="application/json">${serializeSafeJsonForScript(snapshot)}</script>`;
    output = output.includes('</body>') ? output.replace('</body>', `${scriptTag}\n  </body>`) : `${output}${scriptTag}`;
    return { html: output, preloaded: true, state: snapshot.state };
  };

  const isPublicBioRoutePath = (reqPath: string): boolean => {
    if (reqPath === '/public-view' || reqPath.startsWith('/public-view/')) return true;
    const segments = (reqPath || '/').split('/').filter(Boolean);
    if (segments.length === 1 && segments[0].startsWith('@') && segments[0].length > 3 && !segments[0].startsWith('@vite') && !segments[0].startsWith('@fs') && !segments[0].startsWith('@id') && !segments[0].startsWith('@react-refresh')) {
      return true;
    }
    if (segments.length === 2 && segments[0].toLowerCase() === 'c' && segments[1].length >= 3) {
      return true;
    }
    return false;
  };

  // Same-origin read-only public bio profile loader (unauthenticated Firestore REST so security rules are strictly enforced)
  app.get('/api/public/profile/:slug', async (req: Request, res: Response) => {
    const snapshot = await fetchPublicProfileSnapshot(req.params.slug);
    if (snapshot.state === 'not_found') {
      res.set({ 'Cache-Control': 'no-store' });
      res.status(404).json(snapshot);
      return;
    }
    if (snapshot.state === 'paused') {
      res.set({ 'Cache-Control': 'no-store' });
      res.status(403).json(snapshot);
      return;
    }
    if (snapshot.state === 'error') {
      res.set({ 'Cache-Control': 'no-store' });
      res.status(502).json(snapshot);
      return;
    }
    res.set({ 'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=300' });
    res.status(200).json(snapshot);
  });

  // Public binary image proxy for WhatsApp/OpenGraph when client uploaded base64 avatar/cover
  app.get('/api/public/media/:slug/:kind', async (req: Request, res: Response) => {
    const kind = req.params.kind === 'cover' ? 'cover' : req.params.kind === 'avatar' ? 'avatar' : '';
    if (!kind) {
      res.status(404).end();
      return;
    }
    const snapshot = await fetchPublicProfileSnapshot(req.params.slug);
    if (snapshot.state !== 'ok') {
      res.set({ 'Cache-Control': 'no-store' });
      res.status(snapshot.state === 'paused' ? 403 : 404).end();
      return;
    }
    const raw = kind === 'cover' ? snapshot.profile.coverUrl : snapshot.profile.avatarUrl;
    const dataParsed = parseSafeDataImageUri(raw);
    if (dataParsed) {
      res.set({
        'Content-Type': dataParsed.mime,
        'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=3600',
        'X-Content-Type-Options': 'nosniff',
      });
      res.status(200).send(dataParsed.buffer);
      return;
    }
    if (typeof raw === 'string' && /^\/assets\/[a-zA-Z0-9/_-]+\.(?:png|jpe?g|webp|gif)$/i.test(raw.trim()) && !raw.includes('..')) {
      res.redirect(302, raw.trim());
      return;
    }
    if (typeof raw === 'string') {
      try {
        const parsed = new URL(raw.trim());
        const host = parsed.hostname.toLowerCase();
        const ownHost = new URL(await getPublicRequestOrigin(req)).hostname.toLowerCase();
        const allowedHosts = new Set([
          ownHost,
          'linko.alaareklam.com',
          'res.cloudinary.com',
          'images.unsplash.com',
          'firebasestorage.googleapis.com',
          'storage.googleapis.com',
          'lh3.googleusercontent.com',
        ]);
        if (parsed.protocol === 'https:' && !parsed.username && !parsed.password && allowedHosts.has(host)) {
          res.redirect(302, parsed.toString());
          return;
        }
      } catch {
        // Invalid URL
      }
    }
    res.status(404).end();
  });

  // PII-free Public NFC Card lookup (replaces direct client Firestore get on /cards/{cardId})
  app.get('/api/public/cards/:cardId', async (req: Request, res: Response) => {
    const cardId = sanitizeNfcCardIdParam(req.params.cardId);
    if (!cardId) {
      res.status(400).json({ ok: false, error: 'Invalid cardId.' });
      return;
    }
    try {
      const snap = await adminDb.collection('cards').doc(cardId).get();
      if (!snap.exists) {
        res.set({ 'Cache-Control': 'no-store' });
        res.status(404).json({ ok: false, error: 'Card not found.' });
        return;
      }
      const data = snap.data() || {};
      const isActivated = data.isActivated === true;
      const linkedSlug = isActivated ? sanitizePublicSlugParam(data.linkedSlug) : '';
      res.set({
        'Cache-Control': isActivated
          ? 'public, max-age=60, s-maxage=120, stale-while-revalidate=300'
          : 'no-store',
      });
      res.status(200).json({
        ok: true,
        cardId: snap.id,
        isActivated,
        linkedSlug,
      });
    } catch {
      res.status(503).json({ ok: false, error: 'Unable to resolve NFC card.' });
    }
  });

  // Verified Owner Tap-to-Activate NFC Card Binding (checks active tenant + ownership + optional activation code)
  app.post(
    '/api/cards/activate',
    requireVerifiedUser,
    authWriteRateLimitMiddleware,
    async (req: AuthedRequest, res: Response) => {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const cardId = sanitizeNfcCardIdParam(body.cardId);
      const slug = sanitizePublicSlugParam(body.slug);
      const submittedActivationCode = clampString(body.activationCode, 64);

      if (!cardId || !slug) {
        res.status(400).json({ ok: false, error: 'Invalid cardId or slug.' });
        return;
      }

      try {
        const result = await adminDb.runTransaction(async (tx) => {
          const cardRef = adminDb.collection('cards').doc(cardId);
          const profileRef = adminDb.collection('public_profiles').doc(slug);
          const [cardSnap, profileSnap] = await Promise.all([tx.get(cardRef), tx.get(profileRef)]);

          if (!cardSnap.exists) {
            return { status: 404, error: 'NFC card not found.' };
          }
          const cardData = cardSnap.data() || {};
          if (cardData.isActivated === true) {
            return { status: 409, error: 'This NFC card is already activated.' };
          }

          if (typeof cardData.activationCode === 'string' && cardData.activationCode.trim()) {
            const expectedBuf = Buffer.from(cardData.activationCode.trim(), 'utf8');
            const providedBuf = Buffer.from(submittedActivationCode, 'utf8');
            if (
              expectedBuf.length !== providedBuf.length ||
              !crypto.timingSafeEqual(expectedBuf, providedBuf)
            ) {
              return { status: 403, error: 'Invalid NFC card activation code.' };
            }
          }

          if (!profileSnap.exists) {
            return { status: 404, error: 'Target bio profile not found.' };
          }
          const profileData = profileSnap.data() || {};
          const ownerUid = String(profileData.ownerUid || '');
          const tenantId = String(profileData.tenantId || '');

          if (!req.isMaster && ownerUid !== req.authUid) {
            return { status: 403, error: 'You do not own this bio profile.' };
          }

          if (!tenantId || !/^[a-zA-Z0-9_-]{1,128}$/.test(tenantId)) {
            return { status: 400, error: 'Profile is missing a valid tenant link.' };
          }

          const tenantRef = adminDb.collection('tenants').doc(tenantId);
          const tenantSnap = await tx.get(tenantRef);
          if (!tenantSnap.exists) {
            return { status: 404, error: 'Tenant record not found.' };
          }
          const tenantData = tenantSnap.data() || {};
          if (!req.isMaster && String(tenantData.ownerUid || '') !== req.authUid) {
            return { status: 403, error: 'You do not own this tenant.' };
          }

          const expiryTs = tenantData.expiresAt as Timestamp | undefined;
          const expiryMs = expiryTs && typeof expiryTs.toMillis === 'function' ? expiryTs.toMillis() : 0;
          const tenantActive =
            (tenantData.status === 'active' || tenantData.status === 'trial') && expiryMs > Date.now();
          if (!tenantActive) {
            return { status: 403, error: 'Active or trial subscription required to activate NFC card.' };
          }

          tx.update(cardRef, {
            isActivated: true,
            linkedSlug: slug,
            ownerUid,
            tenantId,
            activatedAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });

          return { status: 200, linkedSlug: slug, tenantId };
        });

        if (result.status !== 200) {
          res.status(result.status).json({ ok: false, error: result.error });
          return;
        }

        nfcCardSlugCache.set(cardId, { at: Date.now(), slug });
        res.status(200).json({ ok: true, cardId, linkedSlug: slug });
      } catch {
        res.status(500).json({ ok: false, error: 'Failed to activate NFC card.' });
      }
    }
  );

  // Direct server-side vCard (.vcf) download for reliable iOS Safari / WhatsApp in-app / NFC contact saving
  app.get('/api/public/vcard/:slug', async (req: Request, res: Response) => {
    const snapshot = await fetchPublicProfileSnapshot(req.params.slug);
    if (snapshot.state === 'not_found') {
      res.set({ 'Cache-Control': 'no-store' });
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    if (snapshot.state === 'paused') {
      res.set({ 'Cache-Control': 'no-store' });
      res.status(403).json({ error: 'Profile paused' });
      return;
    }
    if (snapshot.state === 'error') {
      res.set({ 'Cache-Control': 'no-store' });
      res.status(502).json({ error: 'Upstream error' });
      return;
    }
    const origin = await getPublicRequestOrigin(req);
    const vcard = buildServerVCardString(snapshot.slug, snapshot.profile, snapshot.links, origin);
    const safeFilename = `${snapshot.slug}_contact.vcf`;
    res.set({
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safeFilename}"`,
      'Cache-Control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=300',
      'X-Content-Type-Options': 'nosniff',
    });
    res.status(200).send(Buffer.from(vcard, 'utf8'));
  });

  // ============================================================================
  // WEBAUTHN / PASSKEY FINGERPRINT SIGN-IN ROUTES
  // ============================================================================
  const PASSKEY_CHALLENGE_TTL_MS = 5 * 60_000;
  const passkeyRateBuckets = new Map<string, { count: number; resetAt: number }>();

  const checkPasskeyRateLimit = (req: Request, maxPerMinute = 20): boolean => {
    const ip = clampString(req.ip || req.socket.remoteAddress || 'unknown', 100) || 'unknown';
    const now = Date.now();
    if (passkeyRateBuckets.size > 1000) {
      for (const [k, v] of passkeyRateBuckets) {
        if (now >= v.resetAt) passkeyRateBuckets.delete(k);
      }
    }
    const existing = passkeyRateBuckets.get(ip);
    if (!existing || now >= existing.resetAt) {
      passkeyRateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      return true;
    }
    if (existing.count >= maxPerMinute) return false;
    existing.count += 1;
    return true;
  };

  const ALLOWED_PASSKEY_ORIGINS = new Set(
    (process.env.PASSKEY_ALLOWED_ORIGINS || '')
      .split(',')
      .map((item) => parseSafeHttpsOrigin(item))
      .filter((item): item is string => Boolean(item))
  );

  const isAllowedPasskeyHost = (hostname: string): boolean => {
    const host = hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === 'linko.alaareklam.com' ||
      host.endsWith('.alaareklam.com') ||
      host.endsWith('.run.app')
    );
  };

  const getPasskeyRpAndOrigin = async (req: Request): Promise<{ rpID: string; origin: string }> => {
    const appOrigin = parseSafeHttpsOrigin(process.env.APP_URL);
    if (appOrigin) {
      const parsedApp = new URL(appOrigin);
      const reqOriginCandidate = parseSafeHttpsOrigin(req.headers.origin);
      if (
        reqOriginCandidate &&
        (reqOriginCandidate === appOrigin || ALLOWED_PASSKEY_ORIGINS.has(reqOriginCandidate))
      ) {
        const parsedReq = new URL(reqOriginCandidate);
        return { rpID: parsedReq.hostname, origin: parsedReq.origin };
      }
      return { rpID: parsedApp.hostname, origin: parsedApp.origin };
    }

    const reqOriginCandidate = parseSafeHttpsOrigin(req.headers.origin);
    if (reqOriginCandidate) {
      const parsed = new URL(reqOriginCandidate);
      if (ALLOWED_PASSKEY_ORIGINS.has(parsed.origin) || isAllowedPasskeyHost(parsed.hostname)) {
        return { rpID: parsed.hostname, origin: parsed.origin };
      }
    }

    const fallback = await getPublicRequestOrigin(req);
    const parsedFallback = new URL(fallback);
    if (ALLOWED_PASSKEY_ORIGINS.has(parsedFallback.origin) || isAllowedPasskeyHost(parsedFallback.hostname)) {
      return { rpID: parsedFallback.hostname, origin: parsedFallback.origin };
    }

    return { rpID: 'linko.alaareklam.com', origin: OFFICIAL_ORIGIN };
  };

  const sanitizePasskeyEmail = (raw: unknown): string => {
    const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (!s || s.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return '';
    return s;
  };

  app.get('/api/auth/passkey/mine', requireVerifiedUser, async (req: AuthedRequest, res: Response) => {
    try {
      const snap = await adminDb
        .collection('webauthn_passkeys')
        .where('uid', '==', req.authUid!)
        .limit(20)
        .get();
      const passkeys = snap.docs.map((d) => {
        const data = d.data() || {};
        return {
          id: d.id,
          deviceLabel: typeof data.deviceLabel === 'string' ? data.deviceLabel : 'Personal Device',
          createdAtMs: Number(data.createdAtMs) || 0,
          lastUsedAtMs: data.lastUsedAtMs ? Number(data.lastUsedAtMs) : undefined,
        };
      });
      res.json({ ok: true, passkeys });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to load passkeys.' });
    }
  });

  app.delete('/api/auth/passkey/mine', requireVerifiedUser, async (req: AuthedRequest, res: Response) => {
    try {
      const snap = await adminDb
        .collection('webauthn_passkeys')
        .where('uid', '==', req.authUid!)
        .limit(50)
        .get();
      if (!snap.empty) {
        const batch = adminDb.batch();
        for (const docSnap of snap.docs) {
          batch.delete(docSnap.ref);
        }
        await batch.commit();
      }
      res.json({ ok: true, removed: snap.size });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to remove passkeys.' });
    }
  });

  app.post('/api/auth/passkey/register/options', requireVerifiedUser, async (req: AuthedRequest, res: Response) => {
    try {
      const { rpID } = await getPasskeyRpAndOrigin(req);
      const uid = req.authUid!;
      const email = req.authEmail!;

      const existingSnap = await adminDb
        .collection('webauthn_passkeys')
        .where('uid', '==', uid)
        .limit(20)
        .get();

      const excludeCredentials = existingSnap.docs
        .map((d) => {
          const data = d.data() || {};
          return {
            id: d.id,
            transports: Array.isArray(data.transports) ? data.transports : undefined,
          };
        })
        .filter((c) => Boolean(c.id));

      const options = await generateRegistrationOptions({
        rpName: 'Linko pro',
        rpID,
        userName: email,
        userID: Buffer.from(uid, 'utf8'),
        attestationType: 'none',
        excludeCredentials,
        authenticatorSelection: {
          residentKey: 'preferred',
          userVerification: 'required',
          authenticatorAttachment: 'platform',
        },
      });

      const challengeId = crypto.randomBytes(24).toString('base64url');
      await adminDb.collection('webauthn_challenges').doc(challengeId).set({
        type: 'register',
        uid,
        email,
        challenge: options.challenge,
        rpID,
        expiresAtMs: Date.now() + PASSKEY_CHALLENGE_TTL_MS,
      });

      res.json({ ok: true, challengeId, options });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to generate registration options.' });
    }
  });

  app.post('/api/auth/passkey/register/verify', requireVerifiedUser, async (req: AuthedRequest, res: Response) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const challengeId = typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
      const credential = body.credential;
      const deviceLabel = clampString(body.deviceLabel || 'Personal Device', 80) || 'Personal Device';

      if (!challengeId || !/^[a-zA-Z0-9_-]{16,128}$/.test(challengeId) || !credential || typeof credential !== 'object') {
        res.status(400).json({ ok: false, error: 'Invalid registration payload.' });
        return;
      }

      const challengeRef = adminDb.collection('webauthn_challenges').doc(challengeId);
      const ch = await adminDb.runTransaction(async (tx) => {
        const snap = await tx.get(challengeRef);
        if (!snap.exists) return null;
        tx.delete(challengeRef);
        return snap.data() || {};
      });
      if (!ch) {
        res.status(400).json({ ok: false, error: 'Challenge expired or not found.' });
        return;
      }

      if (
        ch.type !== 'register' ||
        ch.uid !== req.authUid ||
        !ch.challenge ||
        Date.now() > Number(ch.expiresAtMs || 0)
      ) {
        res.status(400).json({ ok: false, error: 'Challenge expired or invalid.' });
        return;
      }

      const { rpID, origin } = await getPasskeyRpAndOrigin(req);
      const verification = await verifyRegistrationResponse({
        response: credential as Parameters<typeof verifyRegistrationResponse>[0]['response'],
        expectedChallenge: String(ch.challenge),
        expectedOrigin: origin,
        expectedRPID: String(ch.rpID || rpID),
        requireUserVerification: true,
      });

      if (!verification.verified || !verification.registrationInfo) {
        res.status(400).json({ ok: false, error: 'Passkey verification failed.' });
        return;
      }

      const regCred = verification.registrationInfo.credential;
      const credId = regCred.id;
      const publicKeyB64 = isoBase64URL.fromBuffer(regCred.publicKey);
      const transports = Array.isArray(regCred.transports) ? regCred.transports : [];

      await adminDb.collection('webauthn_passkeys').doc(credId).set({
        uid: req.authUid!,
        email: req.authEmail!,
        publicKey: publicKeyB64,
        counter: Number(regCred.counter) || 0,
        transports,
        deviceLabel,
        rpID: String(ch.rpID || rpID),
        createdAtMs: Date.now(),
        lastUsedAtMs: Date.now(),
      });

      res.json({ ok: true, id: credId });
    } catch {
      res.status(400).json({ ok: false, error: 'Passkey registration verification failed.' });
    }
  });

  app.post('/api/auth/passkey/login/options', async (req: Request, res: Response) => {
    if (!checkPasskeyRateLimit(req, 20)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const email = sanitizePasskeyEmail(body.email);
      if (!email) {
        res.status(400).json({ ok: false, error: 'Valid email required.' });
        return;
      }

      const { rpID } = await getPasskeyRpAndOrigin(req);
      const snap = await adminDb
        .collection('webauthn_passkeys')
        .where('email', '==', email)
        .limit(10)
        .get();

      const matching = snap.docs.filter((d) => {
        const data = d.data() || {};
        return !data.rpID || data.rpID === rpID;
      });

      // Prevent email enumeration: always return uniform WebAuthn options structure even when no passkey exists
      const allowCredentials =
        matching.length > 0
          ? matching.map((d) => {
              const data = d.data() || {};
              return {
                id: d.id,
                transports: Array.isArray(data.transports) ? data.transports : undefined,
              };
            })
          : [
              {
                id: crypto
                  .createHmac('sha256', rpID)
                  .update(email)
                  .digest('base64url')
                  .slice(0, 43),
                transports: ['internal'] as ('internal')[],
              },
            ];

      const options = await generateAuthenticationOptions({
        rpID,
        allowCredentials,
        userVerification: 'required',
      });

      const challengeId = crypto.randomBytes(24).toString('base64url');
      await adminDb.collection('webauthn_challenges').doc(challengeId).set({
        type: 'login',
        email,
        challenge: options.challenge,
        rpID,
        expiresAtMs: Date.now() + PASSKEY_CHALLENGE_TTL_MS,
      });

      res.json({ ok: true, challengeId, options });
    } catch {
      res.status(500).json({ ok: false, error: 'Failed to generate authentication options.' });
    }
  });

  app.post('/api/auth/passkey/login/verify', async (req: Request, res: Response) => {
    if (!checkPasskeyRateLimit(req, 20)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const challengeId = typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
      const assertion = body.credential as { id?: string } | undefined;

      if (
        !challengeId ||
        !/^[a-zA-Z0-9_-]{16,128}$/.test(challengeId) ||
        !assertion?.id ||
        typeof assertion.id !== 'string' ||
        !/^[a-zA-Z0-9_-]{8,512}$/.test(assertion.id)
      ) {
        res.status(400).json({ ok: false, error: 'Invalid authentication payload.' });
        return;
      }

      const challengeRef = adminDb.collection('webauthn_challenges').doc(challengeId);
      const ch = await adminDb.runTransaction(async (tx) => {
        const snap = await tx.get(challengeRef);
        if (!snap.exists) return null;
        tx.delete(challengeRef);
        return snap.data() || {};
      });
      if (!ch) {
        res.status(400).json({ ok: false, error: 'Challenge expired or not found.' });
        return;
      }

      if (ch.type !== 'login' || !ch.challenge || Date.now() > Number(ch.expiresAtMs || 0)) {
        res.status(400).json({ ok: false, error: 'Challenge expired or invalid.' });
        return;
      }

      const credRef = adminDb.collection('webauthn_passkeys').doc(assertion.id);
      const credSnap = await credRef.get();
      if (!credSnap.exists) {
        res.status(401).json({ ok: false, error: 'Passkey not found.' });
        return;
      }
      const credData = credSnap.data() || {};
      if (ch.email && String(credData.email || '').toLowerCase() !== String(ch.email).toLowerCase()) {
        res.status(401).json({ ok: false, error: 'Passkey mismatch.' });
        return;
      }

      const { rpID, origin } = await getPasskeyRpAndOrigin(req);
      const verification = await verifyAuthenticationResponse({
        response: assertion as Parameters<typeof verifyAuthenticationResponse>[0]['response'],
        expectedChallenge: String(ch.challenge),
        expectedOrigin: origin,
        expectedRPID: String(ch.rpID || rpID),
        requireUserVerification: true,
        credential: {
          id: credSnap.id,
          publicKey: isoBase64URL.toBuffer(String(credData.publicKey || '')),
          counter: Number(credData.counter) || 0,
          transports: Array.isArray(credData.transports) ? credData.transports : undefined,
        },
      });

      if (!verification.verified || !verification.authenticationInfo) {
        res.status(401).json({ ok: false, error: 'Passkey verification failed.' });
        return;
      }

      await credRef.update({
        counter: Number(verification.authenticationInfo.newCounter) || Number(credData.counter) || 0,
        lastUsedAtMs: Date.now(),
      });

      try {
        const customToken = await adminAuth.createCustomToken(String(credData.uid));
        res.json({
          ok: true,
          customToken,
          email: String(credData.email || ''),
        });
      } catch (tokenErr) {
        const errCode = (tokenErr as { code?: string })?.code || '';
        const errMsg = (tokenErr as { message?: string })?.message || '';
        if (errCode === 'auth/insufficient-permission' || errMsg.includes('signBlob')) {
          res.status(503).json({
            ok: false,
            code: 'token_signing_not_configured',
            error: 'Service Account Token Creator role is required to sign custom tokens.',
          });
          return;
        }
        throw tokenErr;
      }
    } catch {
      res.status(401).json({ ok: false, error: 'Passkey authentication failed.' });
    }
  });

  // Master Admin: Non-sensitive integration status (zero secrets ever returned)
  app.get('/api/subsites/status', requireMasterAdmin, (_req: AuthedRequest, res: Response) => {
    const mainSite = resolveMainSiteUrl();
    const syncKeyConfigured = Boolean(getSyncApiKey());
    res.json({
      ok: mainSite.valid && syncKeyConfigured,
      subsiteId: SUBSITE_ID,
      mainSiteConfigured: mainSite.configured,
      mainSiteValid: mainSite.valid,
      mainSiteOrigin: mainSite.valid ? mainSite.origin : null,
      syncKeyConfigured,
      firebaseProjectId: FIREBASE_PROJECT_ID,
      firestoreDatabaseId: FIRESTORE_DATABASE_ID,
    });
  });

  // Master Admin: Server-side full Firestore JSON backup (Read-only, protected by requireMasterAdmin)
  app.get('/api/master/backup/json', requireMasterAdmin, async (_req: AuthedRequest, res: Response) => {
    try {
      const backup: Record<string, unknown> = {
        platform: 'Linko Pro',
        backupVersion: 2,
        exportedAt: new Date().toISOString(),
        collections: {},
      };

      const collectionsMap: Record<string, unknown[]> = {};

      const rootColNames = [
        'platform_settings',
        'platform_templates',
        'custom_domains',
        'tenants',
        'renewal_requests',
        'domain_requests',
        'invoices',
        'cards',
        'audit_logs',
      ];

      for (const colName of rootColNames) {
        const snap = await adminDb.collection(colName).get();
        collectionsMap[colName] = snap.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
      }

      const profilesSnap = await adminDb.collection('public_profiles').get();
      const profilesList: Array<Record<string, unknown>> = [];

      for (const profileDoc of profilesSnap.docs) {
        const profileData = profileDoc.data() || {};
        const slug = profileDoc.id;
        const subcollectionsMap: Record<string, unknown[]> = {};

        const subNames = ['links', 'services', 'inquiries', 'stats', 'analytics_daily', 'analytics_sources', 'analytics_countries', 'media'];
        for (const subName of subNames) {
          try {
            const subSnap = await profileDoc.ref.collection(subName).get();
            subcollectionsMap[subName] = subSnap.docs.map((subDoc) => ({
              id: subDoc.id,
              ...subDoc.data(),
            }));
          } catch {
            subcollectionsMap[subName] = [];
          }
        }

        profilesList.push({
          slug,
          ...profileData,
          subcollections: subcollectionsMap,
        });
      }

      collectionsMap['public_profiles'] = profilesList;
      backup.collections = collectionsMap;

      const filename = `linko-pro-firestore-backup-${new Date().toISOString().slice(0, 10)}.json`;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(JSON.stringify(backup, null, 2));
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Backup generation failed.' });
    }
  });

  // Master Admin: Real measured Server & Infrastructure Health
  app.get('/api/master/system-health', requireMasterAdmin, async (_req: AuthedRequest, res: Response) => {
    const cpus = os.cpus();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const memUsage = process.memoryUsage();
    const loadAvg = os.loadavg();
    const uptime = process.uptime();
    const sysUptime = os.uptime();

    // Live Firestore latency test
    const fsPingStart = Date.now();
    let firestoreLatencyMs = 0;
    let firestoreStatus: 'operational' | 'degraded' | 'down' = 'operational';
    let firestoreError: string | null = null;
    try {
      await adminDb.collection('platform_settings').doc('global').get();
      firestoreLatencyMs = Date.now() - fsPingStart;
    } catch (err: unknown) {
      firestoreLatencyMs = Date.now() - fsPingStart;
      firestoreStatus = 'degraded';
      firestoreError = err instanceof Error ? err.message : String(err);
    }

    const totalReqs = liveMetrics.totalRequests;
    const totalErrs = liveMetrics.totalErrors;
    const errRate = totalReqs > 0 ? Number(((totalErrs / totalReqs) * 100).toFixed(2)) : 0;
    const activeSessionsCount = liveMetrics.recentSessions.size;

    // Safe Cloudinary server credentials check (never exposes secrets)
    const hasCloudinarySecret = Boolean(
      (process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) || process.env.CLOUDINARY_URL
    );

    res.json({
      ok: true,
      timestamp: new Date().toISOString(),
      server: {
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        cpuCount: cpus.length,
        cpuModel: cpus[0]?.model || 'Cloud vCPU',
        cpuSpeedMhz: cpus[0]?.speed || 0,
        loadAvg1m: Number(loadAvg[0]?.toFixed(2)) || 0,
        loadAvg5m: Number(loadAvg[1]?.toFixed(2)) || 0,
        loadAvg15m: Number(loadAvg[2]?.toFixed(2)) || 0,
        processUptimeSeconds: Math.floor(uptime),
        systemUptimeSeconds: Math.floor(sysUptime),
        memory: {
          totalBytes: totalMem,
          usedBytes: usedMem,
          freeBytes: freeMem,
          usedPercentage: totalMem > 0 ? Math.round((usedMem / totalMem) * 100) : 0,
          processRssBytes: memUsage.rss,
          processHeapUsedBytes: memUsage.heapUsed,
          processHeapTotalBytes: memUsage.heapTotal,
        },
      },
      database: {
        service: 'Cloud Firestore',
        databaseId: FIRESTORE_DATABASE_ID,
        projectId: FIREBASE_PROJECT_ID,
        status: firestoreStatus,
        latencyMs: firestoreLatencyMs,
        error: firestoreError,
      },
      environment: {
        isCloudRun: Boolean(process.env.K_SERVICE),
        cloudRunService: process.env.K_SERVICE || null,
        cloudRunRevision: process.env.K_REVISION || null,
        port: PORT,
      },
      metrics: {
        totalRequests: totalReqs,
        totalErrors: totalErrs,
        errorRatePercentage: errRate,
        bytesReceived: liveMetrics.bytesReceived,
        bytesSent: liveMetrics.bytesSent,
        activeRequestsCount: liveMetrics.activeRequests,
        activeSessionsCount: Math.max(1, activeSessionsCount),
        securityAlertsCount: liveMetrics.securityAlertsCount,
        serviceAvailabilityPct: errRate === 0 ? 100 : Number(Math.max(90, 100 - errRate).toFixed(2)),
      },
      storage: {
        cloudinaryAdminApiAvailable: hasCloudinarySecret,
        cloudinaryAdminApiMessage: hasCloudinarySecret
          ? 'متصل ونشط'
          : 'غير متاح (يتطلب مفتاح Cloudinary Admin API السري في متغيرات البيئة)',
      },
    });
  });

  // 1. Master Admin: Connection Test -> POST {MAIN_SITE_URL}/api/subsites/test-ping
  // Body: { testOrigin?: "<SUBSITE_URL>" }
  app.post('/api/subsites/test-ping', requireMasterAdmin, async (req: AuthedRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const testOrigin = resolveSubsiteOrigin(req, body.testOrigin);
    const payload: Record<string, unknown> = testOrigin ? { testOrigin } : {};

    const result = await callMainSiteEndpoint('/api/subsites/test-ping', payload);

    res.status(result.ok ? 200 : result.status).json({
      ok: result.ok,
      endpoint: '/api/subsites/test-ping',
      upstreamStatus: result.status,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      error: result.error,
      response: result.data,
    });
  });

  // 2. Master Admin: Status Heartbeat -> POST {MAIN_SITE_URL}/api/subsites/heartbeat
  // Body: strictly boolean flags only ({ serverOk, dbOk, operationsOk }); omit any unmeasured flag
  app.post('/api/subsites/heartbeat', requireMasterAdmin, async (req: AuthedRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const payload: Record<string, boolean> = {
      serverOk: typeof body.serverOk === 'boolean' ? body.serverOk : true,
    };
    if (typeof body.dbOk === 'boolean') {
      payload.dbOk = body.dbOk;
    }
    if (typeof body.operationsOk === 'boolean') {
      payload.operationsOk = body.operationsOk;
    }

    const result = await callMainSiteEndpoint('/api/subsites/heartbeat', payload);

    res.status(result.ok ? 200 : result.status).json({
      ok: result.ok,
      endpoint: '/api/subsites/heartbeat',
      upstreamStatus: result.status,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      error: result.error,
      response: result.data,
    });
  });

  // 3. Master Admin: Operational Event -> POST {MAIN_SITE_URL}/api/subsites/event
  // Body: { type, eventId, title, message } — strictly allowlisted types, zero PII
  app.post('/api/subsites/event', requireMasterAdmin, authWriteRateLimitMiddleware, async (req: AuthedRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawType = clampString(body.type, 40) as AllowedEventType;
    if (!ALLOWED_EVENT_TYPES.has(rawType)) {
      res.status(400).json({ ok: false, error: 'Invalid event type.' });
      return;
    }

    const rawEventId = clampString(body.eventId, 96).replace(/[^a-zA-Z0-9_-]/g, '');
    const eventId = rawEventId || `evt_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    const title = stripPiiForEventText(clampString(body.title, 140), 140);
    const message = stripPiiForEventText(clampString(body.message, 500), 500);

    if (!message) {
      res.status(400).json({ ok: false, error: 'Missing event message.' });
      return;
    }

    const payload: Record<string, unknown> = {
      type: rawType,
      eventId,
      title: title || rawType,
      message,
    };

    const result = await callMainSiteEndpoint('/api/subsites/event', payload);

    res.status(result.ok ? 200 : result.status).json({
      ok: result.ok,
      endpoint: '/api/subsites/event',
      upstreamStatus: result.status,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      error: result.error,
      response: result.data,
    });
  });

  // 4. Master Admin: Sync Order -> POST {MAIN_SITE_URL}/api/subsites/sync-order
  // Body: { subsiteOrderId, subsiteOrigin, subsiteName, currency, notes, customer, items }
  app.post('/api/subsites/sync-order', requireMasterAdmin, authWriteRateLimitMiddleware, async (req: AuthedRequest, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const subsiteOrderId = clampString(body.subsiteOrderId, 128);
    if (!subsiteOrderId) {
      res.status(400).json({ ok: false, error: 'Missing subsiteOrderId.' });
      return;
    }

    const subsiteOrigin = resolveSubsiteOrigin(req, req.isMaster ? body.subsiteOrigin : undefined);
    if (!subsiteOrigin) {
      res.status(400).json({ ok: false, error: 'Unable to determine valid HTTPS subsiteOrigin.' });
      return;
    }

    const rawCustomer =
      body.customer && typeof body.customer === 'object' && !Array.isArray(body.customer)
        ? (body.customer as Record<string, unknown>)
        : {};
    const customerName = clampString(rawCustomer.name, 120);
    const customerEmail = req.isMaster
      ? clampString(rawCustomer.email, 160) || req.authEmail || ''
      : req.authEmail || '';
    const customerPhone = clampString(rawCustomer.phone, 40);
    const customerCity = clampString(rawCustomer.city, 80);

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    const items = rawItems
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map((item) => {
        const qtyNum = Math.round(Number(item.quantity));
        const safeQty = Number.isFinite(qtyNum) && qtyNum >= 1 && qtyNum <= 1000 ? qtyNum : 1;
        const normalized: Record<string, unknown> = {
          name: clampString(item.name, 160) || 'Subscription Item',
          quantity: safeQty,
        };
        const sku = clampString(item.sku, 80);
        const note = clampString(item.note, 300);
        if (sku) normalized.sku = sku;
        if (note) normalized.note = note;
        return normalized;
      });

    if (items.length === 0) {
      res.status(400).json({ ok: false, error: 'At least one order item is required.' });
      return;
    }

    const currency = clampString(body.currency, 8).toUpperCase() || 'TRY';
    const notes = clampString(body.notes, 500);

    const customer: Record<string, string> = {};
    if (customerName) customer.name = customerName;
    if (customerPhone) customer.phone = customerPhone;
    if (customerEmail) customer.email = customerEmail;
    if (customerCity) customer.city = customerCity;

    const payload: Record<string, unknown> = {
      subsiteOrderId,
      subsiteOrigin,
      subsiteName: SUBSITE_NAME,
      currency,
      ...(notes ? { notes } : {}),
      customer,
      items,
    };

    const result = await callMainSiteEndpoint('/api/subsites/sync-order', payload);

    res.status(result.ok ? 200 : result.status).json({
      ok: result.ok,
      endpoint: '/api/subsites/sync-order',
      upstreamStatus: result.status,
      latencyMs: result.latencyMs,
      errorCode: result.errorCode,
      error: result.error,
      response: result.data,
    });
  });

  // 5. Verified User: Renewal Request -> POST {MAIN_SITE_URL}/api/v1/saas/renew-subscription
  // Strictly validates plan ('monthly' | 'yearly'), returns HTTP 202 (pending admin approval; never auto-activates)
  app.post(
    '/api/v1/saas/renew-subscription',
    requireVerifiedUser,
    authWriteRateLimitMiddleware,
    async (req: AuthedRequest, res: Response) => {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const plan = clampString(body.plan, 16);
      if (plan !== 'monthly' && plan !== 'yearly') {
        res.status(400).json({ ok: false, error: 'Invalid plan. Must be "monthly" or "yearly".' });
        return;
      }

      const rawTenantId = clampString(body.tenantId, 128);
      if (rawTenantId && !/^[a-zA-Z0-9_-]{1,128}$/.test(rawTenantId)) {
        res.status(400).json({ ok: false, error: 'Invalid tenantId format.' });
        return;
      }

      const tenantId = rawTenantId || req.authUid || '';
      if (!tenantId) {
        res.status(400).json({ ok: false, error: 'Missing tenantId.' });
        return;
      }

      // Always verify actual Firestore ownerUid on server (even if tenantId === req.authUid, in case ownership was transferred)
      if (!req.isMaster) {
        try {
          const tenantSnap = await adminDb.collection('tenants').doc(tenantId).get();
          if (!tenantSnap.exists) {
            res.status(404).json({ ok: false, error: 'Tenant not found.' });
            return;
          }
          const tenantData = tenantSnap.data() || {};
          if (String(tenantData.ownerUid || '') !== req.authUid) {
            res.status(403).json({ ok: false, error: 'Forbidden: you do not own this tenant.' });
            return;
          }
        } catch {
          res.status(503).json({ ok: false, error: 'Unable to verify tenant ownership.' });
          return;
        }
      }

      const restaurantId = DEFAULT_RESTAURANT_ID || tenantId;

      // Informational amount only; Main Site admin verifies pricing before approval (HTTP 202 pending)
      const amountNum = Number(body.amount);
      const safeAmount =
        Number.isFinite(amountNum) && amountNum >= 0 && amountNum <= 1000000 ? amountNum : 0;
      const paymentReference = clampString(body.paymentReference, 160);
      const ownerUid = req.authUid || '';
      const email = req.authEmail || '';

      const payload: Record<string, unknown> = {
        restaurantId,
        tenantId,
        ownerUid,
        plan,
        ...(paymentReference ? { paymentReference } : {}),
        amount: safeAmount,
        email,
      };

      const result = await callMainSiteEndpoint('/api/v1/saas/renew-subscription', payload);

      if (result.ok || result.status === 202) {
        res.status(202).json({
          ok: true,
          status: 'pending',
          autoActivated: false,
          endpoint: '/api/v1/saas/renew-subscription',
          upstreamStatus: result.status,
          latencyMs: result.latencyMs,
          response: result.data,
        });
        return;
      }

      res.status(result.status).json({
        ok: false,
        status: 'pending',
        autoActivated: false,
        endpoint: '/api/v1/saas/renew-subscription',
        upstreamStatus: result.status,
        errorCode: result.errorCode,
        error: result.error,
      });
    }
  );

  // 6. Server-to-Server Subscription Status Check & Auto-Activation
  // GET /api/subsites/subscription-status?tenantId=... -> GET {MAIN_SITE_URL}/api/subsites/subscription-status?tenantId=...
  const SUBSCRIPTION_STATUS_CACHE_TTL_MS = 5 * 60_000;
  const SUBSCRIPTION_MANUAL_COOLDOWN_MS = 10_000;
  type ValidTenantPlan = 'starter' | 'pro' | 'enterprise';
  type SubscriptionSyncResponse = {
    ok: boolean;
    status: 'approved' | 'pending' | 'rejected' | 'none';
    plan: string | null;
    rawPlan: string | null;
    expiresAt: string | null;
    requestId: string | null;
    updatedTenant: boolean;
  };
  const subscriptionStatusCache = new Map<
    string,
    { at: number; lastUpstreamAt: number; data: SubscriptionSyncResponse }
  >();

  const toValidSaasPlan = (raw: unknown): ValidTenantPlan | null => {
    const val = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    if (val === 'starter' || val === 'pro' || val === 'enterprise') return val;
    return null;
  };

  app.get(
    '/api/subsites/subscription-status',
    requireVerifiedUser,
    async (req: AuthedRequest, res: Response) => {
      const requestedTenantId = clampString(req.query.tenantId, 128);
      if (requestedTenantId && !/^[a-zA-Z0-9_-]{1,128}$/.test(requestedTenantId)) {
        res.status(400).json({ ok: false, error: 'Invalid tenantId format.' });
        return;
      }

      const tenantId = requestedTenantId || req.authUid || '';
      if (!tenantId) {
        res.status(400).json({ ok: false, error: 'Missing tenantId.' });
        return;
      }

      // Verify caller owns this tenant by ownerUid (or is Master Admin) before hitting upstream or updating Firestore
      let tenantData: Record<string, unknown> = {};
      const tenantRef = adminDb.collection('tenants').doc(tenantId);
      try {
        const tenantSnap = await tenantRef.get();
        if (!tenantSnap.exists) {
          res.status(404).json({ ok: false, error: 'Tenant not found.' });
          return;
        }
        tenantData = (tenantSnap.data() || {}) as Record<string, unknown>;
        if (!req.isMaster && String(tenantData.ownerUid || '') !== req.authUid) {
          res.status(403).json({ ok: false, error: 'Forbidden: you do not own this tenant.' });
          return;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('PERMISSION_DENIED') || msg.includes('7 ')) {
          res.status(503).json({
            ok: false,
            errorCode: 'FIRESTORE_IAM_REQUIRED',
            error: 'Server Firestore permissions are not configured yet.',
          });
          return;
        }
        res.status(503).json({ ok: false, error: 'Unable to verify tenant record.' });
        return;
      }

      const now = Date.now();
      const forceRefresh = req.query.refresh === '1' || req.query.force === '1';
      const cached = subscriptionStatusCache.get(tenantId);
      if (cached) {
        const withinCacheTtl = now - cached.at < SUBSCRIPTION_STATUS_CACHE_TTL_MS;
        const withinManualCooldown = now - cached.lastUpstreamAt < SUBSCRIPTION_MANUAL_COOLDOWN_MS;
        if ((!forceRefresh && withinCacheTtl) || (forceRefresh && withinManualCooldown)) {
          res.status(200).json({ ...cached.data, cached: true });
          return;
        }
      }

      const result = await callMainSiteEndpoint(
        `/api/subsites/subscription-status?tenantId=${encodeURIComponent(tenantId)}`,
        null,
        8000,
        'GET'
      );

      if (!result.ok || !result.data || typeof result.data !== 'object') {
        res.status(result.status >= 400 ? result.status : 502).json({
          ok: false,
          errorCode: result.errorCode || 'UPSTREAM_ERROR',
          error: result.error || 'Could not fetch subscription status from Main Site.',
        });
        return;
      }

      const upstream = result.data as Record<string, unknown>;
      const rawStatus = clampString(upstream.status, 32).toLowerCase();
      const status: SubscriptionSyncResponse['status'] =
        rawStatus === 'approved' || rawStatus === 'pending' || rawStatus === 'rejected'
          ? rawStatus
          : 'none';
      const rawPlan = typeof upstream.plan === 'string' ? upstream.plan.trim() : null;
      const requestId =
        typeof upstream.requestId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(upstream.requestId.trim())
          ? upstream.requestId.trim()
          : null;
      const rawExpiresAt = typeof upstream.expiresAt === 'string' ? upstream.expiresAt.trim() : null;

      let resolvedPlan: string | null = toValidSaasPlan(rawPlan);
      let updatedTenant = false;

      if (status === 'approved' && rawExpiresAt) {
        const parsedExpiresAt = new Date(rawExpiresAt);
        if (!Number.isNaN(parsedExpiresAt.getTime()) && parsedExpiresAt.getTime() > Date.now()) {
          let matchedRequestRef: FirebaseFirestore.DocumentReference | null = null;

          // Resolve actual SaaS tier ('starter' | 'pro' | 'enterprise') without overwriting it with 'monthly'/'yearly'
          if (!resolvedPlan && requestId) {
            try {
              const reqRef = adminDb.collection('renewal_requests').doc(requestId);
              const reqSnap = await reqRef.get();
              if (reqSnap.exists) {
                const reqData = (reqSnap.data() || {}) as Record<string, unknown>;
                if (String(reqData.tenantId || '') === tenantId) {
                  const candidate = toValidSaasPlan(reqData.requestedPlan);
                  if (candidate) {
                    resolvedPlan = candidate;
                    if (reqData.requestStatus === 'pending') {
                      matchedRequestRef = reqRef;
                    }
                  }
                }
              }
            } catch {
              // Fall through to latest request lookup
            }
          }

          if (!resolvedPlan) {
            try {
              const reqListSnap = await adminDb
                .collection('renewal_requests')
                .where('tenantId', '==', tenantId)
                .limit(15)
                .get();
              const sortedDocs = [...reqListSnap.docs].sort((a, b) => {
                const aMs = (a.data()?.createdAt as Timestamp | undefined)?.toMillis?.() || 0;
                const bMs = (b.data()?.createdAt as Timestamp | undefined)?.toMillis?.() || 0;
                return bMs - aMs;
              });
              const pendingDoc = sortedDocs.find((d) => {
                const dData = d.data() || {};
                return dData.requestStatus === 'pending' && Boolean(toValidSaasPlan(dData.requestedPlan));
              });
              const targetDoc =
                pendingDoc || sortedDocs.find((d) => Boolean(toValidSaasPlan(d.data()?.requestedPlan)));
              if (targetDoc) {
                resolvedPlan = toValidSaasPlan(targetDoc.data()?.requestedPlan);
                if (targetDoc.data()?.requestStatus === 'pending') {
                  matchedRequestRef = targetDoc.ref;
                }
              }
            } catch {
              // Fall back to existing tenant plan below
            }
          }

          const finalPlan: ValidTenantPlan =
            toValidSaasPlan(resolvedPlan) || toValidSaasPlan(tenantData.plan) || 'pro';
          resolvedPlan = finalPlan;

          const currentExpiryTs = tenantData.expiresAt as Timestamp | undefined;
          const currentExpiryMs =
            currentExpiryTs && typeof currentExpiryTs.toMillis === 'function'
              ? currentExpiryTs.toMillis()
              : 0;
          const needsUpdate =
            tenantData.status !== 'active' ||
            tenantData.plan !== finalPlan ||
            currentExpiryMs < parsedExpiresAt.getTime();

          if (needsUpdate) {
            await tenantRef.update({
              plan: finalPlan,
              status: 'active',
              expiresAt: Timestamp.fromDate(parsedExpiresAt),
              updatedAt: FieldValue.serverTimestamp(),
            });
            updatedTenant = true;
          }

          if (matchedRequestRef) {
            try {
              await matchedRequestRef.update({
                requestStatus: 'approved',
                updatedAt: FieldValue.serverTimestamp(),
              });
            } catch {
              // Non-fatal if request history update fails
            }
          }
        }
      }

      const responseData: SubscriptionSyncResponse = {
        ok: true,
        status,
        plan: resolvedPlan,
        rawPlan,
        expiresAt: rawExpiresAt,
        requestId,
        updatedTenant,
      };

      if (subscriptionStatusCache.size >= 1000) {
        for (const [k, v] of subscriptionStatusCache) {
          if (now - v.at >= SUBSCRIPTION_STATUS_CACHE_TTL_MS) subscriptionStatusCache.delete(k);
        }
        if (subscriptionStatusCache.size >= 1000) {
          const oldestKey = subscriptionStatusCache.keys().next().value;
          if (oldestKey) subscriptionStatusCache.delete(oldestKey);
        }
      }

      subscriptionStatusCache.set(tenantId, {
        at: now,
        lastUpstreamAt: now,
        data: responseData,
      });

      res.status(200).json({ ...responseData, cached: false });
    }
  );

  // 7. Server-to-Server SSO Exchange -> POST {MAIN_SITE_URL}/api/subsites/sso/verify -> Firebase Custom Token
  // Body: { code: "<16-200 chars>", slug?: "<optional>" }
  app.post('/api/auth/sso-exchange', async (req: Request, res: Response) => {
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    if (!checkSsoRateLimit(clientIp)) {
      res.status(429).json({ ok: false, error: 'Too many verification attempts. Please wait a minute.' });
      return;
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const code = clampString(body.code, 200);
    if (code.length < 16 || code.length > 200) {
      res.status(400).json({ ok: false, error: 'SSO code must be between 16 and 200 characters.' });
      return;
    }

    const slug = clampString(body.slug, 64).replace(/[^a-zA-Z0-9_-]/g, '');
    const targetOrigin = resolveSubsiteOrigin(req) || OFFICIAL_ORIGIN;
    const payload: Record<string, unknown> = {
      code,
      ...(slug ? { slug } : {}),
      ...(targetOrigin ? { targetOrigin } : {}),
    };

    const result = await callMainSiteEndpoint('/api/subsites/sso/verify', payload);

    if (!result.ok || !result.data || typeof result.data !== 'object') {
      res.status(result.status === 401 || result.status === 403 ? result.status : 502).json({
        ok: false,
        errorCode: result.errorCode,
        error: result.error || 'SSO verification failed.',
      });
      return;
    }

    const dataObj = result.data as Record<string, unknown>;
    const userObj =
      dataObj.user && typeof dataObj.user === 'object' && !Array.isArray(dataObj.user)
        ? (dataObj.user as Record<string, unknown>)
        : null;
    const uid = typeof userObj?.uid === 'string' ? userObj.uid.trim() : '';

    if (dataObj.valid !== true || !uid || !/^[a-zA-Z0-9_:-]{1,128}$/.test(uid)) {
      res.status(401).json({
        ok: false,
        error: 'SSO session could not be verified.',
      });
      return;
    }

    if (userObj?.emailVerified === false) {
      res.status(403).json({
        ok: false,
        error: 'Verified email required.',
      });
      return;
    }

    try {
      const ssoEmail =
        typeof userObj?.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userObj.email.trim())
          ? userObj.email.trim().slice(0, 160)
          : '';
      const ssoDisplayName =
        typeof userObj?.displayName === 'string' && userObj.displayName.trim()
          ? userObj.displayName.trim().slice(0, 80)
          : typeof userObj?.name === 'string' && userObj.name.trim()
            ? userObj.name.trim().slice(0, 80)
            : '';

      try {
        const existingUser = await adminAuth.getUser(uid);
        if (!existingUser.emailVerified && userObj?.emailVerified === true) {
          await adminAuth.updateUser(uid, { emailVerified: true });
        }
      } catch (lookupErr) {
        const lookupCode = (lookupErr as { code?: string })?.code || '';
        if (lookupCode === 'auth/user-not-found') {
          await adminAuth.createUser({
            uid,
            ...(ssoEmail ? { email: ssoEmail } : {}),
            emailVerified: true,
            ...(ssoDisplayName ? { displayName: ssoDisplayName } : {}),
          });
        } else if (lookupCode !== 'auth/insufficient-permission') {
          throw lookupErr;
        }
      }

      const customToken = await adminAuth.createCustomToken(uid);
      res.status(200).json({ customToken });
    } catch (tokenErr) {
      const errCode = (tokenErr as { code?: string })?.code || '';
      const errMsg = (tokenErr as { message?: string })?.message || '';
      if (errCode === 'auth/insufficient-permission' || errMsg.includes('signBlob')) {
        res.status(503).json({
          ok: false,
          code: 'token_signing_not_configured',
          error: 'Service Account Token Creator role is required to sign custom tokens.',
        });
        return;
      }
      res.status(500).json({
        ok: false,
        error: 'Failed to create Firebase session token.',
      });
    }
  });

  // Frontend Multi-Page & SPA Routing (Dev Vite Middleware vs Production Static Dist)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });

    app.use('/assets/templates', (req: Request, res: Response, next: NextFunction) => {
      if (req.method === 'GET' && /\.(webp|avif|png|jpe?g|svg|ico)$/i.test(req.path)) {
        res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
      }
      next();
    });

    app.use(vite.middlewares);

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/')) {
        next();
        return;
      }

      try {
        let htmlRelPath = 'index.html';
        if (req.path === '/master-admin' || req.path.startsWith('/master-admin/')) {
          htmlRelPath = 'master-admin/index.html';
        } else if (req.path === '/dashboard' || req.path.startsWith('/dashboard/')) {
          htmlRelPath = 'dashboard/index.html';
        } else if (isPublicBioRoutePath(req.path)) {
          htmlRelPath = 'public-view/index.html';
        }

        const templatePath = path.resolve(PROJECT_ROOT, htmlRelPath);
        const rawHtml = await fs.promises.readFile(templatePath, 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const { html: finalHtml, preloaded, state } = await injectPreloadedProfileHtml(transformed, req);
        const headers: Record<string, string> = {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control':
            preloaded && state === 'ok'
              ? 'public, max-age=15, s-maxage=30, stale-while-revalidate=120'
              : preloaded
                ? 'no-store'
                : 'no-cache',
        };
        res.status(200).set(headers);
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        res.end(finalHtml);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(PROJECT_ROOT, 'dist');
    // Serve precompressed Brotli/Gzip JS & CSS assets generated at build time
    app.use('/assets', (req: Request, res: Response, next: NextFunction) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || !/\.(js|css)$/i.test(req.path)) {
        next();
        return;
      }
      if (req.path.includes('..')) {
        next();
        return;
      }
      const acceptEnc = String(req.headers['accept-encoding'] || '');
      const basePath = path.resolve(distDir, 'assets', req.path.replace(/^\/+/, ''));
      if (!basePath.startsWith(path.resolve(distDir, 'assets') + path.sep)) {
        next();
        return;
      }
      const trySend = (ext: '.br' | '.gz', encoding: 'br' | 'gzip'): boolean => {
        const compressedPath = `${basePath}${ext}`;
        if (!fs.existsSync(compressedPath)) return false;
        const mime = req.path.endsWith('.css') ? 'text/css; charset=utf-8' : 'application/javascript; charset=utf-8';
        res.setHeader('Content-Type', mime);
        res.setHeader('Content-Encoding', encoding);
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.sendFile(compressedPath);
        return true;
      };
      if (acceptEnc.includes('br') && trySend('.br', 'br')) return;
      if (acceptEnc.includes('gzip') && trySend('.gz', 'gzip')) return;
      next();
    });

    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (
            normalized.includes('/dist/assets/') &&
            !normalized.includes('/assets/templates/')
          ) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(webp|avif|png|jpe?g|gif|svg|ico|woff2?)$/i.test(normalized)) {
            res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
          }
        },
      })
    );

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (req.path === '/master-admin' || req.path.startsWith('/master-admin/')) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.resolve(distDir, 'master-admin/index.html'));
        return;
      }
      if (req.path === '/dashboard' || req.path.startsWith('/dashboard/')) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.resolve(distDir, 'dashboard/index.html'));
        return;
      }
      const targetHtml = isPublicBioRoutePath(req.path)
        ? path.resolve(distDir, 'public-view/index.html')
        : path.resolve(distDir, 'index.html');
      try {
        const rawHtml = await fs.promises.readFile(targetHtml, 'utf-8');
        const { html: finalHtml, preloaded, state } = await injectPreloadedProfileHtml(rawHtml, req);
        const headers: Record<string, string> = {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control':
            preloaded && state === 'ok'
              ? 'public, max-age=15, s-maxage=30, stale-while-revalidate=120'
              : preloaded
                ? 'no-store'
                : 'no-cache',
        };
        res.status(200).set(headers);
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        res.end(finalHtml);
      } catch {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(targetHtml);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Linko pro server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
