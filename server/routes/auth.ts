import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../env.js';
import { execute, queryOne, tx, type Db } from '../db.js';
import {
  clearAdminSessionCookie,
  clearSessionCookie,
  createSession,
  destroySession,
  adminSessionToken,
  getSessionUser,
  hasUsablePassword,
  hashPassword,
  loadSessionUser,
  NO_PASSWORD_MARKER,
  normalizeEmail,
  requireAuth,
  rotateSession,
  sessionToken,
  setAdminSessionCookie,
  setSessionCookie,
  sha256,
  verifyPassword,
} from '../lib/auth.js';
import { PasswordService } from '../core/security/PasswordService.js';
import { MfaService } from '../core/security/MfaService.js';
import { verifyGoogleIdToken as verifyGoogleIdTokenWithGoogle, type GoogleProfile } from '../lib/google.js';
import { audit } from '../lib/audit.js';
import { parse, unauthorized, badRequest, conflict, forbidden, AppError } from '../lib/http.js';
import { newId, randomToken } from '../lib/ids.js';
import { ensureCart, CART_COOKIE, setCartCookie } from '../lib/cart.js';
import { escapeHtml, notify } from '../lib/email.js';
import { isSafeInternalPath } from '../../shared/urls.js';

const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.').max(254);
const passwordSchema = z
  .string()
  .min(10, 'Use at least 10 characters.')
  .max(200, 'That password is too long.')
  .refine((value) => /[a-zA-Z]/.test(value) && /[0-9]/.test(value), 'Include at least one letter and one number.');

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name.').max(120),
  email: emailSchema,
  password: passwordSchema,
  marketingConsent: z.boolean().optional().default(false),
  acceptedTerms: z.literal(true, { message: 'Please accept the terms to create an account.' }),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(200),
});

const googleSchema = z.object({
  credential: z.string().min(20, 'Google did not return a usable credential.').max(8192),
});

const googleLinkSchema = z.object({
  linkToken: z.string().min(20, 'Start Google sign-in again.').max(200),
  password: z.string().min(1, 'Enter your account password.').max(200),
  challengeToken: z.string().min(20).max(200).optional(),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.').optional(),
});

const LINK_CHALLENGE_MINUTES = 10;
const MFA_CHALLENGE_MINUTES = 10;
const MFA_MAX_ATTEMPTS = 5;
const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCKOUT_MS = 15 * 60_000;
const unknownEmailFailures = new Map<string, { count: number; lockedUntil: number }>();

export function clearUnknownLoginLockouts(): void {
  unknownEmailFailures.clear();
}

// A real scrypt comparison runs even when the email is unknown, so response
// timing does not reveal whether an account exists.
const DUMMY_PASSWORD_HASH = hashPassword('not-a-real-account-password-0');

interface AuthUserRow {
  id: string;
  email: string;
  password_hash: string;
  is_disabled: number;
  email_verified: number;
  full_name: string;
  mfa_secret?: string | null;
  mfa_enabled_at?: string | null;
  failed_login_attempts?: number;
  locked_until?: string | null;
}

interface MfaChallengeRow {
  id: string;
  user_id: string;
  attempts: number;
  expires_at: string;
}

interface IdentityRow {
  id: string;
  user_id: string;
  provider_user_id: string;
}

interface LinkChallengeRow {
  provider_user_id: string;
  provider_email: string;
  email_verified: number;
  display_name: string | null;
  avatar_url: string | null;
}

export interface AuthRouterDeps {
  /** Injected so the verification boundary can be tested without network calls. */
  verifyGoogleIdToken: (credential: string) => Promise<GoogleProfile>;
  /** Mirrors the application setting so /api/auth/mfa reflects mandatory admin 2FA policy. */
  requireAdminMfa: boolean;
}

function findUserByEmail(db: Db, email: string): AuthUserRow | undefined {
  return queryOne<AuthUserRow>(
    db,
    `SELECT u.id, u.email, u.password_hash, u.is_disabled, u.email_verified,
            u.mfa_secret, u.mfa_enabled_at, u.failed_login_attempts, u.locked_until,
            COALESCE(p.full_name, '') AS full_name
       FROM users u LEFT JOIN profiles p ON p.id = u.id
      WHERE u.email = ?`,
    email,
  );
}

function findIdentity(db: Db, providerUserId: string): IdentityRow | undefined {
  return queryOne<IdentityRow>(
    db,
    "SELECT id, user_id, provider_user_id FROM auth_identities WHERE provider = 'google' AND provider_user_id = ?",
    providerUserId,
  );
}

function issueLinkChallenge(db: Db, profile: GoogleProfile): string {
  const token = randomToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + LINK_CHALLENGE_MINUTES * 60_000).toISOString();
  execute(db, 'DELETE FROM auth_link_challenges WHERE expires_at <= ? OR used_at IS NOT NULL', now.toISOString());
  execute(
    db,
    "DELETE FROM auth_link_challenges WHERE provider = 'google' AND provider_user_id = ? AND used_at IS NULL",
    profile.sub,
  );
  execute(
    db,
    `INSERT INTO auth_link_challenges
       (token_hash, provider, provider_user_id, provider_email, email_verified, display_name, avatar_url, expires_at)
     VALUES (?, 'google', ?, ?, ?, ?, ?, ?)`,
    sha256(token),
    profile.sub,
    profile.email,
    profile.emailVerified ? 1 : 0,
    profile.name,
    profile.picture,
    expiresAt,
  );
  return token;
}

function recordGoogleIdentity(db: Db, userId: string, profile: GoogleProfile): void {
  const now = new Date().toISOString();
  execute(
    db,
    `INSERT INTO auth_identities
       (id, user_id, provider, provider_user_id, provider_email, email_verified, display_name, avatar_url, last_sign_in_at)
     VALUES (?, ?, 'google', ?, ?, ?, ?, ?, ?)`,
    newId('aid_'),
    userId,
    profile.sub,
    profile.email,
    profile.emailVerified ? 1 : 0,
    profile.name,
    profile.picture,
    now,
  );
}

function touchGoogleIdentity(db: Db, userId: string, profile: GoogleProfile): void {
  execute(
    db,
    `UPDATE auth_identities
        SET provider_email = ?, email_verified = ?, display_name = ?, avatar_url = ?,
            last_sign_in_at = ?, updated_at = ?
      WHERE provider = 'google' AND user_id = ?`,
    profile.email,
    profile.emailVerified ? 1 : 0,
    profile.name,
    profile.picture,
    new Date().toISOString(),
    new Date().toISOString(),
    userId,
  );
}

