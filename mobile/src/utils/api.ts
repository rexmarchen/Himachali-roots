const rawOrigin = (process.env.EXPO_PUBLIC_API_URL || 'https://dearhills.in').trim().replace(/\/+$/, '');

export const WEB_BASE_URL = rawOrigin;
export const API_BASE_URL = `${rawOrigin}/api`;

const CSRF_HEADER = { 'X-Requested-With': 'pahadi-roots' };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type ApiOptions = Omit<RequestInit, 'body'> & { body?: unknown };

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${cleanPath}`, {
      credentials: 'include',
      ...rest,
      headers: {
        ...CSRF_HEADER,
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(headers as Record<string, string> | undefined),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach Dear Hills. Check your internet connection.');
  }

  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();
  let parsed: unknown = null;
  if (text && contentType.includes('application/json')) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok || parsed === null) {
    const errObj = (parsed as { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null)?.error;
    throw new ApiError(
      response.status,
      errObj?.code ?? 'request_failed',
      errObj?.message ?? `Request failed (${response.status}).`,
      errObj?.fields ?? {},
    );
  }

  return parsed as T;
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${WEB_BASE_URL}${trimmed}`;
  return `${WEB_BASE_URL}/${trimmed}`;
}

export function formatINR(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const value = Math.abs(paise);
  return `${sign}₹${(value / 100).toLocaleString('en-IN', {
    minimumFractionDigits: value % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
}

export async function resolveAuthenticatedWebUrl(targetPath: string): Promise<string> {
  const cleanTarget = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  try {
    const res = await apiFetch<{ handoffPath?: string }>('/auth/browser-handoff', {
      method: 'POST',
      body: { targetPath: cleanTarget },
    });
    if (res.handoffPath) {
      return `${WEB_BASE_URL}${res.handoffPath}`;
    }
  } catch {
    // Fall back to direct URL if unauthenticated or handoff creation failed
  }
  return `${WEB_BASE_URL}${cleanTarget}`;
}
