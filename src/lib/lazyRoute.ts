import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { coordinateChunkReload, isChunkLoadError, loadWithChunkRecovery } from '@shared/chunkRecovery';

export { isChunkLoadError };

const reloadInFlight = { value: false };

/**
 * Triggers a guarded single reload when an outdated dynamic JS/CSS chunk
 * fails to fetch after a deployment. Returns true when a reload was started
 * (or is already in flight for this runtime) and false if cooldown applies.
 */
export function tryReloadForUpdatedBuild(): boolean {
  if (typeof window === 'undefined') return false;
  const currentPath = `${window.location.pathname}${window.location.search}`;
  const outcome = coordinateChunkReload({
    currentPath,
    storage: window.sessionStorage,
    reload: () => window.location.reload(),
    inFlight: reloadInFlight,
  });
  return outcome === 'reloaded' || outcome === 'in_flight';
}

export function reloadCurrentPage(): void {
  if (typeof window === 'undefined') return;
  reloadInFlight.value = true;
  window.location.reload();
}

export function lazyRoute<
  TModule,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Matches React.lazy's own ComponentType<any> constraint
  TComponent extends ComponentType<any>,
>(
  loader: () => Promise<TModule>,
  select: (module: TModule) => TComponent,
): LazyExoticComponent<TComponent> {
  return lazy(() =>
    loadWithChunkRecovery(
      () => loader().then((module) => ({ default: select(module) })),
      tryReloadForUpdatedBuild,
    ),
  );
}
