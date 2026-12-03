export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ChunkReloadRecord {
  path: string;
  at: number;
}

export const CHUNK_RELOAD_STORAGE_KEY = 'dh:chunk-reload';
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'importing a module script failed',
  'unable to preload css',
];

const WEBPACK_CHUNK_ERROR_RE = /loading (?:css )?chunk .* failed/i;

/**
 * Returns true when an error was caused by an outdated or interrupted ES module
 * / CSS chunk fetch (commonly triggered when an open SPA tab navigates after a deploy).
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const name = error instanceof Error ? error.name : '';
  if (name === 'ChunkLoadError') return true;

  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : typeof error === 'object' && 'message' in error && typeof error.message === 'string'
          ? error.message
          : '';
  if (!message) return false;

  const normalized = message.toLowerCase();
  return CHUNK_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern)) || WEBPACK_CHUNK_ERROR_RE.test(message);
}

/**
 * Pure guarded reload coordinator for chunk-load mismatches.
 * Returns 'in_flight' when this page runtime already initiated a reload,
 * 'reloaded' when a reload was newly triggered, or 'cooldown' when a prior
 * reload for the same URL happened recently without resolving the error.
 */
export function coordinateChunkReload(options: {
  currentPath: string;
  storage: StorageLike | null | undefined;
  reload: () => void;
  now?: number;
  cooldownMs?: number;
  inFlight: { value: boolean };
}): 'reloaded' | 'in_flight' | 'cooldown' {
  if (options.inFlight.value) {
    return 'in_flight';
  }

  const now = options.now ?? Date.now();
  const cooldownMs = options.cooldownMs ?? CHUNK_RELOAD_COOLDOWN_MS;
  const storage = options.storage;
  if (!storage) {
    return 'cooldown';
  }

  try {
    const raw = storage.getItem(CHUNK_RELOAD_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ChunkReloadRecord>;
      if (
        parsed.path === options.currentPath &&
        typeof parsed.at === 'number' &&
        Number.isFinite(parsed.at) &&
        now - parsed.at < cooldownMs
      ) {
        return 'cooldown';
      }
    }
    const nextRecord: ChunkReloadRecord = { path: options.currentPath, at: now };
    storage.setItem(CHUNK_RELOAD_STORAGE_KEY, JSON.stringify(nextRecord));
  } catch {
    // Storage unavailable (e.g. private mode restriction); do not risk a reload loop.
    return 'cooldown';
  }

  options.inFlight.value = true;
  options.reload();
  return 'reloaded';
}

export async function loadWithChunkRecovery<T>(
  loader: () => Promise<T>,
  onChunkError: () => boolean,
): Promise<T> {
  try {
    return await loader();
  } catch (error) {
    if (isChunkLoadError(error) && onChunkError()) {
      // Keep React Suspense mounted while the browser completes its reload navigation.
      return new Promise<never>(() => {});
    }
    throw error;
  }
}
