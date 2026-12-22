import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, type Alias, type Plugin } from 'vite';

/**
 * One config builds either application:
 *   vite build --mode baseline    -> dist/baseline   (initial, unoptimized version)
 *   vite build --mode optimized   -> dist/optimized  (optimized version)
 *
 * PROFILE=1 swaps react-dom/client for React's profiling build, so the
 * <Profiler> API reports commit timings in a production bundle. The benchmark
 * script uses those builds; Lighthouse uses the normal ones.
 */
const APPS = ['baseline', 'optimized'] as const;
type App = (typeof APPS)[number];

const fromRoot = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * Route-aware preloading (optimized version only).
 * With React.lazy the browser discovers a page's chunk only after the entry
 * script has downloaded and run, which delays the main content by a round trip.
 * This plugin adds a tiny inline script to index.html that looks at the URL
 * and immediately adds <link rel="modulepreload"> for that route's chunk (and
 * its imports), so it downloads in parallel with the entry. Other routes'
 * chunks are not fetched.
 */
function routePreload(routes: Record<string, string>): Plugin {
  return {
    name: 'route-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const chunks = Object.values(ctx.bundle).filter((c) => c.type === 'chunk');
        // Files the entry already loads (and Vite already preloads) are left out.
        const entry = chunks.find((c) => c.isEntry);
        const loaded = new Set(entry ? [entry.fileName, ...entry.imports] : []);
        const map: Record<string, string[]> = {};
        for (const [path, src] of Object.entries(routes)) {
          const chunk = chunks.find((c) => c.facadeModuleId?.endsWith(src));
          if (chunk) map[path] = [chunk.fileName, ...chunk.imports].filter((f) => !loaded.has(f));
        }
        const script =
          `<script>(()=>{const m=${JSON.stringify(map)};` +
          `const p=location.pathname.replace(/\\/+$/,'')||'/';` +
          `for(const f of m[p]||[]){const l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href='/'+f;document.head.appendChild(l)}})()</script>`;
        return html.replace('</head>', `${script}\n  </head>`);
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const app = (APPS as readonly string[]).includes(mode) ? (mode as App) : 'optimized';
  const profiling = process.env.PROFILE === '1';

  const alias: Alias[] = [{ find: '@shared', replacement: fromRoot('./src/shared') }];
  if (profiling) alias.push({ find: /^react-dom\/client$/, replacement: 'react-dom/profiling' });

  return {
    root: fromRoot(`./src/${app}`),
    envDir: fromRoot('.'),
    publicDir: false,
    resolve: { alias },
    plugins: [
      react(),
      app === 'optimized' &&
        routePreload({
          '/': 'pages/DashboardPage.tsx',
          '/orders': 'pages/OrdersPage.tsx',
          '/reports': 'pages/ReportsPage.tsx',
          '/settings': 'pages/SettingsPage.tsx',
        }),
      !profiling &&
        visualizer({
          filename: fromRoot(`./reports/bundle/${app}-treemap.html`),
          title: `${app} bundle`,
          template: 'treemap',
          gzipSize: true,
          brotliSize: true,
        }),
    ],
    server: { port: app === 'baseline' ? 5173 : 5174, strictPort: true },
    build: {
      outDir: fromRoot(`./${profiling ? 'dist-profiling' : 'dist'}/${app}`),
      emptyOutDir: true,
      manifest: true, // chunk graph, read by scripts/bundle-report.ts
      chunkSizeWarningLimit: 4000,
      rolldownOptions: {
        output: {
          // Profiling builds keep function names, so React DevTools shows `OrderRow`
          // instead of minified names such as `k6`. Normal builds stay fully minified.
          keepNames: profiling,
          // Optimized only: long-lived framework code in its own chunk; it changes
          // rarely, so browsers keep it cached across deploys.
          codeSplitting:
            app === 'optimized'
              ? {
                  groups: [
                    { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/ },
                  ],
                }
              : true,
        },
      },
    },
  };
});
