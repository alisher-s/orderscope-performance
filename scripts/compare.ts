/**
 * Merges the three measurement outputs (bundle, runtime benchmark, Lighthouse)
 * into one before/after comparison with percentage improvements, and draws the
 * comparison charts as SVG.
 *
 * Usage:  node scripts/compare.ts   (after measure:bundle, measure:runtime, measure:lighthouse)
 * Output: reports/SUMMARY.md, reports/summary.json, reports/charts/*.svg, reports/charts/index.html
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const readJson = async <T>(p: string): Promise<T> => JSON.parse(await readFile(root(p), 'utf8')) as T;

type Num = Record<string, number>;
interface Scenario extends Num {
  latency: number;
  reactMs: number;
  commits: number;
  tbt: number;
}
interface Runtime {
  environment: Record<string, string | number>;
  results: Record<'baseline' | 'optimized', { median: Record<string, Scenario & { renders: Num }> }>;
}
type LhMetrics = Record<string, number | null> & { tbtMs: number | null; ttiMs: number | null };
interface Lighthouse {
  runs: number;
  summary: Record<'simulate' | 'devtools', Record<'baseline' | 'optimized', Record<'dashboard' | 'orders', LhMetrics>>>;
}
interface Size {
  raw: number;
  gzip: number;
  brotli: number;
}
type Bundle = Record<'baseline' | 'optimized', { total: Size; entry: Size; routes: Record<string, Size>; chunkCount: number }>;

const runtime = await readJson<Runtime>('reports/runtime/results.json');
const lh = await readJson<Lighthouse>('reports/lighthouse/summary.json');
const bundle = await readJson<Bundle>('reports/bundle/summary.json');
const B = runtime.results.baseline.median;
const O = runtime.results.optimized.median;

// ---------------------------------------------------------------- table rows

interface Row {
  group: string;
  metric: string;
  unit: string;
  baseline: number | null;
  optimized: number | null;
  /** true when a larger value is better (Lighthouse score). */
  higherIsBetter?: boolean;
  decimals?: number;
}

const kb = (n: number) => n / 1024;
const rows: Row[] = [];
const add = (r: Row) => rows.push(r);

// Loading
add({ group: 'Loading', metric: 'Initial JS for / (Dashboard), gzip', unit: 'kB', baseline: kb(bundle.baseline.routes['/']!.gzip), optimized: kb(bundle.optimized.routes['/']!.gzip) });
add({ group: 'Loading', metric: 'Initial JS for /orders, gzip', unit: 'kB', baseline: kb(bundle.baseline.routes['/orders']!.gzip), optimized: kb(bundle.optimized.routes['/orders']!.gzip) });
add({ group: 'Loading', metric: 'Initial JS for /orders, uncompressed', unit: 'kB', baseline: kb(bundle.baseline.routes['/orders']!.raw), optimized: kb(bundle.optimized.routes['/orders']!.raw) });
for (const page of ['dashboard', 'orders'] as const) {
  const b = lh.summary.simulate.baseline[page]!;
  const o = lh.summary.simulate.optimized[page]!;
  const label = page === 'dashboard' ? 'Dashboard' : 'Orders';
  add({ group: 'Lighthouse (desktop, simulated)', metric: `${label}: performance score`, unit: '/100', baseline: b.performanceScore!, optimized: o.performanceScore!, higherIsBetter: true, decimals: 0 });
  add({ group: 'Lighthouse (desktop, simulated)', metric: `${label}: Largest Contentful Paint`, unit: 'ms', baseline: b.lcpMs!, optimized: o.lcpMs!, decimals: 0 });
  add({ group: 'Lighthouse (desktop, simulated)', metric: `${label}: Total Blocking Time`, unit: 'ms', baseline: b.tbtMs, optimized: o.tbtMs, decimals: 0 });
  add({ group: 'Lighthouse (desktop, simulated)', metric: `${label}: Time to Interactive`, unit: 'ms', baseline: b.ttiMs, optimized: o.ttiMs, decimals: 0 });
  add({ group: 'Lighthouse (desktop, simulated)', metric: `${label}: JS execution time (bootup)`, unit: 'ms', baseline: b.bootupTimeMs!, optimized: o.bootupTimeMs!, decimals: 0 });
}
for (const page of ['dashboard', 'orders'] as const) {
  const b = lh.summary.devtools.baseline[page]!;
  const o = lh.summary.devtools.optimized[page]!;
  const label = page === 'dashboard' ? 'Dashboard' : 'Orders';
  add({ group: 'Lighthouse (desktop, DevTools throttling, observed)', metric: `${label}: First Contentful Paint`, unit: 'ms', baseline: b.fcpMs!, optimized: o.fcpMs!, decimals: 0 });
  add({ group: 'Lighthouse (desktop, DevTools throttling, observed)', metric: `${label}: Largest Contentful Paint`, unit: 'ms', baseline: b.lcpMs!, optimized: o.lcpMs!, decimals: 0 });
  add({ group: 'Lighthouse (desktop, DevTools throttling, observed)', metric: `${label}: Time to Interactive`, unit: 'ms', baseline: b.ttiMs, optimized: o.ttiMs, decimals: 0 });
}

