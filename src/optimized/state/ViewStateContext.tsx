import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from 'react';
import type { OrderFilters, Region, SortKey, SortState } from '@shared/types';

/**
 * OPTIMIZED: UI state that must survive navigation (filters, sort, selection,
 * dashboard region). State and dispatch are in separate contexts: `dispatch` is
 * stable, so components that only send actions never re-render because of state.
 * The reducer keeps unrelated slices referentially identical, which lets the
 * useMemo dependencies in the pages skip work (e.g. selecting a row does not
 * re-filter or re-sort).
 */
export interface ViewState {
  filters: OrderFilters;
  sort: SortState;
  selectedId: number | null;
  dashboardRegion: Region | 'all';
}

export type ViewAction =
  | { type: 'filters'; patch: Partial<OrderFilters> }
  | { type: 'sort'; key: SortKey }
  | { type: 'select'; id: number | null }
  | { type: 'dashboardRegion'; region: Region | 'all' };

const initialState: ViewState = {
  filters: { query: '', status: 'all', region: 'all' },
  sort: { key: 'createdAt', direction: 'desc' },
  selectedId: null,
  dashboardRegion: 'all',
};

export function viewReducer(state: ViewState, action: ViewAction): ViewState {
  switch (action.type) {
    case 'filters':
      return { ...state, filters: { ...state.filters, ...action.patch } };
    case 'sort':
      return {
        ...state,
        sort: {
          key: action.key,
          direction: state.sort.key === action.key && state.sort.direction === 'desc' ? 'asc' : 'desc',
        },
      };
    case 'select':
      return state.selectedId === action.id ? state : { ...state, selectedId: action.id };
    case 'dashboardRegion':
      return { ...state, dashboardRegion: action.region };
  }
}

const ViewStateContext = createContext<ViewState | null>(null);
const ViewDispatchContext = createContext<Dispatch<ViewAction> | null>(null);

export function ViewStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(viewReducer, initialState);
  return (
    <ViewDispatchContext.Provider value={dispatch}>
      <ViewStateContext.Provider value={state}>{children}</ViewStateContext.Provider>
    </ViewDispatchContext.Provider>
  );
}

export function useViewState(): ViewState {
  const value = useContext(ViewStateContext);
  if (!value) throw new Error('useViewState must be used inside <ViewStateProvider>');
  return value;
}

export function useViewDispatch(): Dispatch<ViewAction> {
  const value = useContext(ViewDispatchContext);
  if (!value) throw new Error('useViewDispatch must be used inside <ViewStateProvider>');
  return value;
}
