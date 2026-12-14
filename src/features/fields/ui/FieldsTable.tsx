import { ArrowDownUp, Pencil, Trash2 } from 'lucide-react';
import { memo } from 'react';
import { Link } from 'react-router-dom';
import { cropPhase, IRRIGATION, REGIONS, STAGE_LABELS, type Field, type SoilWaterState } from '@/domain/hydrology';
import { formatNumber } from '@/shared/lib';
import { ProgressBar } from '@/shared/ui';
import type { SortKey } from '../context/FieldsViewContext';
import { CropLabel, MoistureBadge } from './labels';

export interface FieldRow {
  field: Field;
  water: SoilWaterState;
}

interface FieldsTableProps {
  rows: readonly FieldRow[];
  simulationDate: string;
  sortKey: SortKey;
  sortDir: 'asc' | 'desc';
  canEdit: boolean;
  canDelete: boolean;
  onSort: (key: SortKey) => void;
  onEdit: (field: Field) => void;
  onDelete: (field: Field) => void;
}

/** Pure presenter: receives ready-to-render rows and callbacks. Memoized to skip re-renders. */
export const FieldsTable = memo(function FieldsTable({
  rows,
  simulationDate,
  sortKey,
  sortDir,
  canEdit,
  canDelete,
  onSort,
  onEdit,
  onDelete,
}: FieldsTableProps) {
  const SortHeader = ({ k, children, num }: { k: SortKey; children: string; num?: boolean }) => (
    <th className={num ? 'num' : undefined} aria-sort={sortKey === k ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button className="sort" onClick={() => onSort(k)}>
        {children} <ArrowDownUp size={12} aria-hidden />
      </button>
    </th>
  );

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <SortHeader k="name">Поле</SortHeader>
            <th>Культура / фаза</th>
            <SortHeader k="area" num>
              Площадь, га
            </SortHeader>
            <th>Полив</th>
            <SortHeader k="moisture">Доступная влага</SortHeader>
            <th>Статус</th>
            <SortHeader k="priority" num>
              Приоритет
            </SortHeader>
            {(canEdit || canDelete) && <th className="num">Действия</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ field, water }) => {
            const phase = cropPhase(field.crop, field.plantingDate, simulationDate);
            return (
              <tr key={field.id}>
                <td>
                  <Link to={`/fields/${field.id}`} className="cell-strong">
                    {field.name}
                  </Link>
                  <div className="faint" style={{ fontSize: 'var(--fs-xs)' }}>
                    {REGIONS[field.region].name}
                  </div>
                </td>
                <td>
                  <CropLabel crop={field.crop} />
                  <div className="faint" style={{ fontSize: 'var(--fs-xs)' }}>
                    {STAGE_LABELS[phase.stage]} · Kc {formatNumber(phase.kc, 2)}
                  </div>
                </td>
                <td className="num">{formatNumber(field.area)}</td>
                <td className="nowrap">{IRRIGATION[field.irrigation].name}</td>
                <td style={{ minWidth: 150 }}>
                  <ProgressBar
                    value={water.availableShare}
                    marker={1 - water.depletionFraction}
                    tone={water.status === 'stress' ? 'danger' : water.status === 'attention' ? 'warning' : 'primary'}
                    label={`Доступная влага ${Math.round(water.availableShare * 100)} %`}
                  />
                  <div className="faint" style={{ fontSize: 'var(--fs-xs)', marginTop: 4 }}>
                    {Math.round(water.availableShare * 100)} % TAW · Dr {formatNumber(water.depletion)} мм
                  </div>
                </td>
                <td>
                  <MoistureBadge status={water.status} />
                </td>
                <td className="num">{field.priority}</td>
                {(canEdit || canDelete) && (
                  <td className="num nowrap">
                    {canEdit && (
                      <button className="icon-btn" onClick={() => onEdit(field)} aria-label={`Редактировать ${field.name}`}>
                        <Pencil size={16} />
                      </button>
                    )}
                    {canDelete && (
                      <button className="icon-btn" onClick={() => onDelete(field)} aria-label={`Удалить ${field.name}`}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});
