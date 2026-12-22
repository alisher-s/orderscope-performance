import { lazy, type ComponentType } from 'react';

type Loader = () => Promise<{ default: ComponentType }>;

/**
 * React.lazy plus a `preload()` that remembers the loaded component.
 *
 * - The router renders these components; the bundler turns each import() into
 *   its own chunk (route-level code splitting).
 * - The sidebar calls preload() on hover/focus, so the chunk is usually cached
 *   before the click.
 * - main.tsx awaits preload() for the page in the address bar before the first
 *   render. Once loaded, the component is rendered directly instead of through
 *   React.lazy, so the first render never suspends. Without this, React shows
 *   the Suspense fallback first and then holds the real content back for ~300 ms
 *   (React 19 throttles fallback reveals), which delayed LCP.
 */
function lazyRoute(load: Loader) {
  let Loaded: ComponentType | undefined;
  const preload = () =>
    load().then((module) => {
      Loaded = module.default;
      return module;
    });
  const Lazy = lazy(preload);
  function RouteComponent() {
    return Loaded ? <Loaded /> : <Lazy />;
  }
  return Object.assign(RouteComponent, { preload });
}

export const pages = {
  '/': lazyRoute(() => import('./pages/DashboardPage')),
  '/orders': lazyRoute(() => import('./pages/OrdersPage')),
  '/reports': lazyRoute(() => import('./pages/ReportsPage')),
  '/settings': lazyRoute(() => import('./pages/SettingsPage')),
};

export type RoutePath = keyof typeof pages;

export function prefetchRoute(path: RoutePath): void {
  void pages[path].preload();
}

/** Loads the chunk of the page in the address bar (no-op for unknown paths). */
export function preloadCurrentRoute(): Promise<unknown> {
  const path = (window.location.pathname.replace(/\/+$/, '') || '/') as RoutePath;
  return pages[path]?.preload().catch(() => undefined) ?? Promise.resolve();
}
