import { existsSync } from 'node:fs';
import { chromium, type Browser } from 'playwright-core';

/** Uses the locally installed Google Chrome (no browser download needed). */
export function chromePath(): string {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean) as string[];
  const found = candidates.find((p) => existsSync(p));
  if (!found) throw new Error('Google Chrome not found. Set CHROME_PATH to its executable.');
  return found;
}

export function launchChrome(): Promise<Browser> {
  return chromium.launch({
    executablePath: chromePath(),
    headless: true,
    args: ['--enable-precise-memory-info', '--disable-extensions'],
  });
}
