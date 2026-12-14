import type { AllocationResult } from '@/domain/hydrology';
import { formatMoney, formatNumber, formatPercent, formatVolume, type VolumeUnit } from '@/shared/lib';
import { ProgressBar } from '@/shared/ui';

/** Per-field result of the selected strategy. */
export function AllocationTable({ result, volumeUnit }: { result: AllocationResult; volumeUnit: VolumeUnit }) {
  const rows = [...result.fields].sort((a, b) => b.marginalValue - a.marginalValue);
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Поле</th>
            <th className="num" title="Предельная ценность воды — порядок заполнения в оптимизации">
              ₸ / м³ (предельн.)
            </th>
            <th className="num">Потребность</th>
            <th className="num">Выделено</th>
            <th>Обеспеченность</th>
            <th className="num">Ya/Ym</th>
            <th className="num">Недобор, т</th>
            <th className="num">Потери</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((f) => (
            <tr key={f.fieldId}>
              <td className="cell-strong">{f.name}</td>
              <td className="num">{formatNumber(f.marginalValue)}</td>
              <td className="num">{formatVolume(f.demand, volumeUnit)}</td>
              <td className="num">{formatVolume(f.allocated, volumeUnit)}</td>
              <td style={{ minWidth: 140 }}>
                <div className="row">
                  <ProgressBar
                    value={f.coverage}
                    tone={f.coverage >= 0.95 ? 'success' : f.coverage >= 0.5 ? 'warning' : 'danger'}
                    label={`Обеспеченность ${f.name}`}
                  />
                  <span className="num" style={{ minWidth: 42 }}>
                    {formatPercent(f.coverage)}
                  </span>
                </div>
              </td>
              <td className="num">{formatPercent(f.relativeYield, 1)}</td>
              <td className="num">{formatNumber(f.yieldLossT, 1)}</td>
              <td className="num">{f.revenueLoss > 0 ? `−${formatMoney(f.revenueLoss)}` : '—'}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Итого</td>
            <td />
            <td className="num">{formatVolume(result.totalDemand, volumeUnit)}</td>
            <td className="num">{formatVolume(result.totalAllocated, volumeUnit)}</td>
            <td>{formatPercent(result.totalDemand ? result.totalAllocated / result.totalDemand : 1)}</td>
            <td className="num">{formatPercent(result.meanRelativeYield, 1)}</td>
            <td className="num">
              {formatNumber(
                result.fields.reduce((a, f) => a + f.yieldLossT, 0),
                1,
              )}
            </td>
            <td className="num">−{formatMoney(result.totalRevenueLoss)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
