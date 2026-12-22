# OrderScope: React rendering and loading performance

An admin analytics dashboard for an online store, with **10,000 orders** shown in a table, charts and reports.
It was built for Assignment 2 (Rendering Performance, Profiling, Memoization, Virtualization and Code Splitting).

The repository contains **two versions of the same application**:

| Version | Folder | What it is |
|---|---|---|
| Baseline (initial) | [`src/baseline`](src/baseline) | Straightforward code with typical performance problems |
| Optimized | [`src/optimized`](src/optimized) | The same features and the same markup, after optimization |

Both versions use the same data generator, styles and instrumentation from [`src/shared`](src/shared).
As a result, any difference in the measurements comes from the code alone.
The Git history also has the two stages as separate commits, tagged `v1-baseline` and `v2-optimized`.

> All data is synthetic and generated in the browser with a fixed seed, so every run sees the same 10,000 orders.

## Run it

You need Node.js 22.18 or later (the measurement scripts are TypeScript run directly by Node), and Google Chrome for the measurements.

```bash
npm install
npm run dev:baseline     # http://localhost:5173
npm run dev:optimized    # http://localhost:5174
```

Useful address parameters:

- `?rows=2000`: change the dataset size (default 10,000)
- `?hud=1`: show the on-screen performance readout (commits, render time, renders per component)

| Command | What it does |
|---|---|
| `npm run build` | Type-checks and builds both versions into `dist/` |
| `npm run build:profiling` | Builds both versions with React's profiling build into `dist-profiling/`, so `<Profiler>` works in production |
| `npm run serve` | Serves `dist/` (baseline on :4173, optimized on :4174) with gzip, like a real host. Add `-- --profiling` for the profiling builds |
| `npm run measure` | Runs every measurement below and writes the results to `reports/` (about 15 minutes) |
| `npm run measure:bundle` | Bundle sizes per route, from the Vite manifest |
| `npm run measure:runtime` | Scripted interaction benchmark in headless Chrome (`RUNS=5`, `CPU=1` throttling) |
| `npm run measure:lighthouse` | Lighthouse, desktop preset, both throttling modes (`RUNS=3`) |
| `npm run measure:lcp` | Prints paint and LCP timings with the LCP element for both builds |
| `npm run screenshots` | Screenshots of the HUD, treemaps, Lighthouse reports and charts (`docs/screenshots/`), plus Chrome traces (`reports/traces/`) |
| `npm run lint`, `npm run typecheck` | Static checks |

## The application

| Page | Content | Heavy part |
|---|---|---|
| Dashboard (`/`) | 4 KPI cards, revenue by month, orders by status, revenue by category, top customers. Region filter | Aggregations over 10,000 orders, Recharts |
| Orders (`/orders`) | Table of all orders with search, status and region filters, sorting, details panel with the customer's history | 10,000 rows × 9 columns |
| Reports (`/reports`) | Revenue per category and month, Excel export | Pivot calculation, ExcelJS (≈ 900 kB) |
| Settings (`/settings`) | Theme, display currency | – |

The header shows a "Last synced" clock that updates every second. This is a common dashboard feature, and in the baseline it is the largest source of unnecessary rendering.

## Performance problems in the baseline, and the fix for each

| # | Problem in `src/baseline` | Fix in `src/optimized` | Technique |
|---|---|---|---|
| 1 | One `AppContext` holds data, filters, selection, settings and the clock. The value is a new object on every render, so **every consumer re-renders every second** | Separate contexts: data (never changes), settings (memoized value), view state (`useReducer`, state and dispatch split). The clock lives in its own `LiveClock` component | Context splitting, state colocation |
| 2 | All 10,000 rows are in the DOM (≈ 190,000 nodes) | `react-window` `List` renders only the visible rows | Virtualization |
| 3 | `OrderRow` is not memoized and gets a new `onSelect` arrow on every render, so selecting one row re-renders all 10,000 | `React.memo(OrderRow)` with a `useCallback` handler; only the two rows that change re-render | `React.memo`, `useCallback` |
| 4 | Filtering, sorting, totals and the customer history are recomputed on every render, including each clock tick | `useMemo` chain: filter → sort → total; selection does not re-filter or re-sort | `useMemo` |
| 5 | Every dashboard widget filters and groups the full dataset itself; the pivot does 96 full scans | One `useMemo`'d single-pass `summarize()`; memoized widgets receive only their slice | `useMemo`, `React.memo`, better algorithms |
| 6 | Sort comparator parses dates and calls `localeCompare` for every comparison; the search lowercases every order on every keystroke | Timestamps, month and search text are computed once at load (`prepareOrders`); one shared `Intl.Collator` | Pre-computation |
| 7 | A new `Intl.NumberFormat` or `DateTimeFormat` is built for every formatted cell | Formatters are created once and cached | Caching |
| 8 | Every page, Recharts, ExcelJS and the whole of lodash are in one 1.7 MB bundle | `React.lazy` + `Suspense` per route, ExcelJS loaded on export intent, lodash replaced by native code, React in a long-lived vendor chunk, route prefetch on hover | Code splitting, lazy loading |
| 9 | (Introduced by step 8) The first visit showed the `Suspense` fallback, and React 19 holds content back about 300 ms after a fallback, so LCP got *worse* | A build plugin adds `modulepreload` for the current route's chunk only, and `main.tsx` waits for it before the first render (`routes.tsx`) | Route-aware preloading |