// Orders page load (runtime benchmark)
const bl = B.ordersLoad!;
const ol = O.ordersLoad!;
add({ group: 'Orders page load', metric: 'Table mounted after navigation start', unit: 'ms', baseline: bl.tableMountedMs!, optimized: ol.tableMountedMs!, decimals: 0 });
add({ group: 'Orders page load', metric: 'React commit time', unit: 'ms', baseline: bl.mountCommitMs!, optimized: ol.mountCommitMs! });
add({ group: 'Orders page load', metric: 'Total blocking time (long tasks > 50 ms)', unit: 'ms', baseline: bl.loadTbt!, optimized: ol.loadTbt!, decimals: 0 });
add({ group: 'Orders page load', metric: 'OrderRow components rendered', unit: '', baseline: bl.orderRowRenders!, optimized: ol.orderRowRenders!, decimals: 0 });
add({ group: 'Orders page load', metric: 'DOM nodes', unit: '', baseline: bl.domNodes!, optimized: ol.domNodes!, decimals: 0 });
add({ group: 'Orders page load', metric: 'JS heap after GC', unit: 'MB', baseline: bl.jsHeapMB!, optimized: ol.jsHeapMB! });

// Interactions
const INTERACTIONS: [string, string][] = [
  ['searchKeystroke', 'Search: one keystroke (avg of 6)'],
  ['clearSearch', 'Clear search (10,000 rows match)'],
  ['sortByTotal', 'Sort by total'],
  ['selectRow', 'Select a row (open details)'],
  ['selectAnotherRow', 'Select another row'],
  ['statusFilter', 'Filter by status'],
  ['dashboardRegion', 'Dashboard: change region'],
  ['navToDashboard', 'Navigate Orders → Dashboard'],
  ['navToOrders', 'Navigate Reports → Orders'],
];
for (const [key, label] of INTERACTIONS) {
  add({ group: 'Interaction latency (input → next paint)', metric: label, unit: 'ms', baseline: B[key]!.latency, optimized: O[key]!.latency });
}
for (const [key, label] of INTERACTIONS) {
  add({ group: 'React render work per interaction (Profiler actualDuration)', metric: label, unit: 'ms', baseline: B[key]!.reactMs, optimized: O[key]!.reactMs });
}

// Idle
for (const [key, label] of [['ordersIdle', 'Orders page'], ['dashboardIdle', 'Dashboard']] as const) {
  add({ group: 'Idle for 5 s (clock ticking)', metric: `${label}: React render time`, unit: 'ms', baseline: B[key]!.reactMs, optimized: O[key]!.reactMs });
  add({ group: 'Idle for 5 s (clock ticking)', metric: `${label}: total blocking time`, unit: 'ms', baseline: B[key]!.tbt, optimized: O[key]!.tbt, decimals: 0 });
}
add({ group: 'Idle for 5 s (clock ticking)', metric: 'Orders page: OrderRow renders', unit: '', baseline: B.ordersIdle!.renders.OrderRow ?? 0, optimized: O.ordersIdle!.renders.OrderRow ?? 0, decimals: 0 });

// ------------------------------------------------------------------ markdown

const improvement = (r: Row): number | null => {
  if (r.baseline == null || r.optimized == null || r.baseline === 0) return null;
  return r.higherIsBetter ? ((r.optimized - r.baseline) / r.baseline) * 100 : ((r.baseline - r.optimized) / r.baseline) * 100;
};
const fmt = (v: number | null, d = 1) =>
  v == null ? 'not reached' : v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtPct = (r: Row) => {
  const p = improvement(r);
  if (p == null) return r.baseline == null ? 'baseline never interactive' : '–';
  return `${r.higherIsBetter ? '+' : '−'}${Math.abs(p).toFixed(1)} %`;
};

