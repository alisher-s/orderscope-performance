import { Profiler, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installPerf, onRender } from '@shared/perf/metrics';
import { mountPerfHud } from '@shared/perf/PerfHud';
import '@shared/styles.css';
import { App } from './App';
import { preloadCurrentRoute } from './routes';
import { DataProvider } from './state/DataContext';
import { SettingsProvider } from './state/SettingsContext';
import { ViewStateProvider } from './state/ViewStateContext';

installPerf('optimized');

// The current page's chunk is already downloading (modulepreload added by the
// route-preload plugin in vite.config.ts); wait for it so the first render shows
// the page instead of the Suspense fallback.
await preloadCurrentRoute();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Profiler id="App" onRender={onRender}>
      <DataProvider>
        <SettingsProvider>
          <ViewStateProvider>
            <App />
          </ViewStateProvider>
        </SettingsProvider>
      </DataProvider>
    </Profiler>
  </StrictMode>,
);

mountPerfHud();
