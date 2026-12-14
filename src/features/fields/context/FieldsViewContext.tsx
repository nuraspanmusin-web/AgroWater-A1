import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import type { CropType, RegionId } from '@/domain/hydrology';
import type { MoistureStatus } from '@/domain/hydrology';

/**
 * Feature-scoped UI state (filters/sorting of the fields list).
 * It is NOT global: only the toolbar and the table of one page need it,
 * so it lives in a Context + useReducer instead of the Redux store
 * (state colocation: local → feature context → global store).
 */
export type SortKey = 'name' | 'area' | 'moisture' | 'priority';

export interface FieldsViewState {
  search: string;
  crop: CropType | 'all';
  region: RegionId | 'all';
  status: MoistureStatus | 'all';
  sort: { key: SortKey; dir: 'asc' | 'desc' };
}

type Action =
  | { type: 'search'; value: string }
  | { type: 'crop'; value: FieldsViewState['crop'] }
  | { type: 'region'; value: FieldsViewState['region'] }
  | { type: 'status'; value: FieldsViewState['status'] }
  | { type: 'sort'; key: SortKey }
  | { type: 'reset' };

export const initialFieldsView: FieldsViewState = { search: '', crop: 'all', region: 'all', status: 'all', sort: { key: 'name', dir: 'asc' } };

export function fieldsViewReducer(state: FieldsViewState, action: Action): FieldsViewState {
  switch (action.type) {
    case 'search':
      return { ...state, search: action.value };
    case 'crop':
      return { ...state, crop: action.value };
    case 'region':
      return { ...state, region: action.value };
    case 'status':
      return { ...state, status: action.value };
    case 'sort':
      return { ...state, sort: { key: action.key, dir: state.sort.key === action.key && state.sort.dir === 'asc' ? 'desc' : 'asc' } };
    case 'reset':
      return initialFieldsView;
  }
}

const Ctx = createContext<{ state: FieldsViewState; dispatch: Dispatch<Action> } | null>(null);

export function FieldsViewProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(fieldsViewReducer, initialFieldsView);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFieldsView() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFieldsView must be used inside <FieldsViewProvider>');
  return ctx;
}
