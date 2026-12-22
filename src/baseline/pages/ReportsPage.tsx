import { useState } from 'react';
import { MONTHS } from '@shared/data/reference';
import { countRender } from '@shared/perf/metrics';
import { useApp } from '../AppContext';
import { revenuePivot } from '../lib/analytics';
import { exportOrdersToExcel } from '../lib/exportExcel';
import { formatMoney } from '../lib/format';

export function ReportsPage() {
  countRender('ReportsPage');
  const { orders, settings } = useApp();
  const [exporting, setExporting] = useState(false);
  // BASELINE: 8 categories × 12 months = 96 full scans of the dataset, on every render.
  const pivot = revenuePivot(orders);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportOrdersToExcel(orders, pivot);
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="toolbar">
        <p className="muted" style={{ margin: 0 }}>
          Revenue per category and month (excludes cancelled and returned orders).
        </p>
        <button type="button" className="btn btn--primary" onClick={handleExport} disabled={exporting} style={{ marginLeft: 'auto' }}>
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
            {pivot.map((row) => (
              <tr key={row.category}>
                <td>{row.category}</td>
                {row.months.map((value, i) => (
                  <td key={i} className="num">
                    {formatMoney(value, settings.currency)}
                  </td>
                ))}
                <td className="num">
                  <strong>{formatMoney(row.months.reduce((a, b) => a + b, 0), settings.currency)}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
