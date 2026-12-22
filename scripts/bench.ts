/**
 * Runtime benchmark: drives both production (profiling) builds through the same
 * scripted user scenarios in headless Chrome and records, per scenario:
 *
 *   latency    time from the input event to the next painted frame (ms)
 *   reactMs    total React commit time reported by <Profiler> (ms)
 *   commits    number of React commits
 *   renders    renders per component (from countRender) -> unnecessary renders
 *   longTasks  number and total blocking time (sum of task time over 50 ms)
 *
 * plus DOM size, JS heap and load timing for the Orders page.
 *
 * Usage:  npm run build:profiling && node scripts/bench.ts
 * Env:    RUNS=5 (repetitions; the median is reported), CPU=1 (CDP CPU throttling rate)
 * Output: reports/runtime/results.json and reports/runtime/results.md
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { cpus, totalmem } from 'node:os';
import { fileURLToPath } from 'node:url';
import type { CDPSession, Page } from 'playwright-core';
import { launchChrome } from './lib/browser.ts';
import { PORTS, serveDir, type AppName } from './lib/server.ts';

const RUNS = Number(process.env.RUNS ?? 5);
const CPU = Number(process.env.CPU ?? 1);
const IDLE_MS = 5000;
const APPS: AppName[] = ['baseline', 'optimized'];
const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));

interface Sample {
  latency: number;
  reactMs: number;
  commits: number;
  renders: Record<string, number>;
  longTasks: number;
  tbt: number;
}
type RunResult = Record<string, Sample | Record<string, number>>;

/** Installed before any page script runs: long-task observer and measuring helpers. */
const PAGE_HELPERS = `
  window.__bench = { longtasks: [] };
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__bench.longtasks.push({ start: e.startTime, duration: e.duration });
  }).observe({ type: 'longtask', buffered: true });

  const nextPaint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const settle = (ms) => new Promise((r) => setTimeout(r, ms));

  window.__bench.snapshot = (t0, latency) => {
    const commits = window.__perf.commits;
    const tasks = window.__bench.longtasks.filter((t) => t.start >= t0 - 1);
    return {
      latency,
      reactMs: commits.reduce((s, c) => s + c.actualDuration, 0),
      commits: commits.length,
      renders: { ...window.__perf.renders },
      longTasks: tasks.length,
      tbt: tasks.reduce((s, t) => s + Math.max(0, t.duration - 50), 0),
    };
  };

  // Runs an action, waits for the next frame to be painted and reports what happened.
  window.__bench.measure = async (action) => {
    window.__perf.reset();
    const t0 = performance.now();
    action();
    await nextPaint();
    const latency = performance.now() - t0;
    await settle(60); // let passive effects and follow-up commits finish
    return window.__bench.snapshot(t0, latency);
  };

  // Like measure, but waits until a selector exists (used for navigation, which may load a chunk).
  window.__bench.measureUntil = async (action, selector) => {
    window.__perf.reset();
    const t0 = performance.now();
    action();
    while (!document.querySelector(selector)) await new Promise((r) => requestAnimationFrame(r));
    await nextPaint();
    const latency = performance.now() - t0;
    await settle(60);
    return window.__bench.snapshot(t0, latency);
  };

  window.__bench.idle = async (ms) => {
    window.__perf.reset();
    const t0 = performance.now();
    await settle(ms);
    return window.__bench.snapshot(t0, 0);
  };

  // Sets an input/select value the way a user does, so React's onChange fires.
  window.__bench.setValue = (selector, value) => {
    const el = document.querySelector(selector);
    const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, value);
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
  };
`;

declare global {
  interface Window {
    __bench: {
      longtasks: { start: number; duration: number }[];
      measure(action: () => void): Promise<Sample>;
      measureUntil(action: () => void, selector: string): Promise<Sample>;
      idle(ms: number): Promise<Sample>;
      setValue(selector: string, value: string): void;
    };
  }
}

async function cdpMetrics(cdp: CDPSession): Promise<Record<string, number>> {
  await cdp.send('HeapProfiler.collectGarbage');
  const { metrics } = await cdp.send('Performance.getMetrics');
  const m = Object.fromEntries(metrics.map((x) => [x.name, x.value]));
  return { domNodes: m.Nodes ?? 0, jsHeapMB: (m.JSHeapUsedSize ?? 0) / 1048576 };
}

const typeQuery = (page: Page, text: string) =>
  page.evaluate(async (t) => {
    const samples = [];
    for (let i = 1; i <= t.length; i++) {
      samples.push(await window.__bench.measure(() => window.__bench.setValue('[data-testid=orders-search]', t.slice(0, i))));
    }
    return samples;
  }, text);

