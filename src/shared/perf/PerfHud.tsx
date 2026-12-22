import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

/**
 * On-screen readout of window.__perf, enabled with ?hud=1.
 * It is mounted in its own React root, outside the <Profiler>, so that it does
 * not add commits or renders to the numbers it shows.
 */
function Hud() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 500);
    return () => window.clearInterval(id);
  }, []);

  const { renders, commits, version } = window.__perf;
  const last = commits[commits.length - 1];
  const total = commits.reduce((sum, c) => sum + c.actualDuration, 0);
  const top = Object.entries(renders)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <div className="perf-hud" role="status" aria-label="Performance readout">
      <div className="perf-hud__title">
        <strong>{version}</strong>
        <button type="button" onClick={() => window.__perf.reset()}>
          reset
        </button>
      </div>
      <div>
        commits <b>{commits.length}</b> · render time <b>{total.toFixed(1)} ms</b>
      </div>
      <div>last commit {last ? `${last.actualDuration.toFixed(1)} ms` : '-'}</div>
      <table>
        <tbody>
          {top.map(([name, count]) => (
            <tr key={name}>
              <td>{name}</td>
              <td>{count.toLocaleString('en-US')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function mountPerfHud(): void {
  if (!new URLSearchParams(window.location.search).has('hud')) return;
  const host = document.createElement('div');
  document.body.appendChild(host);
  createRoot(host).render(<Hud />);
}