function attachCart(db: Db, req: Request, res: Response, userId: string): void {
  const cart = ensureCart(db, userId, (req.cookies as Record<string, string> | undefined)?.[CART_COOKIE] ?? null);
  setCartCookie(res, cart.token, req);
}

function signInResponse(
  db: Db,
  req: Request,
  res: Response,
  userId: string,
  options: { mfaVerifiedAt?: string | null } = {},
) {
  rotateSession(db, req, res, userId, options);
  attachCart(db, req, res, userId);
  return { ok: true, user: getSessionUser(db, userId) };
}

function disabledError() {
  return forbidden('This account is disabled. Contact support if you believe this is a mistake.');
}

function mfaEnabled(user: { mfa_secret?: string | null; mfa_enabled_at?: string | null }): boolean {
  return Boolean(user.mfa_secret && user.mfa_enabled_at);
}

/**
 * Creates a single-use challenge after the password (or a linked Google
 * identity) has been verified. The raw token goes to the client; only its hash
 * is stored. Any earlier unused challenge for the user is revoked.
 */
function issueMfaChallenge(db: Db, userId: string): { challengeToken: string; expiresAt: string } {
  const token = randomToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + MFA_CHALLENGE_MINUTES * 60_000).toISOString();
  execute(db, 'DELETE FROM mfa_challenges WHERE expires_at <= ? OR used_at IS NOT NULL', now.toISOString());
  execute(db, 'DELETE FROM mfa_challenges WHERE user_id = ? AND used_at IS NULL', userId);
  execute(
    db,
    `INSERT INTO mfa_challenges (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)`,
    newId('mfc_'),
    userId,
    sha256(token),
    expiresAt,
  );
  return { challengeToken: token, expiresAt };
}

function mfaRequiredResponse(db: Db, userId: string) {
  return {
    ok: false,
    mfaRequired: true,
    ...issueMfaChallenge(db, userId),
    message: 'Enter the 6-digit code from your authenticator app to finish signing in.',
  };
}

function authLimiter(max: number) {
  return rateLimit({
    windowMs: 15 * 60_000,
    limit: env.isTest ? 1000 : max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'rate_limited', message: 'Too many attempts. Please wait and try again.' } },
  });
}

export async function issueVerification(
  db: Db,
  user: { id: string; email: string; fullName: string },
  options: { isResend?: boolean; targetEmail?: string | null } = {},
): Promise<string | null> {
  const token = randomToken(32);
  const tokenHash = sha256(token);
  const destinationEmail = options.targetEmail ? normalizeEmail(options.targetEmail) : normalizeEmail(user.email);
  execute(
    db,
    `INSERT INTO email_verification_tokens (token_hash, user_id, target_email, expires_at) VALUES (?, ?, ?, ?)`,
    tokenHash,
    user.id,
    options.targetEmail ? destinationEmail : null,
    new Date(Date.now() + 24 * 3600_000).toISOString(),
  );
  const link = `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`;
  const dedupeKey = options.targetEmail
    ? `verify-change:${user.id}:${tokenHash.slice(0, 12)}`
    : options.isResend
      ? `verify:${user.id}:resend:${tokenHash.slice(0, 12)}`
      : `verify:${user.id}:${new Date().toISOString().slice(0, 10)}`;
  await notify(db, {
    userId: user.id,
    email: destinationEmail,
    type: options.targetEmail ? 'verify_email_change' : 'verify_email',
    subject: options.targetEmail ? 'Confirm your new DEAR HILLS email address' : 'Confirm your DEAR HILLS account',
    body: `<p>Hello ${escapeHtml(user.fullName || 'there')},</p><p>${
      options.targetEmail
        ? `Please confirm that you want to change your Dear Hills account email to <strong>${escapeHtml(destinationEmail)}</strong>.`
        : 'Please confirm your email address to finish setting up your account.'
    }</p>
      <p><a href="${link}" style="display:inline-block;background:#243D32;color:#F7F3EB;padding:12px 20px;text-decoration:none">Confirm email</a></p>
      <p style="font-size:13px;color:#6B6F68">If you did not request this change, you can ignore this message.</p>`,
    dedupeKey,
  });
  return env.allowDevAuthHelpers && !env.email.configured ? link : null;
}