## Results

Production builds on an Apple M5 (10 cores, 16 GB RAM) in Google Chrome, 10,000 orders.
Runtime values are medians of 5 runs, and Lighthouse values medians of 3 runs (desktop preset).
Latency is measured from the input event to the next painted frame.
`npm run measure` regenerates these and about 30 more metrics, including render counts per component, in `reports/SUMMARY.md`.

| Metric | Baseline | Optimized | Improvement |
|---|---:|---:|---:|
| Lighthouse performance score, Dashboard / Orders | 63 / 64 | 100 / 100 | +58.7 % / +56.3 % |
| Lighthouse Total Blocking Time, Orders (simulated) | 13,744 ms | 0 ms | −100 % |
| Lighthouse Time to Interactive, Orders (simulated) | 17,682 ms | 201 ms | −98.9 % |
| Largest Contentful Paint, Dashboard (observed) | 282 ms | 100 ms | −64.5 % |
| Largest Contentful Paint, Orders (observed) | 815 ms | 59 ms | −92.8 % |
| JavaScript needed for `/` (gzip) | 485.5 kB | 214.6 kB | −55.8 % |
| JavaScript needed for `/orders` (gzip) | 485.5 kB | 94.2 kB | −80.6 % |
| Orders table on screen after navigation start | 850 ms | 49 ms | −94.2 % |
| DOM nodes on `/orders` | 190,200 | 698 | −99.6 % |
| JS heap on `/orders` after garbage collection | 38.0 MB | 6.4 MB | −83.1 % |
| Search: one keystroke (average of 6) | 173.2 ms | 8.3 ms | −95.2 % |
| Clear search (10,000 rows match again) | 756.5 ms | 13.6 ms | −98.2 % |
| Sort by total | 813.3 ms | 15.9 ms | −98.0 % |
| Select another row | 538.2 ms | 4.6 ms | −99.1 % |
| Filter by status | 419.9 ms | 11.4 ms | −97.3 % |
| Dashboard: change region | 89.2 ms | 32.8 ms | −63.2 % |
| React render time while idle for 5 s, Orders | 1,721 ms | 0.8 ms | −99.95 % |
| `OrderRow` renders while idle for 5 s | 50,000 | 0 | −100 % |

## How measurements are taken

- **Render counts.** Each component calls `countRender('Name')` ([`src/shared/perf/metrics.ts`](src/shared/perf/metrics.ts)). This shows exactly which components render and how often.
- **React commit time.** The whole app is wrapped in `<Profiler>`. In production this only reports data in the profiling build (`npm run build:profiling`), which the benchmark uses.
- **Interaction latency.** [`scripts/bench.ts`](scripts/bench.ts) sends real DOM events (input, change, click) and measures the time to the next painted frame. It also records long tasks, DOM nodes and JS heap through the Chrome DevTools Protocol. Each scenario runs 5 times and the median is reported.
- **Loading.** [`scripts/bundle-report.ts`](scripts/bundle-report.ts) follows the Vite manifest's chunk graph to calculate the JavaScript each route needs. [`scripts/lighthouse.ts`](scripts/lighthouse.ts) runs Lighthouse (desktop preset), and `rollup-plugin-visualizer` draws treemaps (`reports/bundle/*-treemap.html`, written by `npm run build`).
- **React DevTools.** Run `npm run build:profiling` and `npm run serve -- --profiling`, then open either version with the React DevTools extension and use Profiler ▸ record. Profiling builds keep component names, and the "Highlight updates when components render" option shows which components render.

## Project structure

```
src/
  shared/          data generator, types, styles, perf instrumentation (used by both)
  baseline/        initial version
  optimized/       optimized version
    state/         DataContext, SettingsContext, ViewStateContext (reducer)
    lib/           prepareOrders, analytics (single-pass), cached formatters, lazy Excel export
    orders/        virtualized table, memoized row, toolbar, details
    dashboard/     memoized widgets
    routes.tsx     lazy routes with preload(), shared by the router, hover prefetch and startup
scripts/           measurement scripts: bench, Lighthouse, bundle report, comparison, screenshots, LCP probe
```