function averageSamples(samples: Sample[]): Sample & { maxLatency: number } {
  const n = samples.length;
  const renders: Record<string, number> = {};
  for (const s of samples) for (const [k, v] of Object.entries(s.renders)) renders[k] = (renders[k] ?? 0) + v / n;
  return {
    latency: samples.reduce((a, s) => a + s.latency, 0) / n,
    maxLatency: Math.max(...samples.map((s) => s.latency)),
    reactMs: samples.reduce((a, s) => a + s.reactMs, 0) / n,
    commits: samples.reduce((a, s) => a + s.commits, 0) / n,
    renders,
    longTasks: samples.reduce((a, s) => a + s.longTasks, 0),
    tbt: samples.reduce((a, s) => a + s.tbt, 0),
  };
}

async function runOnce(app: AppName): Promise<RunResult> {
  const browser = await launchChrome();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.addInitScript(PAGE_HELPERS);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const base = `http://localhost:${PORTS[app]}`;
  const result: RunResult = {};

  // 1. Cold load of the Orders page.
  await page.goto(`${base}/orders`);
  await page.waitForSelector('[data-id]');
  await page.waitForTimeout(800);
  const load = await page.evaluate(() => {
    const mounted = performance.getEntriesByName('orders-table-mounted')[0]?.startTime ?? NaN;
    const tasks = window.__bench.longtasks;
    return {
      tableMountedMs: mounted,
      loadLongTasks: tasks.length,
      loadTbt: tasks.reduce((s, t) => s + Math.max(0, t.duration - 50), 0),
      mountCommitMs: window.__perf.commits.reduce((s, c) => s + c.actualDuration, 0),
      orderRowRenders: window.__perf.renders.OrderRow ?? 0,
    };
  });
  result.ordersLoad = { ...load, ...(await cdpMetrics(cdp)) };

  // 2. Doing nothing for 5 s (the header clock keeps ticking).
  result.ordersIdle = await page.evaluate((ms) => window.__bench.idle(ms), IDLE_MS);

  // 3. Typing a search query, one keystroke at a time.
  result.searchKeystroke = averageSamples(await typeQuery(page, 'united'));

  // 4. Clearing the search (all 10,000 orders match again).
  result.clearSearch = await page.evaluate(() =>
    window.__bench.measure(() => window.__bench.setValue('[data-testid=orders-search]', '')),
  );

  // 5. Sorting by total.
  result.sortByTotal = await page.evaluate(() =>
    window.__bench.measure(() => document.querySelector<HTMLButtonElement>('[data-sort=Total]')!.click()),
  );

  // 6. Selecting a row (opens the details panel).
  result.selectRow = await page.evaluate(() =>
    window.__bench.measure(() => document.querySelectorAll<HTMLElement>('[data-id]')[3]!.click()),
  );

  // 7. Selecting another row while the panel is open.
  result.selectAnotherRow = await page.evaluate(() =>
    window.__bench.measure(() => document.querySelectorAll<HTMLElement>('[data-id]')[5]!.click()),
  );

  // 8. Filtering by status.
  result.statusFilter = await page.evaluate(() =>
    window.__bench.measure(() => window.__bench.setValue('[data-testid=orders-status]', 'Delivered')),
  );

  // 9. Orders -> Dashboard via the sidebar (may download the dashboard chunk).
  result.navToDashboard = await page.evaluate(() =>
    window.__bench.measureUntil(
      () => document.querySelector<HTMLAnchorElement>('a.nav-link[href="/"]')!.click(),
      '.recharts-surface',
    ),
  );
  await page.waitForTimeout(500);

  // 10. Dashboard idle.
  result.dashboardIdle = await page.evaluate((ms) => window.__bench.idle(ms), IDLE_MS);

  // 11. Changing the dashboard region.
  result.dashboardRegion = await page.evaluate(() =>
    window.__bench.measure(() => window.__bench.setValue('[data-testid=dashboard-region]', 'Europe')),
  );

  // 12. Dashboard -> Reports.
  result.navToReports = await page.evaluate(() =>
    window.__bench.measureUntil(
      () => document.querySelector<HTMLAnchorElement>('a.nav-link[href="/reports"]')!.click(),
      '[data-testid=pivot]',
    ),
  );

  // 13. Reports -> Orders (status filter "Delivered" is still active: ~6,200 rows).
  result.navToOrders = await page.evaluate(() =>
    window.__bench.measureUntil(
      () => document.querySelector<HTMLAnchorElement>('a.nav-link[href="/orders"]')!.click(),
      '[data-id]',
    ),
  );

  await browser.close();
  return result;
}

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
};

