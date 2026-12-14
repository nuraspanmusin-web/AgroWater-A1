import { FilterX, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CropType, MoistureStatus, RegionId } from '@/domain/hydrology';
import { useDebounce } from '@/shared/hooks';
import { Button } from '@/shared/ui';
import { useFieldsView } from '../context/FieldsViewContext';
import { options } from './labels';

/** Reads/writes the feature-scoped filter context; search input is debounced. */
export function FieldsToolbar({ total, shown }: { total: number; shown: number }) {
  const { state, dispatch } = useFieldsView();
  const [search, setSearch] = useState(state.search);
  const debounced = useDebounce(search, 250);

  useEffect(() => {
    dispatch({ type: 'search', value: debounced });
  }, [debounced, dispatch]);

  const filtered = state.crop !== 'all' || state.region !== 'all' || state.status !== 'all' || state.search !== '';

  return (
    <div className="toolbar">
      <label className="search-input">
        <span className="visually-hidden">Поиск по названию</span>
        <Search size={16} />
        <input className="input" placeholder="Поиск поля…" value={search} onChange={(e) => setSearch(e.target.value)} />
      </label>
      <select
        className="input input--auto"
        aria-label="Культура"
        value={state.crop}
        onChange={(e) => dispatch({ type: 'crop', value: e.target.value as CropType | 'all' })}
      >
        <option value="all">Все культуры</option>
        {options.crops.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <select
        className="input input--auto"
        aria-label="Регион"
        value={state.region}
        onChange={(e) => dispatch({ type: 'region', value: e.target.value as RegionId | 'all' })}
      >
        <option value="all">Все регионы</option>
        {options.regions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <select
        className="input input--auto"
        aria-label="Статус"
        value={state.status}
        onChange={(e) => dispatch({ type: 'status', value: e.target.value as MoistureStatus | 'all' })}
      >
        <option value="all">Любой статус</option>
        <option value="optimal">Норма</option>
        <option value="attention">Внимание</option>
        <option value="stress">Водный стресс</option>
      </select>
      {filtered && (
        <Button
          variant="ghost"
          size="sm"
          icon={<FilterX size={14} />}
          onClick={() => {
            setSearch('');
            dispatch({ type: 'reset' });
          }}
        >
          Сбросить
        </Button>
      )}
      <span className="faint toolbar__count" aria-live="polite">
        Показано {shown} из {total}
      </span>
    </div>
  );
}
