import { memo, useEffect, useState } from 'react';
import { countRender } from '@shared/perf/metrics';
import { formatTime } from '../lib/format';

/**
 * OPTIMIZED: the ticking clock owns its state. Its once-per-second update
 * re-renders this tiny component only, not the whole application.
 */
export const LiveClock = memo(function LiveClock() {
  countRender('LiveClock');
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return <span>Last synced {formatTime(now)}</span>;
});
