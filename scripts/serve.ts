/**
 * Serves both production builds side by side:
 *   baseline  -> http://localhost:4173
 *   optimized -> http://localhost:4174
 * Pass --profiling to serve the PROFILE=1 builds (React Profiler data in production).
 */
import { fileURLToPath } from 'node:url';
import { PORTS, serveDir } from './lib/server.ts';

const dist = process.argv.includes('--profiling') ? 'dist-profiling' : 'dist';
for (const [app, port] of Object.entries(PORTS)) {
  await serveDir(fileURLToPath(new URL(`../${dist}/${app}`, import.meta.url)), port);
  console.log(`${app.padEnd(10)} http://localhost:${port}  (${dist}/${app})`);
}
