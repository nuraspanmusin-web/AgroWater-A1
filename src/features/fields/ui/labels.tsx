import { CROPS, IRRIGATION, REGIONS, SOILS, type CropType, type MoistureStatus } from '@/domain/hydrology';
import { Badge } from '@/shared/ui';

export function CropLabel({ crop }: { crop: CropType }) {
  return (
    <span className="row">
      <i className="crop-dot" style={{ background: CROPS[crop].color }} aria-hidden />
      {CROPS[crop].name}
    </span>
  );
}

const STATUS: Record<MoistureStatus, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  optimal: { label: 'Норма', tone: 'success' },
  attention: { label: 'Внимание', tone: 'warning' },
  stress: { label: 'Водный стресс', tone: 'danger' },
};

export function MoistureBadge({ status }: { status: MoistureStatus }) {
  return (
    <Badge tone={STATUS[status].tone} dot>
      {STATUS[status].label}
    </Badge>
  );
}

export const options = {
  crops: Object.entries(CROPS).map(([value, c]) => ({ value, label: c.name })),
  soils: Object.entries(SOILS).map(([value, s]) => ({ value, label: s.name })),
  irrigation: Object.entries(IRRIGATION).map(([value, i]) => ({ value, label: `${i.name} (КПД ${Math.round(i.efficiency * 100)} %)` })),
  regions: Object.entries(REGIONS).map(([value, r]) => ({ value, label: r.name })),
  priority: [
    { value: '1', label: '1 — высокий' },
    { value: '2', label: '2 — средний' },
    { value: '3', label: '3 — низкий' },
  ],
};
