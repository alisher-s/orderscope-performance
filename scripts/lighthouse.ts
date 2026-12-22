/**
 * Lighthouse audit of both production builds (desktop preset).
 * Each page is audited RUNS times per throttling mode; the median run is kept as
 * JSON + HTML report.
 *
 * Two throttling modes are run:
 *  - simulate (Lighthouse's default, also the DevTools panel default): the primary
 *    comparison; Lantern estimates timings from an unthrottled trace.
 *  - devtools: the desktop network profile (40 ms RTT, 10 Mbit/s) is really applied
 *    and observed timings are reported. TTI/TBT are missing when the main thread
 *    never stays quiet for 5 s.
 *
 * Usage:  npm run build && node scripts/lighthouse.ts
 * Env:    RUNS=3, MODES=simulate,devtools
 * Output: reports/lighthouse/<mode>/<app>-<page>.report.html|json, reports/lighthouse/summary.json
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as chromeLauncher from 'chrome-launcher';
import lighthouse from 'lighthouse';
import desktopConfig from 'lighthouse/core/config/desktop-config.js';
import { computeMedianRun } from 'lighthouse/core/lib/median-run.js';
import { chromePath } from './lib/browser.ts';
import { PORTS, serveDir, type AppName } from './lib/server.ts';

const RUNS = Number(process.env.RUNS ?? 3);
type Mode = 'simulate' | 'devtools';
const MODES = (process.env.MODES ?? 'simulate,devtools').split(',') as Mode[];
const configFor = (mode: Mode) => ({ ...desktopConfig, settings: { ...desktopConfig.settings, throttlingMethod: mode } });
const APPS: AppName[] = ['baseline', 'optimized'];
const PAGES = { dashboard: '/', orders: '/orders' } as const;
const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));

type Lhr = Awaited<ReturnType<typeof lighthouse>> extends infer R ? (R extends { lhr: infer L } ? L : never) : never;

function pick(lhr: Lhr) {
  const audit = (id: string) => lhr.audits[id];
  const num = (id: string) => audit(id)?.numericValue ?? NaN;
  const details = audit('unused-javascript')?.details as { overallSavingsBytes?: number } | undefined;
  return {
    performanceScore: Math.round((lhr.categories.performance?.score ?? 0) * 100),
    fcpMs: num('first-contentful-paint'),
    lcpMs: num('largest-contentful-paint'),
    tbtMs: Number.isFinite(num('total-blocking-time')) ? num('total-blocking-time') : null,
    speedIndexMs: num('speed-index'),
    cls: num('cumulative-layout-shift'),
    /** null = TTI never reached (no 5 s window without long tasks). */
    ttiMs: Number.isFinite(num('interactive')) ? num('interactive') : null,
    totalByteWeightKB: num('total-byte-weight') / 1024,
    unusedJsKB: (details?.overallSavingsBytes ?? 0) / 1024,
    bootupTimeMs: num('bootup-time'),
    mainThreadWorkMs: num('mainthread-work-breakdown'),
  };
}

/**
 * Lighthouse's computeMedianRun needs a TTI value in every run. A page whose main
 * thread never stays quiet for 5 s (the baseline, because of its 1 s clock
 * re-rendering everything) has no TTI, so fall back to the median performance score.
 */
function medianRun(lhrs: Lhr[]): Lhr {
  try {
    return computeMedianRun(lhrs);
  } catch {
    const sorted = [...lhrs].sort((a, b) => (a.categories.performance?.score ?? 0) - (b.categories.performance?.score ?? 0));
    return sorted[Math.floor((sorted.length - 1) / 2)]!;
  }
}

const servers = await Promise.all(APPS.map((app) => serveDir(root(`dist/${app}`), PORTS[app])));
const chrome = await chromeLauncher.launch({ chromePath: chromePath(), chromeFlags: ['--headless=new'] });
const summary: Record<string, Record<string, Record<string, ReturnType<typeof pick>>>> = {};

try {
  for (const mode of MODES) {
    await mkdir(root(`reports/lighthouse/${mode}`), { recursive: true });
    summary[mode] = {};
    for (const app of APPS) {
      summary[mode][app] = {};
      for (const [name, path] of Object.entries(PAGES)) {
        const url = `http://localhost:${PORTS[app]}${path}`;
        const runs: { lhr: Lhr; report: string | string[] }[] = [];
        for (let i = 0; i < RUNS; i++) {
          process.stdout.write(`lighthouse ${mode} ${app} ${name} ${i + 1}/${RUNS}\r`);
          const result = await lighthouse(url, { port: chrome.port, output: ['json', 'html'], logLevel: 'error' }, configFor(mode));
          if (!result) throw new Error(`Lighthouse returned nothing for ${url}`);
          runs.push({ lhr: result.lhr, report: result.report });
        }
        const medianLhr = medianRun(runs.map((r) => r.lhr));
        const median = runs.find((r) => r.lhr === medianLhr)!;
        const [json, html] = median.report as string[];
        await writeFile(root(`reports/lighthouse/${mode}/${app}-${name}.report.json`), json!);
        await writeFile(root(`reports/lighthouse/${mode}/${app}-${name}.report.html`), html!);
        summary[mode][app][name] = pick(medianLhr);
        console.log(`lighthouse ${mode} ${app} ${name}: score ${summary[mode][app][name].performanceScore}`.padEnd(60));
      }
    }
  }
} finally {
  chrome.kill();
  for (const s of servers) s.close();
}

await writeFile(
  root('reports/lighthouse/summary.json'),
  JSON.stringify({ date: new Date().toISOString(), preset: 'desktop', runs: RUNS, summary }, null, 2),
);
console.log(JSON.stringify(summary, null, 2));