let md = `# Before / after comparison

Generated by \`scripts/compare.ts\` from \`reports/bundle\`, \`reports/runtime\` and \`reports/lighthouse\`.

Environment: ${runtime.environment.cpu}, ${runtime.environment.cores} cores, ${runtime.environment.memoryGB} GB RAM, Google Chrome (headless), Node ${runtime.environment.node}.
Runtime benchmark: median of ${runtime.environment.runs} runs, CPU throttling ${runtime.environment.cpuThrottling}x, viewport ${runtime.environment.viewport}, 10,000 orders.
Lighthouse: desktop preset, median of ${lh.runs} runs per page.
"Change" is the improvement: a reduction for times and sizes, an increase for the Lighthouse score.
`;
let group = '';
for (const r of rows) {
  if (r.group !== group) {
    group = r.group;
    md += `\n## ${group}\n\n| Metric | Unit | Baseline | Optimized | Change |\n|---|---|---:|---:|---:|\n`;
  }
  md += `| ${r.metric} | ${r.unit} | ${fmt(r.baseline, r.decimals)} | ${fmt(r.optimized, r.decimals)} | ${fmtPct(r)} |\n`;
}

// Unnecessary renders: per component, in the idle and selection scenarios.
const renderTable = (title: string, key: string) => {
  const names = [...new Set([...Object.keys(B[key]!.renders), ...Object.keys(O[key]!.renders)])].sort(
    (a, b) => (B[key]!.renders[b] ?? 0) - (B[key]!.renders[a] ?? 0),
  );
  let t = `\n### ${title}\n\n| Component | Baseline renders | Optimized renders |\n|---|---:|---:|\n`;
  for (const n of names) t += `| ${n} | ${fmt(B[key]!.renders[n] ?? 0, 0)} | ${fmt(O[key]!.renders[n] ?? 0, 0)} |\n`;
  return t;
};
md += `\n## Which components render (render counts per scenario)\n`;
md += renderTable('Orders page, 5 s without any input', 'ordersIdle');
md += renderTable('Dashboard, 5 s without any input', 'dashboardIdle');
md += renderTable('Selecting a second row', 'selectAnotherRow');
md += renderTable('One search keystroke (average)', 'searchKeystroke');

await writeFile(root('reports/SUMMARY.md'), md);
await writeFile(root('reports/summary.json'), JSON.stringify(rows, null, 2));

// -------------------------------------------------------------------- charts
// Paired horizontal bars, one chart per unit (never a dual axis).
// Series colours: validated categorical slots 1 and 2 on a white surface.

const C = { baseline: '#257de0', optimized: '#f47230', ink: '#191919', ink2: '#666666', grid: '#e7e7e7', surface: '#ffffff' };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function bar(x: number, y: number, w: number, h: number, fill: string): string {
  // Anchored to the baseline on the left, 4px rounded data end on the right.
  if (w <= 0) return '';
  const r = Math.min(4, w, h / 2);
  return `<path d="M${x},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x} Z" fill="${fill}"/>`;
}

