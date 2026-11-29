import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatINR,
  type AccountNotificationItem,
  type AccountOrderSummary,
  type AccountOverview,
  type AccountSecurityActivity,
  type AccountSessionView,
  type AccountSupportTicket,
  type Paged,
} from '@shared/types';
import { GoogleSignIn } from '@/components/GoogleSignIn';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  LinkButton,
  Modal,
  Select,
  StatusBadge,
  Textarea,
} from '@/components/ui';
import { api, errorFields, errorMessage } from '@/lib/api';
import { formatDateTime, relativeDate } from '@/lib/format';
import { useAuth } from '@/lib/session';
import { useToast } from '@/lib/toast';
import { usePageMeta } from '@/lib/usePageMeta';
import {
  AccountDashboardSkeleton,
  AccountErrorBanner,
  CustomerAvatar,
} from '@/pages/account/AccountComponents';

interface MfaStateResponse {
  enabled: boolean;
  pending: boolean;
  enrolledAt: string | null;
  recommendedForRole: boolean;
  required: boolean;
  adminSessionActive: boolean;
  stepUpActive: boolean;
}

export function MfaSettings() {
  const { refresh } = useAuth();
  const { push } = useToast();

  const mfaQuery = useQuery({
    queryKey: ['mfa-state'],
    queryFn: () => api<MfaStateResponse>('/auth/mfa'),
  });

  const [enrolment, setEnrolment] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [confirmCode, setConfirmCode] = useState('');
  const [stepUpCode, setStepUpCode] = useState('');
  const [disableModalOpen, setDisableModalOpen] = useState(false);
  const [disableCode, setDisableCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (mfaQuery.isLoading) return <div className="h-28 rounded border border-sand bg-paper/40 shimmer" />;
  if (mfaQuery.isError || !mfaQuery.data) {
    return <AccountErrorBanner error={mfaQuery.error} onRetry={() => void mfaQuery.refetch()} />;
  }

  const mfa = mfaQuery.data;

  const startEnrol = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ secret: string; otpauthUri: string }>('/auth/mfa/enrol', { method: 'POST' });
      setEnrolment({ secret: res.secret, otpauthUri: res.otpauthUri });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmEnrol = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/auth/mfa/confirm', { method: 'POST', body: { code: confirmCode.trim() } });
      setEnrolment(null);
      setConfirmCode('');
      await mfaQuery.refetch();
      await refresh();
      push('Two-step verification enabled.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleStepUp = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/auth/mfa/step-up', { method: 'POST', body: { code: stepUpCode.trim() } });
      setStepUpCode('');
      await mfaQuery.refetch();
      await refresh();
      push('Admin step-up verification active.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/auth/mfa/disable', {
        method: 'POST',
        body: {
          code: disableCode.trim(),
          password: disablePassword || undefined,
        },
      });
      setDisableModalOpen(false);
      setDisableCode('');
      setDisablePassword('');
      await mfaQuery.refetch();
      await refresh();
      push('Two-step verification turned off.', 'info');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="two-factor" className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl text-forest">Two-Step Verification (Authenticator App)</h2>
            <Badge tone={mfa.enabled ? 'forest' : 'neutral'}>{mfa.enabled ? 'Enabled' : 'Disabled'}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted">
            Protect your account with a 6-digit TOTP code from Google Authenticator, Authy, or 1Password.
          </p>
        </div>
        {mfa.enabled ? (
          <Button size="sm" variant="secondary" onClick={() => setDisableModalOpen(true)}>
            Disable 2FA
          </Button>
        ) : !enrolment ? (
          <Button size="sm" loading={busy} onClick={() => void startEnrol()}>
            Enable 2FA
          </Button>
        ) : null}
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}

      {mfa.required && !mfa.enabled ? (
        <Alert tone="warning" title="Required for administrator access">
          Enable two-step verification below to unlock sensitive admin marketplace controls.
        </Alert>
      ) : null}

      {enrolment ? (
        <form onSubmit={confirmEnrol} className="rounded border border-sand bg-paper/55 p-4 space-y-3 text-xs">
          <p className="font-semibold text-forest">1. Add this setup key to your authenticator app:</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded border border-sand bg-surface px-2.5 py-1 font-mono text-sm font-semibold text-forest">
              {enrolment.secret}
            </code>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                void navigator.clipboard.writeText(enrolment.secret);
                push('Setup key copied.', 'info');
              }}
            >
              Copy key
            </Button>
          </div>
          <p className="break-all font-mono text-[11px] text-muted">{enrolment.otpauthUri}</p>
          <Field label="2. Enter the 6-digit verification code from your app">
            <div className="flex flex-wrap gap-2">
              <Input
                inputMode="numeric"
                maxLength={6}
                required
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="max-w-[160px] tracking-[0.2em]"
              />
              <Button type="submit" size="sm" loading={busy}>
                Confirm &amp; Activate
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setEnrolment(null)}>
                Cancel
              </Button>
            </div>
          </Field>
        </form>
      ) : null}

      {mfa.enabled && mfa.recommendedForRole && mfa.adminSessionActive && !mfa.stepUpActive ? (
        <form onSubmit={handleStepUp} className="rounded border border-sand bg-paper/55 p-4 space-y-2 text-xs">
          <p className="font-semibold text-forest">Administrator step-up verification</p>
          <div className="flex flex-wrap gap-2">
            <Input
              inputMode="numeric"
              maxLength={6}
              required
              value={stepUpCode}
              onChange={(e) => setStepUpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="6-digit code"
              className="max-w-[160px]"
            />
            <Button type="submit" size="sm" loading={busy}>
              Verify session
            </Button>
          </div>
        </form>
      ) : null}

      <Modal
        open={disableModalOpen}
        onClose={() => setDisableModalOpen(false)}
        title="Disable Two-Step Verification"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDisableModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="disable-mfa-form" loading={busy}>
              Turn Off 2FA
            </Button>
          </>
        }
      >
        <form id="disable-mfa-form" onSubmit={handleDisable} className="space-y-4">
          {error ? <Alert tone="error">{error}</Alert> : null}
          <Field label="6-Digit Authenticator Code">
            <Input
              inputMode="numeric"
              maxLength={6}
              required
              value={disableCode}
              onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, ''))}
            />
          </Field>
          <Field label="Account Password (if set)">
            <Input type="password" value={disablePassword} onChange={(e) => setDisablePassword(e.target.value)} />
          </Field>
        </form>
      </Modal>
    </section>
  );
}

