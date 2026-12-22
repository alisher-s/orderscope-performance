import { createServer, type Server } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

/**
 * Minimal production-like static server for the measurements:
 * gzip compression, long-term caching for hashed assets and SPA fallback to
 * index.html. Both versions are served the same way, so only the code differs.
 */
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

export const PORTS = { baseline: 4173, optimized: 4174 } as const;
export type AppName = keyof typeof PORTS;

export async function serveDir(root: string, port: number): Promise<Server> {
  const base = resolve(root);
  const cache = new Map<string, { body: Buffer; gz: Buffer }>();

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      let file = normalize(join(base, decodeURIComponent(url.pathname)));
      if (!file.startsWith(base)) {
        res.writeHead(403).end();
        return;
      }
      const isFile = await stat(file).then((s) => s.isFile(), () => false);
      if (!isFile) file = join(base, 'index.html'); // SPA fallback

      let entry = cache.get(file);
      if (!entry) {
        const body = await readFile(file);
        entry = { body, gz: gzipSync(body, { level: 9 }) };
        cache.set(file, entry);
      }
      const gzip = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
      const isAsset = file.includes(`${join(base, 'assets')}`);
      res.writeHead(200, {
        'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': isAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
        ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
        Vary: 'Accept-Encoding',
      });
      res.end(gzip ? entry.gz : entry.body);
    } catch (error) {
      res.writeHead(500).end(String(error));
    }
  });

  await new Promise<void>((ok, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', ok);
  });
  return server;
}
