/**
 * Captures the screenshots used in the report:
 *  - both apps with the performance HUD (?hud=1) after 5 s idle and after typing a search
 *  - bundle treemaps (rollup-plugin-visualizer)
 *  - the top of each Lighthouse report
 *  - every comparison chart
 * and records a Chrome performance trace of a search keystroke per app, which
 * can be loaded in DevTools > Performance ("Load profile").
 *
 * Usage:  node scripts/screenshots.ts   (after npm run measure)
 * Output: docs/screenshots/*.png, reports/traces/*.json
 */
import { mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome } from './lib/browser.ts';
import { PORTS, serveDir, type AppName } from './lib/server.ts';

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const shots = (name: string) => root(`docs/screenshots/${name}.png`);
const APPS: AppName[] = ['baseline', 'optimized'];

await mkdir(root('docs/screenshots'), { recursive: true });
await mkdir(root('reports/traces'), { recursive: true });
const servers = await Promise.all(APPS.map((app) => serveDir(root(`dist-profiling/${app}`), PORTS[app])));
const browser = await launchChrome();

try {
  for (const app of APPS) {
    const base = `http://localhost:${PORTS[app]}`;
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

    // Dashboard after 5 s idle.
    await page.goto(`${base}/?hud=1`);
    await page.waitForSelector('.recharts-surface');
    await page.waitForTimeout(500);
    await page.evaluate(() => window.__perf.reset());
    await page.waitForTimeout(5000);
    await page.screenshot({ path: shots(`${app}-dashboard-idle-hud`) });

    // Orders page after 5 s idle.
    await page.goto(`${base}/orders?hud=1`);
    await page.waitForSelector('[data-id]');
    await page.waitForTimeout(800);
    await page.screenshot({ path: shots(`${app}-orders-load-hud`) });
    await page.evaluate(() => window.__perf.reset());
    await page.waitForTimeout(5000);
    await page.screenshot({ path: shots(`${app}-orders-idle-hud`) });

    // One search keystroke ("u"), traced.
    await page.evaluate(() => window.__perf.reset());
    await browser.startTracing(page, { path: root(`reports/traces/${app}-search-keystroke.json`), screenshots: true });
    await page.type('[data-testid=orders-search]', 'u');
    await page.waitForTimeout(1500);
    await browser.stopTracing();
    await page.screenshot({ path: shots(`${app}-orders-search-hud`) });

    // Selecting a row.
    await page.fill('[data-testid=orders-search]', '');
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.__perf.reset());
    await page.locator('[data-id]').nth(3).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: shots(`${app}-orders-select-hud`) });
    await page.close();
  }

  // Bundle treemaps.
  for (const app of APPS) {
    const page = await browser.newPage({ viewport: { width: 1400, height: 820 } });
    await page.goto(pathToFileURL(root(`reports/bundle/${app}-treemap.html`)).href);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: shots(`${app}-bundle-treemap`) });
    await page.close();
  }

  // Lighthouse reports (simulated throttling = primary comparison).
  for (const app of APPS) {
    for (const name of ['dashboard', 'orders']) {
      const page = await browser.newPage({ viewport: { width: 1100, height: 1250 } });
      await page.goto(pathToFileURL(root(`reports/lighthouse/simulate/${app}-${name}.report.html`)).href);
      await page.waitForSelector('.lh-gauge__percentage', { state: 'attached' });
      await page.waitForTimeout(800);
      await page.screenshot({ path: shots(`${app}-lighthouse-${name}`) });
      await page.close();
    }
  }

  // Charts.
  const page = await browser.newPage({ viewport: { width: 900, height: 800 }, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(root('reports/charts/index.html')).href);
  for (const id of await page.$$eval('figure', (els) => els.map((e) => e.id))) {
    await page.locator(`#${id} svg`).screenshot({ path: shots(`chart-${id}`) });
  }
  await page.close();
} finally {
  await browser.close();
  for (const s of servers) s.close();
}
console.log('Screenshots written to docs/screenshots/');
