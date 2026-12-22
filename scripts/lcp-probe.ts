// Diagnostic: prints paint and LCP timings (with the LCP element) for / and /orders of both builds.
import { fileURLToPath } from 'node:url';
import { launchChrome } from './lib/browser.ts';
import { PORTS, serveDir, type AppName } from './lib/server.ts';

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const APPS: AppName[] = ['baseline', 'optimized'];
const servers = await Promise.all(APPS.map((a) => serveDir(root(`dist/${a}`), PORTS[a])));
const browser = await launchChrome();
for (const app of APPS) {
  for (const path of ['/', '/orders']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.addInitScript(() => {
      (window as unknown as { __lcp: unknown[] }).__lcp = [];
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as (PerformanceEntry & { element?: Element; size?: number })[]) {
          (window as unknown as { __lcp: unknown[] }).__lcp.push({ t: Math.round(e.startTime), size: e.size, el: e.element ? `${e.element.tagName}.${e.element.className}`.slice(0, 50) : null });
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto(`http://localhost:${PORTS[app]}${path}`);
    await page.waitForTimeout(2500);
    const info = await page.evaluate(() => ({
      paints: performance.getEntriesByType('paint').map((p) => `${p.name}=${Math.round(p.startTime)}`),
      lcp: (window as unknown as { __lcp: unknown[] }).__lcp,
      longtasks: 0,
    }));
    console.log(app, path, JSON.stringify(info));
    await page.close();
  }
}
await browser.close();
for (const s of servers) s.close();
