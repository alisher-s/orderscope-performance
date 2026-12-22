import type { ProfilerOnRenderCallback } from 'react';

/**
 * Lightweight, framework-independent performance probe shared by both versions.
 *
 * - `countRender(name)` is called at the top of a component body and counts how
 *   many times that component rendered. This is how the benchmark finds the
 *   components responsible for unnecessary renders.
 * - `onRender` is passed to <Profiler>. It records every commit (duration and
 *   phase). Production builds only report it when built with PROFILE=1.
 * - `mark(name)` records a User Timing mark that the benchmark can read.
 *
 * Everything is stored on `window.__perf` so the Playwright benchmark can read
 * and reset it.
 */
export interface CommitRecord {
  id: string;
  phase: 'mount' | 'update' | 'nested-update';
  actualDuration: number;
  baseDuration: number;
  startTime: number;
  commitTime: number;
}

export interface PerfStore {
  renders: Record<string, number>;
  commits: CommitRecord[];
  version: string;
  reset(): void;
}

declare global {
  interface Window {
    __perf: PerfStore;
  }
}

function createStore(version: string): PerfStore {
  const store: PerfStore = {
    renders: {},
    commits: [],
    version,
    reset() {
      store.renders = {};
      store.commits = [];
    },
  };
  return store;
}

export function installPerf(version: string): PerfStore {
  window.__perf = createStore(version);
  return window.__perf;
}

export function countRender(name: string): void {
  const store = window.__perf;
  if (store) store.renders[name] = (store.renders[name] ?? 0) + 1;
}

export const onRender: ProfilerOnRenderCallback = (id, phase, actualDuration, baseDuration, startTime, commitTime) => {
  window.__perf?.commits.push({ id, phase, actualDuration, baseDuration, startTime, commitTime });
};

export function mark(name: string): void {
  performance.mark(name);
}
