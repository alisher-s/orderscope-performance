import { Profiler, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { installPerf, onRender } from '@shared/perf/metrics';
import { mountPerfHud } from '@shared/perf/PerfHud';
import '@shared/styles.css';
import { App } from './App';
import { AppProvider } from './AppContext';

installPerf('baseline');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Profiler id="App" onRender={onRender}>
      <AppProvider>
        <App />
      </AppProvider>
    </Profiler>
  </StrictMode>,
);

mountPerfHud();