/** Median of every numeric field across runs (render counts included). */
function medianOf(runs: RunResult[]): RunResult {
  const out: RunResult = {};
  for (const scenario of Object.keys(runs[0]!)) {
    const first = runs[0]![scenario] as Record<string, unknown>;
    const merged: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(first)) {
      if (typeof value === 'number') {
        merged[key] = median(runs.map((r) => (r[scenario] as Record<string, number>)[key]!));
      } else if (value && typeof value === 'object') {
        const names = new Set(runs.flatMap((r) => Object.keys((r[scenario] as Sample).renders)));
        merged[key] = Object.fromEntries(
          [...names].map((n) => [n, median(runs.map((r) => (r[scenario] as Sample).renders[n] ?? 0))]),
        );
      }
    }
    out[scenario] = merged as RunResult[string];
  }
  return out;
}

const servers = await Promise.all(APPS.map((app) => serveDir(root(`dist-profiling/${app}`), PORTS[app])));
const results: Record<string, { median: RunResult; runs: RunResult[] }> = {};
try {
  for (const app of APPS) {
    const runs: RunResult[] = [];
    for (let i = 1; i <= RUNS; i++) {
      process.stdout.write(`${app}: run ${i}/${RUNS}\r`);
      runs.push(await runOnce(app));
    }
    results[app] = { median: medianOf(runs), runs };
    console.log(`${app}: ${RUNS} runs done`);
  }
} finally {
  for (const s of servers) s.close();
}

const environment = {
  date: new Date().toISOString(),
  cpu: cpus()[0]?.model,
  cores: cpus().length,
  memoryGB: Math.round(totalmem() / 1073741824),
  node: process.version,
  cpuThrottling: CPU,
  runs: RUNS,
  viewport: '1440x900',
};

await mkdir(root('reports/runtime'), { recursive: true });
await writeFile(root('reports/runtime/results.json'), JSON.stringify({ environment, results }, null, 2));

// Human-readable summary.
const b = results.baseline!.median;
const o = results.optimized!.median;
const pct = (before: number, after: number) => (before ? `${(((before - after) / before) * 100).toFixed(1)} %` : '–');
const f = (n: number, d = 1) => n.toFixed(d);
const rows: string[] = [];
for (const scenario of Object.keys(b)) {
  const bs = b[scenario] as Record<string, number> & { renders?: Record<string, number> };
  const os = o[scenario] as Record<string, number> & { renders?: Record<string, number> };
  if ('latency' in bs) {
    rows.push(
      `| ${scenario} | ${f(bs.latency!)} | ${f(os.latency!)} | ${pct(bs.latency!, os.latency!)} | ${f(bs.reactMs!)} | ${f(os.reactMs!)} | ${f(bs.commits!, 0)} / ${f(os.commits!, 0)} | ${f(bs.renders?.OrderRow ?? 0, 0)} / ${f(os.renders?.OrderRow ?? 0, 0)} | ${f(bs.tbt!, 0)} / ${f(os.tbt!, 0)} |`,
    );
  }
}
const bl = b.ordersLoad as Record<string, number>;
const ol = o.ordersLoad as Record<string, number>;
const md = `# Runtime benchmark (median of ${RUNS} runs)

Environment: ${environment.cpu}, ${environment.cores} cores, ${environment.memoryGB} GB RAM, Chrome headless, CPU throttling ${CPU}x, viewport 1440x900, ${new Date().toISOString().slice(0, 10)}.

## Orders page load

| Metric | Baseline | Optimized | Change |
|---|---:|---:|---:|
| Table mounted (ms after navigation start) | ${f(bl.tableMountedMs!)} | ${f(ol.tableMountedMs!)} | ${pct(bl.tableMountedMs!, ol.tableMountedMs!)} |
| React commit time during load (ms) | ${f(bl.mountCommitMs!)} | ${f(ol.mountCommitMs!)} | ${pct(bl.mountCommitMs!, ol.mountCommitMs!)} |
| Total blocking time during load (ms) | ${f(bl.loadTbt!, 0)} | ${f(ol.loadTbt!, 0)} | ${pct(bl.loadTbt!, ol.loadTbt!)} |
| OrderRow renders | ${f(bl.orderRowRenders!, 0)} | ${f(ol.orderRowRenders!, 0)} | ${pct(bl.orderRowRenders!, ol.orderRowRenders!)} |
| DOM nodes | ${f(bl.domNodes!, 0)} | ${f(ol.domNodes!, 0)} | ${pct(bl.domNodes!, ol.domNodes!)} |
| JS heap after GC (MB) | ${f(bl.jsHeapMB!)} | ${f(ol.jsHeapMB!)} | ${pct(bl.jsHeapMB!, ol.jsHeapMB!)} |

## Interactions

Latency = input event to next painted frame. searchKeystroke is the average of 6 keystrokes.

| Scenario | Latency baseline (ms) | Latency optimized (ms) | Improvement | React baseline (ms) | React optimized (ms) | Commits b / o | OrderRow renders b / o | TBT b / o (ms) |
|---|---:|---:|---:|---:|---:|---|---|---|
${rows.join('\n')}
`;
await writeFile(root('reports/runtime/results.md'), md);
console.log(md);
