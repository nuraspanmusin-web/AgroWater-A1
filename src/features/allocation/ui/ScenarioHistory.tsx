import { Trash2 } from 'lucide-react';
import { STRATEGY_LABELS, type AllocationStrategy } from '@/domain/hydrology';
import type { Scenario } from '@/shared/api';
import { formatDate, formatDateTime, formatMoney, formatNumber, formatVolume, type VolumeUnit } from '@/shared/lib';
import { EmptyState } from '@/shared/ui';

export function ScenarioHistory({ items, volumeUnit, onDelete }: { items: readonly Scenario[]; volumeUnit: VolumeUnit; onDelete?: (id: string) => void }) {
  if (!items.length) return <EmptyState title="Сценариев пока нет" description="Сохраните расчёт, чтобы сравнивать варианты лимитов водозабора." />;
  return (
    <div className="stack stack--sm">
      {items.map((s) => {
        const best = [...s.summary].sort((a, b) => b.totalRevenue - a.totalRevenue)[0];
        return (
          <article key={s.id} className="scenario">
            <div className="row row--between">
              <b>{s.name}</b>
              {onDelete && (
                <button className="icon-btn icon-btn--sm" onClick={() => onDelete(s.id)} aria-label={`Удалить сценарий ${s.name}`}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <div className="faint" style={{ fontSize: 'var(--fs-xs)' }}>
              {formatDateTime(s.createdAt)} · {s.author} · модельная дата {formatDate(s.params.simulationDate)} · горизонт {s.params.horizonDays} дн.
            </div>
            <div className="scenario__stats">
              <span>
                Квота <b>{formatVolume(s.params.quota, volumeUnit)}</b>
              </span>
              {best && (
                <span>
                  Лучшая: <b>{STRATEGY_LABELS[best.strategy as AllocationStrategy]}</b> — {formatMoney(best.totalRevenue)}, Джейн{' '}
                  {formatNumber(best.fairness, 2)}
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