export function authRouter(db: Db, deps: Partial<AuthRouterDeps> = {}): Router {
  const router = Router();
  const verifyGoogle = deps.verifyGoogleIdToken ?? verifyGoogleIdTokenWithGoogle;
  const requireAdminMfa = deps.requireAdminMfa ?? env.requireAdminMfa;

  router.post('/register', authLimiter(20), async (req, res) => {
    const input = parse(registerSchema, req.body);
    const email = normalizeEmail(input.email);
    const existing = queryOne<{ id: string }>(db, 'SELECT id FROM users WHERE email = ?', email);
    if (existing) {
      throw conflict('An account with that email already exists. Sign in or reset your password.', 'email_in_use');
    }
    const userId = newId('usr_');
    tx(db, () => {
      execute(db, 'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)', userId, email, hashPassword(input.password));
      execute(
        db,
        'INSERT INTO profiles (id, full_name, marketing_consent) VALUES (?, ?, ?)',
        userId,
        input.fullName.trim(),
        input.marketingConsent ? 1 : 0,
      );
      execute(db, "INSERT INTO user_roles (user_id, role) VALUES (?, 'customer')", userId);
    });
    if (input.marketingConsent) {
      execute(
        db,
        `INSERT INTO newsletter_subscribers (id, email, consent_at, source) VALUES (?, ?, ?, 'registration')
         ON CONFLICT(email) DO UPDATE SET consent_at = excluded.consent_at, unsubscribed_at = NULL`,
        newId('nws_'),
        email,
        new Date().toISOString(),
      );
    }

    const token = createSession(db, userId, { scope: 'standard' });
    setSessionCookie(req, res, token);
    clearAdminSessionCookie(req, res);
    const cart = ensureCart(db, userId, (req.cookies as Record<string, string> | undefined)?.[CART_COOKIE] ?? null);
    setCartCookie(res, cart.token, req);
    const devVerifyUrl = await issueVerification(db, { id: userId, email, fullName: input.fullName });
    audit(db, { id: userId, email }, 'auth.register', 'user', userId);
    res.status(201).json({
      user: getSessionUser(db, userId),
      devVerifyUrl,
    });
  });

  router.get('/me', (req, res) => {
    res.json({ user: req.user ?? null });
  });

  router.post('/login', authLimiter(10), (req, res) => {
    const input = parse(loginSchema.strict(), req.body);
    const email = normalizeEmail(input.email);
    const nowMs = Date.now();
    const user = findUserByEmail(db, email);

    const lockedUntilMs = user?.locked_until ? Date.parse(user.locked_until) : 0;
    const unknownState = unknownEmailFailures.get(email);
    if ((Number.isFinite(lockedUntilMs) && lockedUntilMs > nowMs) || (unknownState && unknownState.lockedUntil > nowMs)) {
      throw new AppError(
        429,
        'account_locked',
        'Too many failed sign-in attempts. Please wait 15 minutes and try again.',
      );
    }

    // Provider-only accounts have no usable password; compare against a dummy
    // hash so their response timing matches an unknown email.
    const storedHash = user && hasUsablePassword(user.password_hash) ? user.password_hash : DUMMY_PASSWORD_HASH;
    const valid = verifyPassword(input.password, storedHash) && Boolean(user && hasUsablePassword(user.password_hash));
    if (!user || !valid) {
      if (user) {
        const previousAttempts =
          user.locked_until && Date.parse(user.locked_until) <= nowMs ? 0 : (user.failed_login_attempts ?? 0);
        const nextAttempts = previousAttempts + 1;
        const lockUntil = nextAttempts >= LOGIN_MAX_FAILURES ? new Date(nowMs + LOGIN_LOCKOUT_MS).toISOString() : null;
        execute(
          db,
          'UPDATE users SET failed_login_attempts = ?, locked_until = ? WHERE id = ?',
          nextAttempts,
          lockUntil,
          user.id,
        );
        audit(db, { id: user.id, email: user.email }, 'auth.signin.failed', 'user', user.id, null, {
          attempts: nextAttempts,
          locked: Boolean(lockUntil),
        });
      } else {
        const prev = unknownState && unknownState.lockedUntil <= nowMs ? { count: 0, lockedUntil: 0 } : (unknownState ?? { count: 0, lockedUntil: 0 });
        const nextCount = prev.count + 1;
        unknownEmailFailures.set(email, {
          count: nextCount,
          lockedUntil: nextCount >= LOGIN_MAX_FAILURES ? nowMs + LOGIN_LOCKOUT_MS : 0,
        });
        audit(db, null, 'auth.signin.failed', 'user', email);
      }
      throw unauthorized('That email and password combination is not recognised.');
    }
    if (user.is_disabled) {
      audit(db, { id: user.id, email: user.email }, 'auth.signin.disabled', 'user', user.id);
      throw disabledError();
    }
    if ((user.failed_login_attempts ?? 0) > 0 || user.locked_until) {
      execute(db, 'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?', user.id);
    }
    unknownEmailFailures.delete(email);
    if (PasswordService.needsRehash(user.password_hash)) {
      const upgradedHash = PasswordService.hash(input.password);
      execute(db, 'UPDATE users SET password_hash = ? WHERE id = ?', upgradedHash, user.id);
    }
    if (mfaEnabled(user)) {
      res.json(mfaRequiredResponse(db, user.id));
      return;
    }
    const body = signInResponse(db, req, res, user.id);
    audit(db, { id: user.id, email: user.email }, 'auth.signin', 'user', user.id);
    res.json(body);
  });

  router.post('/logout', (req, res) => {
    if (req.user) {
      audit(db, req.user, 'auth.signout', 'user', req.user.id);
    }
    // Clear both customer and isolated admin sessions even if already expired.
    destroySession(db, sessionToken(req));
    destroySession(db, adminSessionToken(req));
    clearSessionCookie(req, res);
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
  });

  /**
   * Second step of a TOTP sign-in. The challenge proves the first factor was
   * accepted; the code proves possession of the enrolled authenticator. A
   * challenge is single-use, expires after ten minutes and allows five attempts.
   */
  router.post('/mfa/verify', authLimiter(15), (req, res) => {
    const input = parse(
      z.object({
        challengeToken: z.string().min(20, 'Start signing in again.').max(200),
        code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.'),
      }),
      req.body,
    );
    const now = new Date().toISOString();
    const challenge = queryOne<MfaChallengeRow>(
      db,
      `SELECT id, user_id, attempts, expires_at FROM mfa_challenges
        WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
      sha256(input.challengeToken),
      now,
    );
    if (!challenge) {
      throw unauthorized('That verification request has expired. Sign in again.');
    }
    if (challenge.attempts >= MFA_MAX_ATTEMPTS) {
      execute(db, 'DELETE FROM mfa_challenges WHERE id = ?', challenge.id);
      throw unauthorized('Too many incorrect codes. Sign in again to start over.');
    }

    const user = queryOne<AuthUserRow>(
      db,
      `SELECT u.id, u.email, u.password_hash, u.is_disabled, u.email_verified,
              u.mfa_secret, u.mfa_enabled_at, COALESCE(p.full_name, '') AS full_name
         FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?`,
      challenge.user_id,
    );
    if (!user || user.is_disabled) {
      execute(db, 'DELETE FROM mfa_challenges WHERE id = ?', challenge.id);
      throw unauthorized();
    }
    if (!user.mfa_secret || !MfaService.verifyToken(user.mfa_secret, input.code)) {
      execute(db, 'UPDATE mfa_challenges SET attempts = attempts + 1 WHERE id = ?', challenge.id);
      throw unauthorized('That code is not correct.');
    }

    const body = tx(db, () => {
      execute(db, 'UPDATE mfa_challenges SET used_at = ? WHERE id = ?', now, challenge.id);
      execute(db, 'DELETE FROM mfa_challenges WHERE user_id = ? AND used_at IS NULL', user.id);
      return signInResponse(db, req, res, user.id, { mfaVerifiedAt: now });
    });
    audit(db, { id: user.id, email: user.email }, 'auth.mfa.signin', 'user', user.id);
    res.json(body);
  });

  router.post('/mfa/step-up', authLimiter(10), requireAuth, (req, res) => {
    const input = parse(
      z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.') }).strict(),
      req.body,
    );
    const user = queryOne<{ mfa_secret: string | null; mfa_enabled_at: string | null }>(
      db,
      'SELECT mfa_secret, mfa_enabled_at FROM users WHERE id = ?',
      req.user!.id,
    );
    if (!user?.mfa_secret || !user.mfa_enabled_at) {
      throw badRequest('Two-step verification is not enabled on this account.');
    }
    if (!MfaService.verifyToken(user.mfa_secret, input.code)) {
      throw unauthorized('That code is not correct.');
    }
    const now = new Date().toISOString();
    const stdToken = sessionToken(req);
    const admToken = adminSessionToken(req);
    if (stdToken) execute(db, 'UPDATE sessions SET mfa_verified_at = ? WHERE token_hash = ?', now, sha256(stdToken));
    if (admToken) execute(db, 'UPDATE sessions SET mfa_verified_at = ? WHERE token_hash = ?', now, sha256(admToken));
    audit(db, req.user!, 'auth.mfa.step_up', 'user', req.user!.id);
    res.json({ ok: true, stepUpActive: true, validMinutes: env.adminStepUpMinutes });
  });

  router.get('/mfa', requireAuth, (req, res) => {
    const user = queryOne<{ mfa_secret: string | null; mfa_enabled_at: string | null }>(
      db,
      'SELECT mfa_secret, mfa_enabled_at FROM users WHERE id = ?',
      req.user!.id,
    );
    const enabled = mfaEnabled(user ?? {});
    const isAdmin = req.user!.roles.includes('admin');
    const adminUser = isAdmin ? loadSessionUser(db, adminSessionToken(req), 'admin') : null;
    const adminSessionActive = Boolean(adminUser);
    res.json({
      enabled,
      pending: Boolean(user?.mfa_secret && !user.mfa_enabled_at),
      enrolledAt: user?.mfa_enabled_at ?? null,
      recommendedForRole: isAdmin,
      required: requireAdminMfa && isAdmin,
      adminSessionActive,
      stepUpActive: Boolean(adminUser?.adminStepUpActive),
    });
  });

  /**
   * Starts enrolment but does not switch enforcement on. The secret stays
   * pending until `/mfa/confirm` proves the authenticator can produce a code.
   */
  router.post('/mfa/enrol', authLimiter(10), requireAuth, (req, res) => {
    const user = queryOne<{ email: string; mfa_secret: string | null; mfa_enabled_at: string | null }>(
      db,
      'SELECT email, mfa_secret, mfa_enabled_at FROM users WHERE id = ?',
      req.user!.id,
    );
    if (!user) throw unauthorized();
    if (mfaEnabled(user)) {
      throw conflict('Two-step verification is already enabled. Disable it before enrolling a new authenticator.');
    }
    const secret = MfaService.generateSecret();
    execute(
      db,
      'UPDATE users SET mfa_secret = ?, mfa_enabled_at = NULL, updated_at = ? WHERE id = ?',
      secret,
      new Date().toISOString(),
      req.user!.id,
    );
    audit(db, req.user!, 'auth.mfa.enrol_started', 'user', req.user!.id);
    res.status(201).json({
      secret,
      otpauthUri: MfaService.getOtpAuthUri(user.email, secret, 'Dear Hills'),
      message: 'Add this secret to an authenticator app, then confirm with a 6-digit code.',
    });
  });

  router.post('/mfa/confirm', authLimiter(10), requireAuth, (req, res) => {
    const input = parse(z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.') }), req.body);
    const user = queryOne<{ mfa_secret: string | null; mfa_enabled_at: string | null }>(
      db,
      'SELECT mfa_secret, mfa_enabled_at FROM users WHERE id = ?',
      req.user!.id,
    );
    if (!user?.mfa_secret) {
      throw badRequest('Start enrolment first so an authenticator secret exists.');
    }
    if (mfaEnabled(user)) {
      throw conflict('Two-step verification is already enabled.');
    }
    if (!MfaService.verifyToken(user.mfa_secret, input.code)) {
      throw badRequest('That code is not correct. Check the authenticator clock and try again.');
    }
    const now = new Date().toISOString();
    execute(
      db,
      'UPDATE users SET mfa_enabled_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      req.user!.id,
    );
    const stdToken = sessionToken(req);
    const admToken = adminSessionToken(req);
    if (stdToken) execute(db, 'UPDATE sessions SET mfa_verified_at = ? WHERE token_hash = ?', now, sha256(stdToken));
    if (admToken) execute(db, 'UPDATE sessions SET mfa_verified_at = ? WHERE token_hash = ?', now, sha256(admToken));
    audit(db, req.user!, 'auth.mfa.enabled', 'user', req.user!.id);
    res.json({ ok: true, enabled: true, message: 'Two-step verification is now required at sign-in.' });
  });

  router.post('/mfa/disable', authLimiter(10), requireAuth, (req, res) => {
    const input = parse(
      z.object({
        code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code.'),
        password: z.string().max(200).optional(),
      }),
      req.body,
    );
    const user = queryOne<{ password_hash: string; mfa_secret: string | null; mfa_enabled_at: string | null }>(
      db,
      'SELECT password_hash, mfa_secret, mfa_enabled_at FROM users WHERE id = ?',
      req.user!.id,
    );
    if (!user || !mfaEnabled(user) || !user.mfa_secret) {
      throw badRequest('Two-step verification is not enabled.');
    }
    if (hasUsablePassword(user.password_hash)) {
      if (!input.password || !verifyPassword(input.password, user.password_hash)) {
        throw unauthorized('Enter your current password to disable two-step verification.');
      }
    }
    if (!MfaService.verifyToken(user.mfa_secret, input.code)) {
      throw unauthorized('That code is not correct.');
    }
    tx(db, () => {
      execute(
        db,
        'UPDATE users SET mfa_secret = NULL, mfa_enabled_at = NULL, updated_at = ? WHERE id = ?',
        new Date().toISOString(),
        req.user!.id,
      );
      execute(db, 'DELETE FROM mfa_challenges WHERE user_id = ?', req.user!.id);
    });
    audit(db, req.user!, 'auth.mfa.disabled', 'user', req.user!.id);
    res.json({ ok: true, enabled: false, message: 'Two-step verification disabled.' });
  });

  /**
   * Google Identity Services sign-in.
   *
   * The credential is a signed ID token verified server-side. A matching
   * provider subject logs the user in. A matching email with no linked subject
   * does NOT merge accounts: it returns a short-lived challenge and the client
   * must prove ownership of the existing password before linking.
   */
  router.post('/google', authLimiter(20), async (req, res) => {
    const input = parse(googleSchema, req.body);
    const profile = await verifyGoogle(input.credential);

    const identity = findIdentity(db, profile.sub);
    if (identity) {
      const user = queryOne<AuthUserRow>(
        db,
        `SELECT u.id, u.email, u.password_hash, u.is_disabled, u.email_verified,
                u.mfa_secret, u.mfa_enabled_at,
                COALESCE(p.full_name, '') AS full_name
           FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?`,
        identity.user_id,
      );
      if (!user) throw unauthorized();
      if (user.is_disabled) throw disabledError();
      if (mfaEnabled(user)) {
        res.json(mfaRequiredResponse(db, user.id));
        return;
      }
      touchGoogleIdentity(db, user.id, profile);
      const body = signInResponse(db, req, res, user.id);
      audit(db, { id: user.id, email: user.email }, 'auth.google.signin', 'user', user.id);
      res.json(body);
      return;
    }

    const existing = findUserByEmail(db, profile.email);
    if (existing) {
      const linkToken = issueLinkChallenge(db, profile);
      res.json({
        ok: false,
        linkingRequired: true,
        linkToken,
        email: profile.email,
        message: 'An account already uses this email address. Confirm your existing password to link Google sign-in.',
      });
      return;
    }

    const userId = newId('usr_');
    const fullName = profile.name || profile.email.split('@')[0];
    let token: string;
    try {
      token = tx(db, () => {
        execute(
          db,
          'INSERT INTO users (id, email, password_hash, email_verified) VALUES (?, ?, ?, ?)',
          userId,
          profile.email,
          NO_PASSWORD_MARKER,
          profile.emailVerified ? 1 : 0,
        );
        execute(db, 'INSERT INTO profiles (id, full_name) VALUES (?, ?)', userId, fullName.slice(0, 120));
        execute(db, "INSERT INTO user_roles (user_id, role) VALUES (?, 'customer')", userId);
        recordGoogleIdentity(db, userId, profile);
        return createSession(db, userId, {
          userAgent: req.get('user-agent') ?? null,
          ipAddress: req.ip,
        });
      });
    } catch (error) {
      // Concurrent first sign-ins can race on the email or subject uniqueness.
      // Re-read the winner and issue a session for the same user.
      const raced = findIdentity(db, profile.sub);
      if (raced) {
        const racedUser = queryOne<AuthUserRow>(
          db,
          `SELECT u.id, u.email, u.password_hash, u.is_disabled, u.email_verified,
                  u.mfa_secret, u.mfa_enabled_at,
                  COALESCE(p.full_name, '') AS full_name
             FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?`,
          raced.user_id,
        );
        if (!racedUser) throw error;
        if (racedUser.is_disabled) throw disabledError();
        if (mfaEnabled(racedUser)) {
          res.json(mfaRequiredResponse(db, racedUser.id));
          return;
        }
        const body = signInResponse(db, req, res, racedUser.id);
        res.json(body);
        return;
      }
      const racedUser = findUserByEmail(db, profile.email);
      if (racedUser) {
        const linkToken = issueLinkChallenge(db, profile);
        res.json({
          ok: false,
          linkingRequired: true,
          linkToken,
          email: profile.email,
          message: 'An account already uses this email address. Confirm your existing password to link Google sign-in.',
        });
        return;
      }
      throw error;
    }

    destroySession(db, sessionToken(req));
    setSessionCookie(req, res, token);
    attachCart(db, req, res, userId);
    audit(db, { id: userId, email: profile.email }, 'auth.google.register', 'user', userId);
    res.status(201).json({ ok: true, user: getSessionUser(db, userId), linkingRequired: false });
  });

  /** Complete explicit linking by proving ownership of the existing password. */
  router.post('/google/link', authLimiter(10), (req, res) => {
    const input = parse(googleLinkSchema, req.body);
    const now = new Date().toISOString();
    const challenge = queryOne<LinkChallengeRow>(
      db,
      `SELECT provider_user_id, provider_email, email_verified, display_name, avatar_url
         FROM auth_link_challenges
        WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`,
      sha256(input.linkToken),
      now,
    );
    if (!challenge) {
      throw badRequest('That linking request has expired. Start Google sign-in again.');
    }

    const user = findUserByEmail(db, challenge.provider_email);
    if (!user || user.is_disabled) {
      throw badRequest('That linking request is no longer valid. Start again.');
    }
    if (!verifyPassword(input.password, user.password_hash)) {
      throw unauthorized('That password is not correct. Linking was not completed.');
    }

    const linkedSubject = findIdentity(db, challenge.provider_user_id);
    if (linkedSubject && linkedSubject.user_id !== user.id) {
      throw conflict('That Google account is already linked to a different account.', 'google_already_linked');
    }
    const linkedUser = queryOne<{ id: string }>(
      db,
      "SELECT id FROM auth_identities WHERE provider = 'google' AND user_id = ?",
      user.id,
    );
    if (linkedUser) {
      throw conflict('A different Google account is already linked to this account.', 'google_account_has_identity');
    }

    const profile: GoogleProfile = {
      sub: challenge.provider_user_id,
      email: challenge.provider_email,
      emailVerified: challenge.email_verified === 1,
      name: challenge.display_name,
      picture: challenge.avatar_url,
    };
    let verifiedChallengeId: string | null = null;
    if (mfaEnabled(user)) {
      if (!input.challengeToken || !input.code) {
        res.json({
          ...mfaRequiredResponse(db, user.id),
          linkingRequired: true,
          linkToken: input.linkToken,
        });
        return;
      }
      const mfaChallenge = queryOne<MfaChallengeRow>(
        db,
        `SELECT id, user_id, attempts, expires_at FROM mfa_challenges
          WHERE token_hash = ? AND user_id = ? AND used_at IS NULL AND expires_at > ?`,
        sha256(input.challengeToken),
        user.id,
        now,
      );
      if (!mfaChallenge) {
        throw unauthorized('That verification request has expired. Start Google sign-in again.');
      }
      if (mfaChallenge.attempts >= MFA_MAX_ATTEMPTS) {
        execute(db, 'DELETE FROM mfa_challenges WHERE id = ?', mfaChallenge.id);
        throw unauthorized('Too many incorrect codes. Start again.');
      }
      if (!user.mfa_secret || !MfaService.verifyToken(user.mfa_secret, input.code)) {
        execute(db, 'UPDATE mfa_challenges SET attempts = attempts + 1 WHERE id = ?', mfaChallenge.id);
        throw unauthorized('That code is not correct.');
      }
      verifiedChallengeId = mfaChallenge.id;
    }

    const token = tx(db, () => {
      execute(
        db,
        'UPDATE auth_link_challenges SET used_at = ? WHERE token_hash = ?',
        now,
        sha256(input.linkToken),
      );
      if (verifiedChallengeId) {
        execute(db, 'UPDATE mfa_challenges SET used_at = ? WHERE id = ?', now, verifiedChallengeId);
        execute(db, 'DELETE FROM mfa_challenges WHERE user_id = ? AND used_at IS NULL', user.id);
      }
      recordGoogleIdentity(db, user.id, profile);
      if (profile.emailVerified) {
        execute(
          db,
          'UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?',
          now,
          user.id,
        );
      }
      return createSession(db, user.id, {
        scope: 'standard',
        mfaVerifiedAt: verifiedChallengeId ? now : null,
      });
    });
    destroySession(db, sessionToken(req));
    destroySession(db, adminSessionToken(req));
    setSessionCookie(req, res, token);
    const isAdmin = Boolean(queryOne(db, "SELECT 1 FROM user_roles WHERE user_id = ? AND role = 'admin'", user.id));
    if (isAdmin) {
      setAdminSessionCookie(
        req,
        res,
        createSession(db, user.id, { scope: 'admin', mfaVerifiedAt: verifiedChallengeId ? now : null }),
      );
    } else {
      clearAdminSessionCookie(req, res);
    }
    attachCart(db, req, res, user.id);
    audit(db, { id: user.id, email: user.email }, 'auth.google.link', 'user', user.id);
    res.json({ ok: true, user: getSessionUser(db, user.id), linkingRequired: false });
  });

  /** Remove Google sign-in. A usable password must remain as a fallback. */
  router.post('/google/unlink', authLimiter(10), requireAuth, (req, res) => {
    const input = parse(z.object({ password: z.string().min(1).max(200) }), req.body);
    const user = queryOne<{ password_hash: string }>(db, 'SELECT password_hash FROM users WHERE id = ?', req.user!.id);
    if (!user || !hasUsablePassword(user.password_hash)) {
      throw badRequest('Set a password before removing Google sign-in, so you cannot lose access to the account.');
    }
    if (!verifyPassword(input.password, user.password_hash)) {
      throw unauthorized('That password is not correct.');
    }
    const identity = queryOne<{ id: string }>(
      db,
      "SELECT id FROM auth_identities WHERE provider = 'google' AND user_id = ?",
      req.user!.id,
    );
    if (!identity) throw badRequest('Google sign-in is not linked to this account.');
    execute(db, 'DELETE FROM auth_identities WHERE id = ?', identity.id);
    audit(db, { id: req.user!.id, email: req.user!.email }, 'auth.google.unlink', 'user', req.user!.id);
    res.json({ ok: true, user: getSessionUser(db, req.user!.id) });
  });

  router.post('/verify-email', authLimiter(20), (req, res) => {
    const input = parse(z.object({ token: z.string().min(20).max(200) }), req.body);
    const now = new Date().toISOString();
    const row = queryOne<{ user_id: string; target_email: string | null }>(
      db,
      'SELECT user_id, target_email FROM email_verification_tokens WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?',
      sha256(input.token),
      now,
    );
    if (!row) throw badRequest('That confirmation link is invalid or has expired. Request a new one.');
    if (row.target_email) {
      const taken = queryOne<{ id: string }>(
        db,
        'SELECT id FROM users WHERE email = ? AND id != ?',
        row.target_email,
        row.user_id,
      );
      if (taken) {
        throw conflict('That email address is already linked to another account.');
      }
      tx(db, () => {
        execute(db, 'UPDATE email_verification_tokens SET used_at = ? WHERE token_hash = ?', now, sha256(input.token));
        execute(
          db,
          'UPDATE users SET email = ?, pending_email = NULL, email_verified = 1, updated_at = ? WHERE id = ?',
          row.target_email!,
          now,
          row.user_id,
        );
        audit(db, { id: row.user_id, email: row.target_email! }, 'auth.email.changed', 'user', row.user_id);
      });
      res.json({ ok: true, emailChanged: true, email: row.target_email });
      return;
    }
    tx(db, () => {
      execute(db, 'UPDATE email_verification_tokens SET used_at = ? WHERE token_hash = ?', now, sha256(input.token));
      execute(db, 'UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?', now, row.user_id);
    });
    res.json({ ok: true, emailChanged: false });
  });

  router.post('/resend-verification', authLimiter(5), requireAuth, async (req, res) => {
    if (req.user!.emailVerified) {
      res.json({ ok: true, message: 'Your email is already confirmed.' });
      return;
    }
    const devVerifyUrl = await issueVerification(
      db,
      {
        id: req.user!.id,
        email: req.user!.email,
        fullName: req.user!.fullName,
      },
      { isResend: true },
    );
    res.json({ ok: true, devVerifyUrl });
  });

  const OTP_EXPIRY_MINUTES = 5;
  const OTP_COOLDOWN_SECONDS = 60;
  const OTP_MAX_ATTEMPTS = 5;
  const RESET_AUTH_MINUTES = 15;

  function hashOtp(userId: string, otp: string): string {
    return sha256(`recovery_otp:${userId}:${otp}`);
  }

  function recoveryError(code: string, message: string) {
    return new AppError(400, code, message);
  }

  router.post('/forgot-password', authLimiter(5), async (req, res) => {
    const input = parse(z.object({ email: emailSchema }), req.body);
    const email = normalizeEmail(input.email);
    const user = queryOne<{ id: string; email: string; full_name: string; is_disabled: number }>(
      db,
      `SELECT u.id, u.email, COALESCE(p.full_name, '') AS full_name, u.is_disabled FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.email = ?`,
      email,
    );
    let devOtp: string | null = null;
    let devResetUrl: string | null = null;

    if (user && !user.is_disabled) {
      const now = new Date();
      const nowIso = now.toISOString();

      // Check 60-second resend cooldown on active OTP
      const recent = queryOne<{ resend_available_at: string }>(
        db,
        `SELECT resend_available_at FROM auth_recovery_otps
          WHERE user_id = ? AND purpose = 'password_reset' AND consumed_at IS NULL AND resend_available_at > ?
          ORDER BY created_at DESC LIMIT 1`,
        user.id,
        nowIso,
      );
      if (recent) {
        throw recoveryError('cooldown_active', 'Please wait a moment before requesting another verification code.');
      }

      // Invalidate previous unconsumed OTPs for this account
      execute(
        db,
        `UPDATE auth_recovery_otps SET consumed_at = ? WHERE user_id = ? AND purpose = 'password_reset' AND consumed_at IS NULL`,
        nowIso,
        user.id,
      );

      // Generate cryptographically secure 6-digit OTP
      const otp = String(crypto.randomInt(100000, 1000000));
      const otpId = newId('otp_');
      const otpHash = hashOtp(user.id, otp);
      const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60_000).toISOString();
      const resendAt = new Date(now.getTime() + OTP_COOLDOWN_SECONDS * 1000).toISOString();

      execute(
        db,
        `INSERT INTO auth_recovery_otps
           (id, user_id, email, purpose, otp_hash, attempts, max_attempts, expires_at, resend_available_at)
         VALUES (?, ?, ?, 'password_reset', ?, 0, ?, ?, ?)`,
        otpId,
        user.id,
        user.email,
        otpHash,
        OTP_MAX_ATTEMPTS,
        expiresAt,
        resendAt,
      );

      // Backwards-compatible legacy reset link
      const legacyToken = randomToken(32);
      execute(
        db,
        'INSERT INTO password_reset_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
        sha256(legacyToken),
        user.id,
        new Date(now.getTime() + 3600_000).toISOString(),
      );
      const link = `${env.appUrl}/reset-password?token=${encodeURIComponent(legacyToken)}`;

      await notify(db, {
        userId: user.id,
        email: user.email,
        type: 'password_reset_otp',
        subject: `Your Dear Hills password reset code: ${otp}`,
        body: `<div style="font-family:sans-serif;max-width:540px;color:#243D32">
          <h2 style="font-size:22px;color:#243D32;margin-bottom:12px">Dear Hills Account Recovery</h2>
          <p>Hello ${escapeHtml(user.full_name || 'there')},</p>
          <p>We received a request to reset your password. Use the verification code below:</p>
          <div style="background:#F7F3EB;border:1px solid #D9D2C5;padding:16px;text-align:center;margin:20px 0">
            <span style="font-family:monospace;font-size:32px;font-weight:bold;letter-spacing:6px;color:#243D32">${otp}</span>
          </div>
          <p style="font-size:13px;color:#666">This verification code expires in <strong>5 minutes</strong>. If you did not make this request, you can safely ignore this email.</p>
        </div>`,
        dedupeKey: `otp:${user.id}:${nowIso.slice(0, 16)}`,
      });

      if (env.allowDevAuthHelpers || env.isTest) {
        devOtp = otp;
        if (!env.email.configured) devResetUrl = link;
      }
    }

    res.json({
      ok: true,
      message: 'If that email is registered, a 6-digit verification code has been sent.',
      ...(devOtp ? { devOtp } : {}),
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  });

  router.post('/verify-reset-otp', authLimiter(10), (req, res) => {
    const input = parse(
      z.object({
        email: emailSchema,
        otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
      }),
      req.body,
    );
    const email = normalizeEmail(input.email);
    const user = queryOne<{ id: string; email: string; is_disabled: number }>(
      db,
      'SELECT id, email, is_disabled FROM users WHERE email = ?',
      email,
    );
    if (!user || user.is_disabled) {
      throw recoveryError('otp_not_found', 'That verification code is invalid or has expired.');
    }

    const nowIso = new Date().toISOString();
    const record = queryOne<{
      id: string;
      user_id: string;
      otp_hash: string;
      attempts: number;
      max_attempts: number;
      expires_at: string;
      consumed_at: string | null;
    }>(
      db,
      `SELECT id, user_id, otp_hash, attempts, max_attempts, expires_at, consumed_at
         FROM auth_recovery_otps
        WHERE user_id = ? AND purpose = 'password_reset'
        ORDER BY created_at DESC LIMIT 1`,
      user.id,
    );

    if (!record) {
      throw recoveryError('otp_not_found', 'No verification code request was found for this account.');
    }

    if (record.consumed_at) {
      throw recoveryError('otp_consumed', 'That verification code has already been used. Please request a new code.');
    }

    if (record.expires_at <= nowIso) {
      throw recoveryError('otp_expired', 'That verification code has expired. Please request a new code.');
    }

    if (record.attempts >= record.max_attempts) {
      execute(db, 'UPDATE auth_recovery_otps SET consumed_at = ? WHERE id = ?', nowIso, record.id);
      throw recoveryError('too_many_attempts', 'Too many incorrect attempts. Please request a new code.');
    }

    const expectedHash = hashOtp(user.id, input.otp);
    const isMatch = crypto.timingSafeEqual(Buffer.from(record.otp_hash), Buffer.from(expectedHash));

    if (!isMatch) {
      const newAttempts = record.attempts + 1;
      execute(db, 'UPDATE auth_recovery_otps SET attempts = ? WHERE id = ?', newAttempts, record.id);
      const remaining = record.max_attempts - newAttempts;
      if (remaining <= 0) {
        execute(db, 'UPDATE auth_recovery_otps SET consumed_at = ? WHERE id = ?', nowIso, record.id);
        throw recoveryError('too_many_attempts', 'Too many incorrect attempts. Please request a new code.');
      }
      throw recoveryError('invalid_otp', `Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`);
    }

    // Atomic OTP consumption and issue of short-lived reset authorization
    const resetAuthorization = randomToken(32);
    const authExpiresAt = new Date(Date.now() + RESET_AUTH_MINUTES * 60_000).toISOString();

    tx(db, () => {
      execute(db, 'UPDATE auth_recovery_otps SET consumed_at = ? WHERE id = ?', nowIso, record.id);
      execute(
        db,
        `INSERT INTO auth_reset_authorizations (token_hash, user_id, purpose, expires_at)
         VALUES (?, ?, 'password_reset', ?)`,
        sha256(resetAuthorization),
        user.id,
        authExpiresAt,
      );
    });

    audit(db, { id: user.id, email: user.email }, 'auth.otp.verified', 'user', user.id);
    res.json({
      ok: true,
      message: 'Verification code confirmed.',
      resetAuthorization,
    });
  });

  router.post('/reset-password', authLimiter(10), async (req, res) => {
    const input = parse(
      z
        .object({
          resetAuthorization: z.string().min(20).max(200).optional(),
          token: z.string().min(20).max(200).optional(),
          password: passwordSchema,
          confirmPassword: z.string().optional(),
        })
        .refine((data) => data.resetAuthorization || data.token, {
          message: 'Reset authorization token is required.',
          path: ['resetAuthorization'],
        })
        .refine((data) => !data.confirmPassword || data.password === data.confirmPassword, {
          message: 'The two passwords do not match.',
          path: ['confirmPassword'],
        }),
      req.body,
    );

    const rawToken = input.resetAuthorization || input.token!;
    const tokenHash = sha256(rawToken);
    const nowIso = new Date().toISOString();

    const authRow = queryOne<{ user_id: string; used_at: string | null; expires_at: string }>(
      db,
      `SELECT user_id, used_at, expires_at FROM auth_reset_authorizations
        WHERE token_hash = ? AND purpose = 'password_reset'
        ORDER BY created_at DESC LIMIT 1`,
      tokenHash,
    );

    let userId: string | undefined;
    let isAuthTable = false;

    if (authRow) {
      if (authRow.used_at) {
        throw recoveryError('authorization_consumed', 'That reset authorization has already been used. Please restart recovery.');
      }
      if (authRow.expires_at <= nowIso) {
        throw recoveryError('authorization_expired', 'That reset authorization has expired. Please restart recovery.');
      }
      userId = authRow.user_id;
      isAuthTable = true;
    }

    if (!userId) {
      const legacyRow = queryOne<{ user_id: string; used_at: string | null; expires_at: string }>(
        db,
        'SELECT user_id, used_at, expires_at FROM password_reset_tokens WHERE token_hash = ? ORDER BY expires_at DESC LIMIT 1',
        tokenHash,
      );
      if (legacyRow) {
        if (legacyRow.used_at) {
          throw recoveryError('authorization_consumed', 'That reset link has already been used.');
        }
        if (legacyRow.expires_at <= nowIso) {
          throw recoveryError('authorization_expired', 'That reset link has expired.');
        }
        userId = legacyRow.user_id;
      }
    }

    if (!userId) {
      throw recoveryError('invalid_authorization', 'That reset authorization is invalid or has expired. Please restart recovery.');
    }

    tx(db, () => {
      execute(
        db,
        'UPDATE users SET password_hash = ?, password_changed_at = ?, updated_at = ? WHERE id = ?',
        hashPassword(input.password),
        nowIso,
        nowIso,
        userId,
      );
      if (isAuthTable) {
        execute(db, 'UPDATE auth_reset_authorizations SET used_at = ? WHERE token_hash = ?', nowIso, tokenHash);
      } else {
        execute(db, 'UPDATE password_reset_tokens SET used_at = ? WHERE token_hash = ?', nowIso, tokenHash);
      }
      // Invalidate all active sessions for this user
      execute(db, 'DELETE FROM sessions WHERE user_id = ?', userId);
    });

    const user = queryOne<{ email: string; full_name: string }>(
      db,
      `SELECT u.email, COALESCE(p.full_name, '') AS full_name FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?`,
      userId,
    );
    if (user) {
      await notify(db, {
        userId,
        email: user.email,
        type: 'password_changed',
        subject: 'Your Dear Hills password has been changed',
        body: `<p>Hello ${escapeHtml(user.full_name || 'there')},</p>
          <p>The password for your Dear Hills account was recently updated. All existing sessions were signed out for security.</p>
          <p>If you did not make this change, please contact our support team immediately.</p>`,
        dedupeKey: `pwd_changed:${userId}:${nowIso.slice(0, 13)}`,
      });
    }

    audit(db, { id: userId, email: user?.email ?? '' }, 'auth.password.reset', 'user', userId);
    res.json({ ok: true, message: 'Password updated. Sign in with your new password.' });
  });

  // Dev-only helper: never exposed in production and clearly labelled in the UI.
  router.get('/dev/last-reset-link', requireAuth, (req, res) => {
    if (!env.allowDevAuthHelpers) throw badRequest('Not available.');
    const row = queryOne<{ token_hash: string }>(
      db,
      'SELECT token_hash FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL ORDER BY created_at DESC LIMIT 1',
      req.user!.id,
    );
    res.json({
      devNote: 'Raw reset tokens are hashed; use the link shown when the request was made.',
      hasPendingToken: Boolean(row),
      tokenPreview: row ? `${crypto.createHash('sha1').update(row.token_hash).digest('hex').slice(0, 8)}…` : null,
    });
  });

  // Single-use, short-lived session handoff so native mobile sessions can open
  // authenticated web Razorpay checkout or account pages in an in-app browser.
  router.post('/browser-handoff', authLimiter(30), requireAuth, (req, res) => {
    const input = parse(
      z.object({
        targetPath: z.string().trim().min(1).max(300).default('/checkout'),
      }),
      req.body ?? {},
    );
    if (!isSafeInternalPath(input.targetPath)) {
      throw badRequest('Invalid redirect target.');
    }
    const token = randomToken(32);
    const nowIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 120_000).toISOString();
    execute(db, 'DELETE FROM auth_handoff_tokens WHERE expires_at <= ? OR used_at IS NOT NULL', nowIso);
    execute(
      db,
      `INSERT INTO auth_handoff_tokens (token_hash, user_id, target_path, expires_at)
       VALUES (?, ?, ?, ?)`,
      sha256(token),
      req.user!.id,
      input.targetPath,
      expiresAt,
    );
    const handoffPath = `/api/auth/browser-handoff?token=${encodeURIComponent(token)}`;
    res.status(201).json({
      handoffPath,
      handoffUrl: `${env.appUrl}${handoffPath}`,
      expiresAt,
    });
  });

  router.get('/browser-handoff', authLimiter(30), (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    const nowIso = new Date().toISOString();
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');

    const fail = (fallbackTarget = '/login') => {
      if (req.accepts(['html', 'json']) === 'json') {
        throw unauthorized('That browser handoff link has expired or already been used.');
      }
      res.redirect(302, fallbackTarget);
    };

    if (token.length < 20 || token.length > 200) {
      fail();
      return;
    }

    const tokenHash = sha256(token);
    const consumed = tx(db, () => {
      const row = queryOne<{ user_id: string; target_path: string; expires_at: string; used_at: string | null }>(
        db,
        `SELECT user_id, target_path, expires_at, used_at
           FROM auth_handoff_tokens
          WHERE token_hash = ?`,
        tokenHash,
      );
      if (!row || row.used_at || row.expires_at <= nowIso) return null;
      const upd = execute(
        db,
        'UPDATE auth_handoff_tokens SET used_at = ? WHERE token_hash = ? AND used_at IS NULL',
        nowIso,
        tokenHash,
      );
      if (Number(upd.changes) !== 1) return null;
      return row;
    });

    if (!consumed) {
      fail();
      return;
    }

    const user = queryOne<{ is_disabled: number }>(db, 'SELECT is_disabled FROM users WHERE id = ?', consumed.user_id);
    if (!user || user.is_disabled) {
      fail();
      return;
    }

    signInResponse(db, req, res, consumed.user_id);
    const target = isSafeInternalPath(consumed.target_path) ? consumed.target_path : '/checkout';
    res.redirect(302, target);
  });

  return router;
}
