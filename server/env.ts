import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Load .env without adding a dependency. Existing process env wins.
try {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) process.loadEnvFile(envPath);
} catch {
  // .env is optional; defaults below apply.
}

function bool(value: string | undefined, fallback = false): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function list(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((entry) => entry.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';

const sameSiteRaw = (process.env.SESSION_COOKIE_SAMESITE ?? 'lax').toLowerCase();
const sessionSameSite: 'lax' | 'strict' | 'none' =
  sameSiteRaw === 'strict' || sameSiteRaw === 'none' ? sameSiteRaw : 'lax';

const databasePath = process.env.DATABASE_PATH ?? path.resolve(process.cwd(), 'data', 'pahadi-roots.db');

/**
 * Express `trust proxy` accepts a hop count or a subnet list. A production
 * deployment behind Caddy/nginx must trust the proxy or every client shares
 * the proxy's rate-limit bucket. Operators can still disable it explicitly.
 */
function trustProxySetting(): boolean | number {
  const raw = process.env.TRUST_PROXY?.trim();
  if (raw) {
    if (/^\d+$/.test(raw)) return Number(raw);
    return bool(raw, false);
  }
  return isProduction ? 1 : false;
}

function resolveStorageDirectory(configured: string | undefined, subdir: string): string {
  const base =
    configured && configured.trim()
      ? path.resolve(configured.trim())
      : (() => {
          // When running with persistent /data volume (e.g. Railway, Render, Fly), place uploads and docs inside /data
          const dbDir = path.dirname(databasePath);
          if (dbDir === '/data' || (process.platform !== 'win32' && fs.existsSync('/data'))) {
            return path.join('/data', subdir);
          }
          return path.resolve(process.cwd(), 'storage', subdir);
        })();
  const workerId = nodeEnv === 'test' ? (process.env.VITEST_WORKER_ID ?? '').trim() : '';
  return workerId ? path.join(base, `worker-${workerId}`) : base;
}

const uploadDir = resolveStorageDirectory(process.env.UPLOAD_DIR, 'uploads');
const privateDocsDir = resolveStorageDirectory(process.env.PRIVATE_DOCS_DIR, path.join('private', 'seller-docs'));

try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch {
  // Ignored if cannot create immediately
}

try {
  fs.mkdirSync(privateDocsDir, { recursive: true });
} catch {
  // Ignored if cannot create immediately
}

export const env = {
  nodeEnv,
  isProduction,
  isTest: nodeEnv === 'test',
  port: int(process.env.PORT, 8787),
  appUrl: (process.env.APP_BASE_URL ?? process.env.APP_URL ?? 'http://localhost:5173').replace(/\/$/, ''),
  databasePath,
  uploadDir,
  privateDocsDir,
  trustProxy: trustProxySetting(),
  sessionDays: int(process.env.SESSION_DAYS, 30),
  sessionIdleDays: int(process.env.SESSION_IDLE_DAYS, 7),
  adminSessionIdleMinutes: Math.max(5, int(process.env.ADMIN_SESSION_IDLE_MINUTES, 30)),
  adminStepUpMinutes: Math.max(1, int(process.env.ADMIN_STEP_UP_MINUTES, 15)),
  requireAdminMfa: bool(process.env.ADMIN_REQUIRE_MFA, nodeEnv !== 'test'),
  adminAllowedIps: list(process.env.ADMIN_ALLOWED_IPS),
  adminSubdomain: (process.env.ADMIN_SUBDOMAIN ?? '').trim().toLowerCase(),
  sessionSameSite,
  /** Extra browser origins allowed to call the API with credentials (split frontend/API deployments). */
  allowedOrigins: list(process.env.ALLOWED_ORIGINS),
  googleClientId: (process.env.GOOGLE_CLIENT_ID ?? '').trim(),
  defaultCommissionBp: int(process.env.DEFAULT_COMMISSION_BP, 1200),
  freeShippingThresholdPaise: int(process.env.FREE_SHIPPING_THRESHOLD_PAISE, 39900),
  flatShippingPaise: int(process.env.FLAT_SHIPPING_PAISE, 2900),
  cod: {
    enabled: bool(process.env.COD_ENABLED, true),
    minOrderPaise: int(process.env.COD_MIN_ORDER_PAISE, 40000),
    strictOverMin: bool(process.env.COD_STRICT_OVER_MIN, true),
    feePaise: int(process.env.COD_FEE_PAISE, 1900),
    shiprocketOnly: bool(process.env.COD_SHIPROCKET_ONLY, false),
  },
  reservationMinutes: int(process.env.RESERVATION_MINUTES, 30),
  allowDevPayments: bool(process.env.ALLOW_DEV_PAYMENTS, false) && !isProduction,
  simulatedCheckoutEnabled: bool(process.env.SIMULATED_CHECKOUT_ENABLED ?? process.env.ALLOW_DEV_PAYMENTS, false) && !isProduction,
  allowDevAuthHelpers: bool(process.env.ALLOW_DEV_AUTH_HELPERS, false) && !isProduction,
  razorpay: {
    keyId: nodeEnv === 'test' ? (process.env.TEST_RAZORPAY_KEY_ID ?? '') : (process.env.RAZORPAY_KEY_ID ?? ''),
    keySecret: nodeEnv === 'test' ? (process.env.TEST_RAZORPAY_KEY_SECRET ?? '') : (process.env.RAZORPAY_KEY_SECRET ?? ''),
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET ?? '',
    get configured() {
      return Boolean(this.keyId && this.keySecret);
    },
  },
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: int(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.EMAIL_FROM ?? 'DEAR HILLS <no-reply@pahadiroots.example>',
    supportEmail: process.env.SUPPORT_EMAIL ?? 'hello@pahadiroots.example',
    get configured() {
      return Boolean(this.host && this.user && this.pass);
    },
  },
  email: {
    resendApiKey: (process.env.RESEND_API_KEY ?? '').trim(),
    from: process.env.EMAIL_FROM ?? 'DEAR HILLS <no-reply@pahadiroots.example>',
    supportEmail: process.env.SUPPORT_EMAIL ?? 'hello@pahadiroots.example',
    adminNotificationEmail: (process.env.ADMIN_NOTIFICATION_EMAIL ?? process.env.SUPPORT_EMAIL ?? 'hello@pahadiroots.example').trim(),
    timeoutMs: int(process.env.EMAIL_TIMEOUT_MS, 10_000),
    maxAttempts: Math.max(1, Math.min(5, int(process.env.EMAIL_MAX_ATTEMPTS, 3))),
    get provider(): 'resend' | 'smtp' | 'none' {
      if (this.resendApiKey) return 'resend';
      if (env.smtp.configured) return 'smtp';
      return 'none';
    },
    get configured() {
      return this.provider !== 'none';
    },
    get fromIsPlaceholder() {
      return /@[^>]*\.example>?$/i.test(this.from) || this.supportEmail.endsWith('.example');
    },
  },
  shiprocket: {
    email: process.env.SHIPROCKET_EMAIL ?? '',
    password: process.env.SHIPROCKET_PASSWORD ?? '',
    pickupLocation: process.env.SHIPROCKET_PICKUP_LOCATION ?? '',
    webhookSecret: nodeEnv === 'test' ? (process.env.TEST_SHIPPING_WEBHOOK_SECRET ?? '') : (process.env.SHIPPING_WEBHOOK_SECRET ?? '').trim(),
    get configured() {
      return Boolean(this.email && this.password);
    },
  },
  sentryDsn: process.env.SENTRY_DSN ?? '',
  payoutEncryptionKey: (process.env.PAYOUT_ENCRYPTION_KEY ?? '').trim(),
  brand: {
    name: (process.env.BRAND_NAME ?? 'Dear Hills').trim() || 'Dear Hills',
    domain: (process.env.BRAND_DOMAIN ?? 'dearhills.in').trim() || 'dearhills.in',
  },
  features: {
    international: bool(process.env.FEATURE_INTERNATIONAL, false),
  },
  seo: {
    googleSiteVerification: (process.env.GOOGLE_SITE_VERIFICATION ?? '').trim(),
    sameAs: list(process.env.ORGANIZATION_SAME_AS),
    gaMeasurementId: (process.env.GA_MEASUREMENT_ID ?? process.env.VITE_GA_MEASUREMENT_ID ?? '').trim(),
    indexNowKey: (process.env.INDEXNOW_KEY ?? 'b7f4c9d2e8a14605b3c2d1e9f0a7b6c4').trim(),
  },
  mongodb: {
    uri: (process.env.MONGODB_URI ?? '').trim(),
    dbName: (process.env.MONGODB_DB_NAME ?? 'dearhills').trim() || 'dearhills',
    syncIntervalMs: Math.max(15_000, int(process.env.MONGODB_SYNC_INTERVAL_MS, 60_000)),
    get configured() {
      return Boolean(this.uri);
    },
  },
  logLevel: process.env.LOG_LEVEL ?? 'info',
} as const;

export function assertProductionConfig(): string[] {
  const problems: string[] = [];
  if (env.isProduction) {
    // Password hashing uses the native argon2Sync API (Node >= 24.7.0). A host
    // running an older runtime fails every sign-in with a 500 while health checks
    // stay green, so refuse to start instead of shipping a broken login.
    if (typeof crypto.argon2Sync !== 'function') {
      problems.push(
        `CRITICAL: crypto.argon2Sync is unavailable on Node ${process.versions.node} — password sign-in would fail. Node >= 24.7.0 is required.`,
      );
    }
    if (env.allowDevPayments || env.simulatedCheckoutEnabled || bool(process.env.SIMULATED_CHECKOUT_ENABLED, false)) {
      problems.push('CRITICAL: SIMULATED_CHECKOUT_ENABLED and ALLOW_DEV_PAYMENTS must never be enabled in production.');
    }
    if (env.allowDevAuthHelpers) problems.push('CRITICAL: ALLOW_DEV_AUTH_HELPERS must never be enabled in production.');
    if (!env.appUrl.startsWith('https://')) problems.push('CRITICAL: APP_URL must be an https:// URL in production.');
    if (!env.razorpay.configured) problems.push('Razorpay keys are not configured — live checkout is disabled and orders remain pending payment.');
    if (!env.razorpay.webhookSecret) problems.push('RAZORPAY_WEBHOOK_SECRET is not configured — payment captures will not be verified by webhook.');
    if (!env.shiprocket.webhookSecret) {
      problems.push('SHIPPING_WEBHOOK_SECRET is not configured — courier webhooks are rejected in production.');
    }
    if (!env.email.configured) {
      problems.push('No transactional email provider is configured — Resend (RESEND_API_KEY) or SMTP is required for order email.');
    } else if (env.email.fromIsPlaceholder) {
      problems.push('EMAIL_FROM/SUPPORT_EMAIL still use placeholder .example addresses.');
    }
    if (!fs.existsSync(env.databasePath)) problems.push('Database file does not exist; run migrations/seed before starting.');
    if (!env.googleClientId) problems.push('GOOGLE_CLIENT_ID is not configured — Google sign-in will be hidden.');
    if (env.googleClientId && !env.googleClientId.endsWith('.apps.googleusercontent.com')) {
      problems.push('GOOGLE_CLIENT_ID does not look like a Google Web Client ID.');
    }
    if (env.sessionIdleDays < 1 || env.sessionIdleDays > env.sessionDays) {
      problems.push('CRITICAL: SESSION_IDLE_DAYS must be between 1 and SESSION_DAYS.');
    }
    if (!bool(process.env.ADMIN_REQUIRE_MFA, true)) {
      problems.push('CRITICAL: ADMIN_REQUIRE_MFA must not be disabled in production.');
    }
    if (env.sessionSameSite === 'none' && !env.appUrl.startsWith('https://')) {
      problems.push('CRITICAL: SESSION_COOKIE_SAMESITE=none requires APP_URL to use https://.');
    }
    for (const origin of env.allowedOrigins) {
      if (!origin.startsWith('https://')) {
        problems.push(`CRITICAL: ALLOWED_ORIGINS entry must use https:// in production: ${origin}`);
      }
    }
    if (!env.trustProxy) {
      problems.push('TRUST_PROXY is disabled — rate limits and secure-cookie detection may see the proxy IP.');
    }
    if (!env.email.adminNotificationEmail || env.email.adminNotificationEmail.endsWith('.example')) {
      problems.push('ADMIN_NOTIFICATION_EMAIL is not configured with a real monitored inbox.');
    }
    if (!env.payoutEncryptionKey) {
      problems.push('PAYOUT_ENCRYPTION_KEY is not configured — seller bank details are stored without application-layer encryption.');
    }
  }
  return problems;
}

export function criticalProductionIssues(issues = assertProductionConfig()): string[] {
  return issues.filter((issue) => issue.startsWith('CRITICAL:'));
}
