import { memo } from 'react';
import { countRender } from '@shared/perf/metrics';
import type { SortKey, SortState } from '@shared/types';
import { COLUMNS } from './columns';

export const GridHeader = memo(function GridHeader({ sort, onSort }: { sort: SortState; onSort: (key: SortKey) => void }) {
  countRender('GridHeader');
  return (
    <div className="grid-row grid-head">
      {COLUMNS.map((col) => (
        <div key={col.label} className={col.numeric ? 'num' : undefined}>
          <button type="button" onClick={() => onSort(col.key)} data-sort={col.label}>
            {col.label}
            {sort.key === col.key ? (sort.direction === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
        </div>
      ))}
    </div>
  );
});
