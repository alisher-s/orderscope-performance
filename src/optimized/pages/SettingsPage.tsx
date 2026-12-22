import { countRender } from '@shared/perf/metrics';
import type { Currency, Settings } from '@shared/types';
import { formatInteger } from '../lib/format';
import { useOrders } from '../state/DataContext';
import { useSettings } from '../state/SettingsContext';

export default function SettingsPage() {
  countRender('SettingsPage');
  const { settings, updateSettings } = useSettings();
  const orders = useOrders();
  return (
    <div className="card settings">
      <label>
        Theme
        <select
          className="field"
          value={settings.theme}
          onChange={(e) => updateSettings({ theme: e.target.value as Settings['theme'] })}
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <label>
        Display currency
        <select
          className="field"
          value={settings.currency}
          onChange={(e) => updateSettings({ currency: e.target.value as Currency })}
        >
          <option value="USD">US dollar</option>
          <option value="EUR">Euro</option>
          <option value="KZT">Kazakhstani tenge</option>
        </select>
      </label>
      <p className="muted">
        Dataset: {formatInteger(orders.length)} synthetic orders. Add <code>?rows=2000</code> to the address to change
        the size, or <code>?hud=1</code> to show the performance readout.
      </p>
    </div>
  );
}
