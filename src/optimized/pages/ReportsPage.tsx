import { useCallback, useMemo, useState } from 'react';
import { MONTHS } from '@shared/data/reference';
import { countRender } from '@shared/perf/metrics';
import { revenuePivot } from '../lib/analytics';
import { formatMoney } from '../lib/format';
import { useOrders } from '../state/DataContext';
import { useSettings } from '../state/SettingsContext';

// Component-level lazy loading: the exporter (and ExcelJS behind it) is a separate chunk.
const loadExporter = () => import('../lib/exportExcel');

export default function ReportsPage() {
  countRender('ReportsPage');
  const orders = useOrders();
  const { currency } = useSettings().settings;
  const [exporting, setExporting] = useState(false);

  // useMemo + one pass over the data (the baseline does 96 full scans on every render).
  const pivot = useMemo(() => revenuePivot(orders), [orders]);
  const totals = useMemo(() => pivot.map((row) => row.months.reduce((a, b) => a + b, 0)), [pivot]);

  const handleExport = useCallback(async () => {
    setExporting(true);
    try {
      const { exportOrdersToExcel } = await loadExporter();
      await exportOrdersToExcel(orders, pivot);
    } finally {
      setExporting(false);
    }
  }, [orders, pivot]);

  return (
    <>
      <div className="toolbar">
        <p className="muted" style={{ margin: 0 }}>
          Revenue per category and month (excludes cancelled and returned orders).
        </p>
        <button
          type="button"
          className="btn btn--primary"
          onClick={handleExport}
          // Warm the chunk up while the pointer approaches the button.
          onPointerEnter={loadExporter}
          onFocus={loadExporter}
          disabled={exporting}
          style={{ marginLeft: 'auto' }}
        >
          {exporting ? 'Preparing…' : 'Export to Excel'}
        </button>
      </div>
      <div className="card pivot-wrap">
        <table className="simple-table" data-testid="pivot">
          <thead>
            <tr>
              <th>Category</th>
              {MONTHS.map((m) => (
                <th key={m} className="num">
                  {m}
                </th>
              ))}
              <th className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {pivot.map((row, r) => (
              <tr key={row.category}>
                <td>{row.category}</td>
                {row.months.map((value, i) => (
                  <td key={i} className="num">
                    {formatMoney(value, currency)}
                  </td>
                ))}
                <td className="num">
                  <strong>{formatMoney(totals[r]!, currency)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
