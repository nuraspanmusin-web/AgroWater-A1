import type { TaskStatus, TaskType } from '@/shared/api';

export const STATUS_COLUMNS: ReadonlyArray<{ status: TaskStatus; title: string }> = [
  { status: 'planned', title: 'Запланировано' },
  { status: 'inProgress', title: 'В работе' },
  { status: 'done', title: 'Выполнено' },
];

export const TYPE_LABELS: Record<TaskType, string> = {
  irrigation: 'Полив',
  inspection: 'Обследование',
  maintenance: 'Обслуживание',
};