export function ProfilePage() {
  const { refresh } = useAuth();
  const { push } = useToast();
  const qc = useQueryClient();

  usePageMeta({ title: 'Personal Information · Dear Hills', noindex: true });

  const overviewQuery = useQuery({
    queryKey: ['account'],
    queryFn: () => api<AccountOverview>('/account'),
  });

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [devVerifyUrl, setDevVerifyUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  // Email change modal
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailChangePreview, setEmailChangePreview] = useState<string | null>(null);

  useEffect(() => {
    if (overviewQuery.data && !initialized) {
      setFullName(overviewQuery.data.profile.fullName);
      setPhone(overviewQuery.data.profile.phone ?? '');
      setMarketingConsent(overviewQuery.data.profile.marketingConsent);
      setInitialized(true);
    }
  }, [overviewQuery.data, initialized]);

  if (overviewQuery.isLoading) return <AccountDashboardSkeleton />;
  if (overviewQuery.isError || !overviewQuery.data) {
    return <AccountErrorBanner error={overviewQuery.error} onRetry={() => void overviewQuery.refetch()} />;
  }

  const { profile } = overviewQuery.data;

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFields({});
    try {
      await api('/account', {
        method: 'PATCH',
        body: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          marketingConsent,
        },
      });
      await qc.invalidateQueries({ queryKey: ['account'] });
      await refresh();
      push('Personal information updated.');
    } catch (err) {
      setError(errorMessage(err));
      setFields(errorFields(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api<{ ok: boolean; avatarUrl: string }>('/account/avatar', {
        method: 'POST',
        body: fd,
      });
      await qc.invalidateQueries({ queryKey: ['account'] });
      await refresh();
      push('Profile photo updated.');
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setAvatarBusy(false);
      e.target.value = '';
    }
  };

  const handleAvatarRemove = async () => {
    setAvatarBusy(true);
    try {
      await api('/account/avatar', { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['account'] });
      await refresh();
      push('Custom profile photo removed.', 'info');
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setResendBusy(true);
    try {
      const res = await api<{ ok: boolean; message?: string; devVerifyUrl?: string }>('/auth/resend-verification', {
        method: 'POST',
      });
      push(res.message ?? 'Verification link sent.');
      if (res.devVerifyUrl) setDevVerifyUrl(res.devVerifyUrl);
    } catch (err) {
      push(errorMessage(err), 'error');
    } finally {
      setResendBusy(false);
    }
  };

  const handleEmailChangeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailBusy(true);
    setEmailError(null);
    try {
      const res = await api<{ ok: boolean; message?: string; devVerifyUrl?: string }>('/account/email-change', {
        method: 'POST',
        body: {
          newEmail: newEmail.trim(),
          currentPassword: emailPassword,
        },
      });
      await qc.invalidateQueries({ queryKey: ['account'] });
      await refresh();
      setEmailModalOpen(false);
      setNewEmail('');
      setEmailPassword('');
      if (res.devVerifyUrl) setEmailChangePreview(res.devVerifyUrl);
      push(res.message ?? 'Verification link sent to your new email.');
    } catch (err) {
      setEmailError(errorMessage(err));
    } finally {
      setEmailBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-sand pb-4">
        <h1 className="font-serif text-3xl text-forest">Personal Information</h1>
        <p className="mt-1 text-sm text-muted">
          Update your display profile, mobile contact number, email verification, and communication preferences.
        </p>
      </div>

      {/* Profile Photo Card */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <h2 className="font-serif text-xl text-forest mb-4">Profile Photograph</h2>
        <div className="flex flex-wrap items-center gap-5">
          <CustomerAvatar fullName={profile.fullName} email={profile.email} avatarUrl={profile.avatarUrl} sizeClass="h-20 w-20 text-2xl" />
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-sm border border-forest bg-forest px-4 text-xs font-semibold text-paper hover:bg-pine">
                <span>{avatarBusy ? 'Uploading…' : 'Upload Photo'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={avatarBusy}
                  onChange={(e) => void handleAvatarUpload(e)}
                  className="sr-only"
                />
              </label>
              {profile.avatarUrl ? (
                <Button size="sm" variant="ghost" loading={avatarBusy} onClick={() => void handleAvatarRemove()}>
                  Remove Photo
                </Button>
              ) : null}
            </div>
            <p className="text-xs text-muted">JPEG, PNG or WebP up to 5 MB. EXIF metadata is stripped automatically.</p>
          </div>
        </div>
      </section>

      {/* Personal Details Form */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <h2 className="font-serif text-xl text-forest mb-4">Name, Mobile &amp; Preferences</h2>
        <form onSubmit={handleSaveProfile} className="space-y-4 max-w-xl">
          {error ? <Alert tone="error">{error}</Alert> : null}

          <Field label="Full Name" error={fields.fullName}>
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>

          <Field
            label="Mobile Number (India)"
            error={fields.phone}
            hint={
              phone
                ? '10-digit Indian mobile stored for delivery coordination. SMS OTP verification is not active yet.'
                : 'Optional 10-digit mobile starting with 6-9'
            }
          >
            <Input
              pattern="([6-9][0-9]{9})?"
              maxLength={10}
              placeholder="9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
            />
          </Field>

          <label className="flex items-start gap-2.5 text-xs text-ink">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
              className="mt-0.5 accent-forest"
            />
            <span>Receive seasonal Himalayan craft drops, artisan stories, and member updates via email.</span>
          </label>

          <div className="pt-1">
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </section>

      {/* Email Address & Verification Card */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl text-forest">Email Address</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <strong className="text-ink">{profile.email}</strong>
              {profile.emailVerified ? <Badge tone="forest">Verified</Badge> : <Badge tone="terra">Unverified</Badge>}
            </div>
            {profile.pendingEmail ? (
              <p className="mt-1.5 text-xs text-terra">
                Verification pending for <strong>{profile.pendingEmail}</strong>. Confirm via the link sent to that inbox.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            {!profile.emailVerified ? (
              <Button size="sm" variant="secondary" loading={resendBusy} onClick={() => void handleResendVerification()}>
                Resend Verification
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setEmailError(null);
                setModalEmailState();
              }}
            >
              Change Email
            </Button>
          </div>
        </div>

        {devVerifyUrl || emailChangePreview ? (
          <Alert tone="info" title="Confirmation preview link">
            <a href={(emailChangePreview || devVerifyUrl)!} className="break-all text-xs font-semibold underline">
              {emailChangePreview || devVerifyUrl}
            </a>
          </Alert>
        ) : null}
      </section>

      {/* Security Shortcut / Direct Admin 2FA compatibility */}
      {profile.roles.includes('admin') ? (
        <MfaSettings />
      ) : (
        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl text-forest">Password, Google Sign-In &amp; Security</h2>
            <p className="mt-1 text-xs text-muted">
              Two-step verification: {profile.mfaEnabled ? 'Enabled' : 'Disabled'} ·{' '}
              {(profile.authProviders ?? []).includes('google') ? 'Google sign-in linked' : 'Email & password sign-in'}
            </p>
          </div>
          <LinkButton to="/account/security" size="sm" variant="secondary">
            Manage Login &amp; Security
          </LinkButton>
        </section>
      )}

      <Modal
        open={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        title="Change Registered Email"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEmailModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="email-change-form" loading={emailBusy}>
              Send Confirmation Link
            </Button>
          </>
        }
      >
        <form id="email-change-form" onSubmit={handleEmailChangeSubmit} className="space-y-4">
          {emailError ? <Alert tone="error">{emailError}</Alert> : null}
          <p className="text-xs text-muted">
            Your current email stays active until you click the confirmation link sent to the new address.
          </p>
          <Field label="New Email Address">
            <Input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="name@example.com"
            />
          </Field>
          {profile.hasPassword ? (
            <Field label="Current Password">
              <Input
                type="password"
                required
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
              />
            </Field>
          ) : null}
        </form>
      </Modal>
    </div>
  );

  function setModalEmailState() {
    setNewEmail('');
    setEmailPassword('');
    setEmailModalOpen(true);
  }
}

export function SecurityPage() {
  const { config, signOut, refresh } = useAuth();
  const { push } = useToast();
  const qc = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();

  usePageMeta({ title: 'Login & Security · Dear Hills', noindex: true });

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const overviewQuery = useQuery({
    queryKey: ['account'],
    queryFn: () => api<AccountOverview>('/account'),
  });

  const sessionsQuery = useQuery({
    queryKey: ['account-sessions'],
    queryFn: () => api<{ sessions: AccountSessionView[]; activity: AccountSecurityActivity[] }>('/account/sessions'),
  });

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Google link/unlink state
  const [pendingGoogleLinkToken, setPendingGoogleLinkToken] = useState<string | null>(null);
  const [googleLinkPassword, setGoogleLinkPassword] = useState('');
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const [unlinkPassword, setUnlinkPassword] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  // Account deletion state
  const [delOpen, setDelOpen] = useState(false);
  const [delReason, setDelReason] = useState('');
  const [delPassword, setDelPassword] = useState('');
  const [delConfirm, setDelConfirm] = useState('');
  const [delBusy, setDelBusy] = useState(false);
  const [delError, setDelError] = useState<string | null>(null);

  if (overviewQuery.isLoading || sessionsQuery.isLoading) return <AccountDashboardSkeleton />;
  if (overviewQuery.isError || !overviewQuery.data) {
    return <AccountErrorBanner error={overviewQuery.error} onRetry={() => void overviewQuery.refetch()} />;
  }

  const { profile } = overviewQuery.data;
  const hasPassword = Boolean(profile.hasPassword);
  const hasGoogle = (profile.authProviders ?? []).includes('google');
  const sessions = sessionsQuery.data?.sessions ?? [];
  const activity = sessionsQuery.data?.activity ?? [];

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setPwBusy(true);
    try {
      const res = await api<{ ok: boolean; message?: string }>('/account/password', {
        method: 'POST',
        body: {
          currentPassword: hasPassword ? currentPassword : '',
          newPassword,
        },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await qc.invalidateQueries({ queryKey: ['account'] });
      await qc.invalidateQueries({ queryKey: ['account-sessions'] });
      push(res.message ?? 'Password updated.');
    } catch (err) {
      setPwError(errorMessage(err));
    } finally {
      setPwBusy(false);
    }
  };

  const handleGoogleConnect = async (credential: string) => {
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const res = await api<{ linkingRequired?: boolean; linkToken?: string }>('/auth/google', {
        method: 'POST',
        body: { credential },
      });
      if (res.linkingRequired && res.linkToken) {
        setPendingGoogleLinkToken(res.linkToken);
        push('Confirm your password to link this Google account.', 'info');
        return;
      }
      await qc.invalidateQueries({ queryKey: ['account'] });
      await refresh();
      push('Google account linked.');
    } catch (err) {
      setGoogleError(errorMessage(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const confirmGoogleLink = async (e: FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleLinkToken) return;
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      await api('/auth/google/link', {
        method: 'POST',
        body: {
          linkToken: pendingGoogleLinkToken,
          password: googleLinkPassword,
        },
      });
      setPendingGoogleLinkToken(null);
      setGoogleLinkPassword('');
      await qc.invalidateQueries({ queryKey: ['account'] });
      await refresh();
      push('Google sign-in is now linked to your account.');
    } catch (err) {
      setGoogleError(errorMessage(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleGoogleUnlink = async (e: FormEvent) => {
    e.preventDefault();
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      await api('/auth/google/unlink', {
        method: 'POST',
        body: { password: unlinkPassword },
      });
      setUnlinkOpen(false);
      setUnlinkPassword('');
      await qc.invalidateQueries({ queryKey: ['account'] });
      await refresh();
      push('Google sign-in unlinked.', 'info');
    } catch (err) {
      setGoogleError(errorMessage(err));
    } finally {
      setGoogleBusy(false);
    }
  };

  const revokeSession = async (sessionId: string) => {
    try {
      await api(`/account/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
      await qc.invalidateQueries({ queryKey: ['account-sessions'] });
      push('Session signed out.', 'info');
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  const logoutAll = async (keepCurrent: boolean) => {
    try {
      const res = await api<{ message: string; signedOutCurrent?: boolean }>('/account/sessions/logout-all', {
        method: 'POST',
        body: { keepCurrent },
      });
      if (!keepCurrent || res.signedOutCurrent) {
        await signOut();
        navigate('/account');
        return;
      }
      await qc.invalidateQueries({ queryKey: ['account-sessions'] });
      push(res.message);
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  const submitDeletionRequest = async (e: FormEvent) => {
    e.preventDefault();
    setDelBusy(true);
    setDelError(null);
    try {
      await api('/account/deletion-request', {
        method: 'POST',
        body: {
          reason: delReason.trim() || undefined,
          currentPassword: hasPassword ? delPassword : '',
          confirmation: delConfirm.trim(),
        },
      });
      setDelOpen(false);
      setDelReason('');
      setDelPassword('');
      setDelConfirm('');
      await qc.invalidateQueries({ queryKey: ['account'] });
      push('Account deletion request recorded.', 'info');
    } catch (err) {
      setDelError(errorMessage(err));
    } finally {
      setDelBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-sand pb-4">
        <h1 className="font-serif text-3xl text-forest">Login &amp; Security</h1>
        <p className="mt-1 text-sm text-muted">
          Manage your password, linked Google sign-in, two-step verification, active browser sessions, and privacy controls.
        </p>
      </div>

      {/* Password Section */}
      <section id="password" className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3">
          <div>
            <h2 className="font-serif text-xl text-forest">{hasPassword ? 'Change Password' : 'Set Account Password'}</h2>
            <p className="text-xs text-muted">
              {hasPassword
                ? 'Changing your password signs out other active devices automatically.'
                : 'You signed up with Google. Add a password so you can also sign in with email.'}
            </p>
          </div>
          <Badge tone={hasPassword ? 'forest' : 'neutral'}>{hasPassword ? 'Password set' : 'No password yet'}</Badge>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-3 max-w-md">
          {pwError ? <Alert tone="error">{pwError}</Alert> : null}
          {hasPassword ? (
            <Field label="Current Password">
              <Input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </Field>
          ) : null}
          <Field label="New Password" hint="At least 10 characters with a letter and a number">
            <Input type="password" required minLength={10} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </Field>
          <Field label="Confirm New Password">
            <Input type="password" required minLength={10} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </Field>
          <Button type="submit" loading={pwBusy}>
            {hasPassword ? 'Update Password' : 'Set Password'}
          </Button>
        </form>
      </section>

      {/* Google Connections */}
      <section id="connections" className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3">
          <div>
            <h2 className="font-serif text-xl text-forest">Google Account Connections</h2>
            <p className="text-xs text-muted">Connect or disconnect Google One-Tap / OAuth sign-in for {profile.email}.</p>
          </div>
          <Badge tone={hasGoogle ? 'forest' : 'neutral'}>{hasGoogle ? 'Google Linked' : 'Not Linked'}</Badge>
        </div>

        {googleError ? <Alert tone="error">{googleError}</Alert> : null}

        {hasGoogle ? (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="text-ink/85">
              Google Sign-In is active for your account.
              {!hasPassword ? ' Set an account password above before unlinking Google.' : ''}
            </p>
            <Button
              size="sm"
              variant="secondary"
              disabled={!hasPassword || googleBusy}
              onClick={() => {
                setGoogleError(null);
                setUnlinkOpen(true);
              }}
            >
              Disconnect Google
            </Button>
          </div>
        ) : pendingGoogleLinkToken ? (
          <form onSubmit={confirmGoogleLink} className="space-y-3 max-w-md rounded border border-sand bg-paper/45 p-4">
            <p className="text-xs text-ink">Enter your current Dear Hills password to finish linking Google sign-in:</p>
            <Field label="Account Password">
              <Input type="password" required value={googleLinkPassword} onChange={(e) => setGoogleLinkPassword(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" size="sm" loading={googleBusy}>
                Confirm Link
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setPendingGoogleLinkToken(null)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : config?.googleEnabled && config.googleClientId ? (
          <div className="max-w-xs space-y-2">
            <p className="text-xs text-muted">Use the Google button below with an account matching {profile.email}:</p>
            <GoogleSignIn clientId={config.googleClientId} onCredential={handleGoogleConnect} />
          </div>
        ) : (
          <p className="text-xs text-muted">Google sign-in is not configured in this environment.</p>
        )}
      </section>

      {/* Two-Factor Authentication */}
      <MfaSettings />

      {/* Manage Active Sessions */}
      <section id="sessions" className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3">
          <div>
            <h2 className="font-serif text-xl text-forest">Manage Sessions</h2>
            <p className="text-xs text-muted">Review browsers and devices signed in to your account right now.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {sessions.length > 1 ? (
              <Button size="sm" variant="secondary" onClick={() => void logoutAll(true)}>
                Sign Out Other Devices
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" onClick={() => void logoutAll(false)}>
              Sign Out Everywhere
            </Button>
          </div>
        </div>

        <div className="divide-y divide-sand text-xs">
          {sessions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm text-ink">{s.deviceLabel}</strong>
                  {s.isCurrent ? <Badge tone="forest">Current Device</Badge> : null}
                  {s.scope === 'admin' ? <Badge tone="terra">Admin Scope</Badge> : null}
                  {s.mfaVerified ? <Badge tone="neutral">2FA Verified</Badge> : null}
                </div>
                <p className="mt-1 text-muted">
                  IP: {s.ipMasked ?? 'Masked'} · Active {relativeDate(s.lastSeenAt)} · Signed in {formatDateTime(s.createdAt)}
                </p>
              </div>
              {!s.isCurrent ? (
                <Button size="sm" variant="ghost" onClick={() => void revokeSession(s.id)}>
                  Revoke
                </Button>
              ) : null}
            </div>
          ))}
        </div>

        {activity.length > 0 ? (
          <div className="border-t border-sand pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-muted mb-2">Recent Security Activity</h3>
            <ul className="space-y-1.5 text-xs">
              {activity.map((act) => (
                <li key={act.id} className="flex flex-wrap items-center justify-between gap-2 text-ink/85">
                  <span>{act.label}</span>
                  <span className="text-muted">
                    {act.ipMasked ? `${act.ipMasked} · ` : ''}
                    {formatDateTime(act.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      {/* Privacy & Account Deletion */}
      <section id="privacy" className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
        <h2 className="font-serif text-xl text-forest">Privacy Settings &amp; Data</h2>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4 text-xs">
          <div>
            <p className="font-semibold text-ink">Recently Viewed Browsing History</p>
            <p className="text-muted">Clear the list of products recorded on your account overview.</p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              await api('/account/recently-viewed', { method: 'DELETE' });
              await qc.invalidateQueries({ queryKey: ['account-recently-viewed'] });
              await qc.invalidateQueries({ queryKey: ['account'] });
              push('Browsing history cleared.');
            }}
          >
            Clear History
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-semibold text-terra">Request Account Deletion</p>
            <p className="text-muted">
              {profile.deletionRequestedAt
                ? `Deletion request submitted on ${formatDateTime(profile.deletionRequestedAt)}.`
                : 'Permanent closure request reviewed after active orders and statutory records finish.'}
            </p>
          </div>
          {!profile.deletionRequestedAt ? (
            <Button
              size="sm"
              variant="secondary"
              className="border-terra/40 text-terra hover:bg-terra/10"
              onClick={() => {
                setDelError(null);
                setDelOpen(true);
              }}
            >
              Request Deletion
            </Button>
          ) : null}
        </div>
      </section>

      {/* Unlink Google Modal */}
      <Modal
        open={unlinkOpen}
        onClose={() => setUnlinkOpen(false)}
        title="Disconnect Google Sign-In"
        footer={
          <>
            <Button variant="ghost" onClick={() => setUnlinkOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="unlink-google-form" loading={googleBusy}>
              Disconnect
            </Button>
          </>
        }
      >
        <form id="unlink-google-form" onSubmit={handleGoogleUnlink} className="space-y-4">
          {googleError ? <Alert tone="error">{googleError}</Alert> : null}
          <Field label="Enter your Dear Hills password to confirm">
            <Input type="password" required value={unlinkPassword} onChange={(e) => setUnlinkPassword(e.target.value)} />
          </Field>
        </form>
      </Modal>

      {/* Delete Account Modal */}
      <Modal
        open={delOpen}
        onClose={() => setDelOpen(false)}
        title="Confirm Account Deletion Request"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDelOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="delete-account-form" loading={delBusy}>
              Submit Deletion Request
            </Button>
          </>
        }
      >
        <form id="delete-account-form" onSubmit={submitDeletionRequest} className="space-y-4">
          {delError ? <Alert tone="error">{delError}</Alert> : null}
          {hasPassword ? (
            <Field label="Current Password">
              <Input type="password" required value={delPassword} onChange={(e) => setDelPassword(e.target.value)} />
            </Field>
          ) : null}
          <Field label="Type DELETE to confirm">
            <Input required value={delConfirm} onChange={(e) => setDelConfirm(e.target.value)} placeholder="DELETE" />
          </Field>
          <Field label="Reason (optional)">
            <Textarea rows={2} value={delReason} onChange={(e) => setDelReason(e.target.value)} />
          </Field>
        </form>
      </Modal>
    </div>
  );
}

const NOTIF_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'orders', label: 'Orders' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'returns', label: 'Returns' },
  { id: 'security', label: 'Security' },
  { id: 'promotions', label: 'Promotions' },
] as const;

export function NotificationsPage() {
  const { push } = useToast();
  const qc = useQueryClient();
  const [category, setCategory] = useState<string>('all');

  usePageMeta({ title: 'Notifications · Dear Hills', noindex: true });

  const query = useQuery({
    queryKey: ['account-notifications', category],
    queryFn: () =>
      api<{ notifications: AccountNotificationItem[]; unreadCount: number }>(
        `/account/notifications?category=${encodeURIComponent(category)}`,
      ),
  });

  if (query.isLoading) return <AccountDashboardSkeleton />;
  if (query.isError || !query.data) {
    return <AccountErrorBanner error={query.error} onRetry={() => void query.refetch()} />;
  }

  const { notifications, unreadCount } = query.data;

  const markRead = async (id: string) => {
    try {
      await api(`/account/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['account-notifications'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await api('/account/notifications/read-all', { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['account-notifications'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      push('All notifications marked as read.');
    } catch (err) {
      push(errorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
        <div>
          <h1 className="font-serif text-3xl text-forest">Notifications</h1>
          <p className="mt-1 text-sm text-muted">
            Order confirmations, dispatch alerts, return updates, and account security notices.
          </p>
        </div>
        {unreadCount > 0 ? (
          <Button size="sm" variant="secondary" onClick={() => void markAllRead()}>
            Mark All Read ({unreadCount})
          </Button>
        ) : null}
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {NOTIF_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`min-h-9 shrink-0 rounded-md border px-3 text-xs font-semibold ${
              category === c.id
                ? 'border-forest bg-forest text-paper'
                : 'border-sand bg-surface text-ink/80 hover:border-forest/40'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          eyebrow="Inbox clear"
          title="No notifications in this category"
          body="Updates about your purchases, delivery milestones, and security alerts will appear here."
        />
      ) : (
        <div className="divide-y divide-sand rounded-lg border border-sand bg-surface shadow-xs">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-3 p-4 ${!n.isRead ? 'bg-butter/20' : ''}`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!n.isRead ? <span className="h-2 w-2 rounded-full bg-terra" /> : null}
                  <Badge tone="neutral">{n.category}</Badge>
                  <p className="font-medium text-sm text-ink">{n.subject}</p>
                </div>
                <p className="text-xs text-muted">{formatDateTime(n.createdAt)}</p>
              </div>
              {!n.isRead ? (
                <Button size="sm" variant="ghost" onClick={() => void markRead(n.id)}>
                  Mark read
                </Button>
              ) : (
                <span className="text-[11px] text-muted">Read</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const DEAR_HILLS_FAQS = [
  {
    q: 'How are orders tracked and shipped?',
    a: 'Every confirmed shipment updates in Track Orders with the courier name and tracking number once dispatched by the maker or partner carrier.',
  },
  {
    q: 'When can I cancel or return an item?',
    a: 'Pending orders can be cancelled immediately. Delivered items eligible under the 7-day return window show a Request Return button in Orders & Returns.',
  },
  {
    q: 'Where are Razorpay refunds credited?',
    a: 'Approved refunds go straight back to your original payment method (UPI, card, or bank account) with a reference ID shown under Payments and Returns.',
  },
  {
    q: 'Why is SMS OTP verification not shown for my phone number?',
    a: 'Dear Hills validates 10-digit Indian mobile numbers for courier coordination and currently sends security confirmations to your verified email.',
  },
];

export function SupportPage() {
  const { config } = useAuth();
  const { push } = useToast();
  const qc = useQueryClient();
  const location = useLocation();
  const [params] = useSearchParams();

  usePageMeta({ title: 'Help Centre & Support · Dear Hills', noindex: true });

  const [subject, setSubject] = useState('');
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    if (location.hash) {
      const el = document.getElementById(location.hash.slice(1));
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const supportQuery = useQuery({
    queryKey: ['account-support'],
    queryFn: () => api<{ tickets: AccountSupportTicket[] }>('/account/support'),
  });

  const ordersQuery = useQuery({
    queryKey: ['account-orders', { page: 1, pageSize: 25, q: '', status: 'all', range: 'all', sort: 'newest' }],
    queryFn: () => api<Paged<AccountOrderSummary>>('/account/orders?page=1&pageSize=25&sort=newest'),
  });

  const submitTicket = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      const res = await api<{ ok: boolean; ticket: AccountSupportTicket }>('/account/support', {
        method: 'POST',
        body: {
          subject: subject.trim(),
          orderNumber: orderNumber || undefined,
          message: message.trim(),
        },
      });
      await qc.invalidateQueries({ queryKey: ['account-support'] });
      await qc.invalidateQueries({ queryKey: ['account'] });
      setSubject('');
      setMessage('');
      push(`Ticket ${res.ticket.reference} opened — our support team has been notified.`, 'success');
    } catch (err) {
      setError(errorMessage(err));
      setFields(errorFields(err));
    } finally {
      setBusy(false);
    }
  };

  const tickets = supportQuery.data?.tickets ?? [];
  const orders = ordersQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="border-b border-sand pb-4">
        <h1 className="font-serif text-3xl text-forest">Help Centre &amp; Support</h1>
        <p className="mt-1 text-sm text-muted">
          Quick answers for Dear Hills orders, returns, and direct ticket support.
        </p>
      </div>

      {/* Quick Help Links */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: 'Track Shipment', desc: 'Follow courier AWBs & delivery.', to: '/account/track' },
          { title: 'Returns & Refunds', desc: 'Start a return or check refund ref.', to: '/account/returns' },
          { title: 'Payment Records', desc: 'Invoices & Razorpay transactions.', to: '/account/payments' },
          { title: 'Security & Logins', desc: 'Passwords, Google & sessions.', to: '/account/security' },
        ].map((box) => (
          <Link key={box.title} to={box.to} className="rounded-lg border border-sand bg-surface p-4 hover:border-forest/40">
            <p className="font-semibold text-sm text-forest">{box.title} →</p>
            <p className="mt-1 text-xs text-muted">{box.desc}</p>
          </Link>
        ))}
      </div>

      {/* Create Ticket Form + Support Contact */}
      <div id="new-ticket" className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-4">
          <h2 className="font-serif text-2xl text-forest">Contact Support</h2>
          <form onSubmit={submitTicket} className="space-y-4">
            {error ? <Alert tone="error">{error}</Alert> : null}

            <Field label="Subject" error={fields.subject}>
              <Input
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Order delivery question, return help, billing…"
              />
            </Field>

            {orders.length > 0 ? (
              <Field label="Related Order (optional)" error={fields.orderNumber}>
                <Select value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)}>
                  <option value="">General account enquiry</option>
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.orderNumber}>
                      {ord.orderNumber} — {ord.title.slice(0, 42)} ({formatINR(ord.totalPaise)})
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}

            <Field label="How can we help?" error={fields.message} hint="At least 15 characters">
              <Textarea
                rows={4}
                required
                minLength={15}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share clear details so our team can respond quickly…"
              />
            </Field>

            <Button type="submit" loading={busy}>
              Submit Support Ticket
            </Button>
          </form>
        </section>

        <aside className="rounded-lg border border-sand bg-paper/55 p-5 space-y-4 text-xs">
          <h2 className="font-serif text-xl text-forest">Direct Contact</h2>
          <p className="text-muted leading-relaxed">
            Tickets raised here link directly to your verified customer profile and selected order number so our team resolves them faster.
          </p>
          {config?.supportEmail && !config.supportEmailIsPlaceholder ? (
            <div className="rounded border border-sand bg-surface p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Support Email</p>
              <a href={`mailto:${config.supportEmail}`} className="mt-1 block font-semibold text-sm text-forest hover:underline">
                {config.supportEmail}
              </a>
            </div>
          ) : null}
          <div className="space-y-1.5 border-t border-sand pt-3">
            <p className="font-semibold text-forest">Helpful Policy Links</p>
            <div className="flex flex-col gap-1">
              <Link to="/policies/shipping" className="text-ink hover:text-forest hover:underline">
                Shipping &amp; Delivery Policy
              </Link>
              <Link to="/policies/returns" className="text-ink hover:text-forest hover:underline">
                Returns &amp; Refunds Policy
              </Link>
              <Link to="/policies/privacy" className="text-ink hover:text-forest hover:underline">
                Privacy Policy
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Ticket History */}
      <section className="rounded-lg border border-sand bg-surface p-5 shadow-xs">
        <h2 className="font-serif text-xl text-forest mb-3">Your Support Tickets</h2>
        {supportQuery.isLoading ? (
          <div className="h-24 rounded border border-sand bg-paper/40 shimmer" />
        ) : tickets.length === 0 ? (
          <p className="text-xs text-muted">No support tickets submitted from your account yet.</p>
        ) : (
          <div className="divide-y divide-sand text-xs">
            {tickets.map((t) => (
              <div key={t.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-forest">{t.reference}</span>
                    <span className="font-semibold text-sm text-ink">{t.subject}</span>
                    {t.orderNumber ? (
                      <Link to={`/account/orders/${t.orderNumber}`} className="font-mono text-forest underline">
                        {t.orderNumber}
                      </Link>
                    ) : null}
                  </div>
                  <StatusBadge status={t.status} />
                </div>
                <p className="text-muted leading-relaxed">{t.message}</p>
                <p className="text-[11px] text-muted">Opened {formatDateTime(t.createdAt)}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* FAQs */}
      <section id="faqs" className="rounded-lg border border-sand bg-surface p-5 shadow-xs space-y-3">
        <h2 className="font-serif text-2xl text-forest">Frequently Asked Questions</h2>
        <div className="divide-y divide-sand">
          {DEAR_HILLS_FAQS.map((item) => (
            <details key={item.q} className="group py-3 first:pt-0 last:pb-0">
              <summary className="cursor-pointer list-none font-medium text-sm text-ink flex items-center justify-between gap-2">
                <span>{item.q}</span>
                <span className="text-muted text-xs group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