function niceMax(v: number): number {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function pairedBars(opts: { title: string; subtitle: string; unit: string; items: [string, number, number][]; decimals?: number }): string {
  const W = 820;
  const labelW = 250;
  const plotW = W - labelW - 90;
  const barH = 14;
  const groupH = barH * 2 + 2 + 18; // two bars, 2px surface gap, spacing
  const top = 86;
  const H = top + opts.items.length * groupH + 30;
  const max = niceMax(Math.max(...opts.items.flatMap(([, b, o]) => [b, o]), 1));
  const scale = (v: number) => (v / max) * plotW;
  const d = opts.decimals ?? 0;
  const num = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, system-ui, -apple-system, Segoe UI, sans-serif">`;
  s += `<rect width="${W}" height="${H}" fill="${C.surface}"/>`;
  s += `<text x="16" y="28" font-size="17" font-weight="600" fill="${C.ink}">${esc(opts.title)}</text>`;
  s += `<text x="16" y="48" font-size="12.5" fill="${C.ink2}">${esc(opts.subtitle)}</text>`;
  // legend
  s += `<rect x="16" y="60" width="12" height="12" rx="2" fill="${C.baseline}"/><text x="34" y="70.5" font-size="12.5" fill="${C.ink}">Baseline</text>`;
  s += `<rect x="104" y="60" width="12" height="12" rx="2" fill="${C.optimized}"/><text x="122" y="70.5" font-size="12.5" fill="${C.ink}">Optimized</text>`;
  // gridlines + ticks
  for (let i = 0; i <= 4; i++) {
    const x = labelW + (plotW * i) / 4;
    s += `<line x1="${x}" y1="${top - 6}" x2="${x}" y2="${H - 26}" stroke="${C.grid}" stroke-width="1"/>`;
    s += `<text x="${x}" y="${H - 10}" font-size="11" fill="${C.ink2}" text-anchor="middle">${num((max * i) / 4)}${opts.unit ? ` ${opts.unit}` : ''}</text>`;
  }
  opts.items.forEach(([label, b, o], i) => {
    const y = top + i * groupH;
    s += `<text x="${labelW - 12}" y="${y + barH + 5}" font-size="12.5" fill="${C.ink}" text-anchor="end">${esc(label)}</text>`;
    s += bar(labelW, y, scale(b), barH, C.baseline);
    s += bar(labelW, y + barH + 2, Math.max(scale(o), o > 0 ? 1.5 : 0), barH, C.optimized);
    s += `<text x="${labelW + scale(b) + 6}" y="${y + barH - 3}" font-size="11.5" fill="${C.ink}">${num(b)}</text>`;
    s += `<text x="${labelW + Math.max(scale(o), 1.5) + 6}" y="${y + barH * 2 - 1}" font-size="11.5" fill="${C.ink}">${num(o)}</text>`;
  });
  return `${s}</svg>`;
}

const charts: Record<string, string> = {
  'initial-js': pairedBars({
    title: 'JavaScript needed to render each page',
    subtitle: 'gzip kB, including the lazy chunk of the page (lower is better)',
    unit: 'kB',
    items: (['/', '/orders', '/reports', '/settings'] as const).map((r) => [
      r === '/' ? '/ (Dashboard)' : r,
      kb(bundle.baseline.routes[r]!.gzip),
      kb(bundle.optimized.routes[r]!.gzip),
    ]),
  }),
  'interaction-latency': pairedBars({
    title: 'Interaction latency',
    subtitle: 'ms from input event to next painted frame, median of 5 runs (lower is better)',
    unit: 'ms',
    items: INTERACTIONS.map(([k, label]) => [label, B[k]!.latency, O[k]!.latency]),
  }),
  'idle-render': pairedBars({
    title: 'Work done while the user does nothing (5 s)',
    subtitle: 'ms of React render time caused by the header clock (lower is better)',
    unit: 'ms',
    items: [
      ['Orders page', B.ordersIdle!.reactMs, O.ordersIdle!.reactMs],
      ['Dashboard', B.dashboardIdle!.reactMs, O.dashboardIdle!.reactMs],
    ],
  }),
  'lighthouse-score': pairedBars({
    title: 'Lighthouse performance score',
    subtitle: 'desktop preset, simulated throttling, median of 3 runs (higher is better)',
    unit: '',
    items: [
      ['Dashboard', lh.summary.simulate.baseline.dashboard.performanceScore!, lh.summary.simulate.optimized.dashboard.performanceScore!],
      ['Orders', lh.summary.simulate.baseline.orders.performanceScore!, lh.summary.simulate.optimized.orders.performanceScore!],
    ],
  }),
  'lighthouse-tbt': pairedBars({
    title: 'Lighthouse Total Blocking Time',
    subtitle: 'ms, desktop preset, simulated throttling (lower is better)',
    unit: 'ms',
    items: [
      ['Dashboard', lh.summary.simulate.baseline.dashboard.tbtMs ?? 0, lh.summary.simulate.optimized.dashboard.tbtMs ?? 0],
      ['Orders', lh.summary.simulate.baseline.orders.tbtMs ?? 0, lh.summary.simulate.optimized.orders.tbtMs ?? 0],
    ],
  }),
  'orders-load': pairedBars({
    title: 'Orders page: cold load',
    subtitle: 'ms, median of 5 runs (lower is better)',
    unit: 'ms',
    items: [
      ['Table mounted after navigation', bl.tableMountedMs!, ol.tableMountedMs!],
      ['React commit time', bl.mountCommitMs!, ol.mountCommitMs!],
      ['Total blocking time', bl.loadTbt!, ol.loadTbt!],
    ],
  }),
  'orders-memory': pairedBars({
    title: 'Orders page: memory',
    subtitle: 'JS heap after garbage collection, MB (lower is better)',
    unit: 'MB',
    decimals: 1,
    items: [['JS heap', bl.jsHeapMB!, ol.jsHeapMB!]],
  }),
};

await mkdir(root('reports/charts'), { recursive: true });
for (const [name, svg] of Object.entries(charts)) await writeFile(root(`reports/charts/${name}.svg`), svg);
await writeFile(
  root('reports/charts/index.html'),
  `<!doctype html><meta charset="utf-8"><title>Charts</title><body style="margin:0;background:#f9f9f9">${Object.entries(charts)
    .map(([n, svg]) => `<figure id="${n}" style="margin:16px;display:inline-block">${svg}</figure>`)
    .join('')}</body>`,
);

console.log(md);
