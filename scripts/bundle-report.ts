/**
 * Bundle analysis of both production builds, from Vite's build manifest.
 *
 * For each route it follows the chunk graph and adds up the JavaScript the
 * browser must download before the page can render:
 *   entry chunk + its static imports + the route's lazy chunk + its static imports.
 * Sizes are reported raw, gzip (level 9) and brotli.
 *
 * Usage:  npm run build && node scripts/bundle-report.ts
 * Output: reports/bundle/summary.json and reports/bundle/summary.md
 *         (the treemaps reports/bundle/<app>-treemap.html are written by the build)
 */
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

interface ManifestChunk {
  file: string;
  src?: string;
  isEntry?: boolean;
  isDynamicEntry?: boolean;
  imports?: string[];
  dynamicImports?: string[];
  css?: string[];
}
type Manifest = Record<string, ManifestChunk>;

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const ROUTES = {
  '/': 'pages/DashboardPage.tsx',
  '/orders': 'pages/OrdersPage.tsx',
  '/reports': 'pages/ReportsPage.tsx',
  '/settings': 'pages/SettingsPage.tsx',
} as const;

interface Size {
  raw: number;
  gzip: number;
  brotli: number;
}
const kb = (n: number) => Math.round((n / 1024) * 10) / 10;

async function sizeOf(dir: string, file: string): Promise<Size> {
  const buf = await readFile(join(dir, file));
  return { raw: buf.length, gzip: gzipSync(buf, { level: 9 }).length, brotli: brotliCompressSync(buf).length };
}

function staticClosure(manifest: Manifest, key: string, seen = new Set<string>()): Set<string> {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const dep of manifest[key]?.imports ?? []) staticClosure(manifest, dep, seen);
  return seen;
}

async function analyze(app: 'baseline' | 'optimized') {
  const dir = root(`dist/${app}`);
  const manifest = JSON.parse(await readFile(join(dir, '.vite/manifest.json'), 'utf8')) as Manifest;
  const entryKey = Object.keys(manifest).find((k) => manifest[k]!.isEntry)!;

  const files = (await readdir(join(dir, 'assets'))).filter((f) => f.endsWith('.js'));
  const chunks: (Size & { file: string })[] = [];
  for (const f of files) chunks.push({ file: f, ...(await sizeOf(dir, `assets/${f}`)) });
  chunks.sort((a, b) => b.raw - a.raw);
  const byFile = new Map(chunks.map((c) => [`assets/${c.file}`, c]));
  const sum = (keys: Iterable<string>): Size => {
    const total = { raw: 0, gzip: 0, brotli: 0 };
    for (const k of keys) {
      const c = byFile.get(manifest[k]!.file);
      if (!c) continue;
      total.raw += c.raw;
      total.gzip += c.gzip;
      total.brotli += c.brotli;
    }
    return total;
  };

  const entryClosure = staticClosure(manifest, entryKey);
  const routes: Record<string, Size & { chunks: string[] }> = {};
  for (const [path, src] of Object.entries(ROUTES)) {
    const routeKey = Object.keys(manifest).find((k) => k.endsWith(src));
    const keys = new Set(entryClosure);
    // In the baseline the page is part of the entry chunk, so there is nothing to add.
    if (routeKey && manifest[routeKey]!.isDynamicEntry) for (const k of staticClosure(manifest, routeKey)) keys.add(k);
    routes[path] = { ...sum(keys), chunks: [...keys].map((k) => manifest[k]!.file.replace('assets/', '')) };
  }

  const total = chunks.reduce((t, c) => ({ raw: t.raw + c.raw, gzip: t.gzip + c.gzip, brotli: t.brotli + c.brotli }), { raw: 0, gzip: 0, brotli: 0 });
  const exceljsChunk = chunks.find((c) => c.file.startsWith('exceljs'));
  return {
    chunkCount: chunks.length,
    total,
    entry: sum(entryClosure),
    routes,
    largestChunk: chunks[0],
    lazyExcelJs: exceljsChunk ?? null,
    chunks,
  };
}

const result = { baseline: await analyze('baseline'), optimized: await analyze('optimized') };
await mkdir(root('reports/bundle'), { recursive: true });
await writeFile(root('reports/bundle/summary.json'), JSON.stringify(result, null, 2));

const pct = (b: number, o: number) => `${(((b - o) / b) * 100).toFixed(1)} %`;
const line = (label: string, b: Size, o: Size) =>
  `| ${label} | ${kb(b.raw)} | ${kb(o.raw)} | ${kb(b.gzip)} | ${kb(o.gzip)} | ${pct(b.gzip, o.gzip)} |`;
const { baseline: B, optimized: O } = result;
const md = `# Bundle analysis

| JavaScript | Baseline raw (kB) | Optimized raw (kB) | Baseline gzip (kB) | Optimized gzip (kB) | Gzip reduction |
|---|---:|---:|---:|---:|---:|
${line('Entry chunk(s) (before any route)', B.entry, O.entry)}
${Object.keys(ROUTES)
  .map((r) => line(`Needed to render ${r}`, B.routes[r]!, O.routes[r]!))
  .join('\n')}
| All JavaScript (sum of chunks) | ${kb(B.total.raw)} | ${kb(O.total.raw)} | ${kb(B.total.gzip)} | ${kb(O.total.gzip)} | ${pct(B.total.gzip, O.total.gzip)} |

Chunks: baseline ${B.chunkCount}, optimized ${O.chunkCount}.

## Optimized chunks

| Chunk | raw (kB) | gzip (kB) | brotli (kB) |
|---|---:|---:|---:|
${O.chunks.map((c) => `| ${c.file} | ${kb(c.raw)} | ${kb(c.gzip)} | ${kb(c.brotli)} |`).join('\n')}

## Baseline chunks

| Chunk | raw (kB) | gzip (kB) | brotli (kB) |
|---|---:|---:|---:|
${B.chunks.map((c) => `| ${c.file} | ${kb(c.raw)} | ${kb(c.gzip)} | ${kb(c.brotli)} |`).join('\n')}
`;
await writeFile(root('reports/bundle/summary.md'), md);
console.log(md);
