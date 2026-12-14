import { ChevronLeft, ChevronRight, Droplets, Trash2 } from 'lucide-react';
import { memo, useState } from 'react';
import type { IrrigationTask, TaskStatus } from '@/shared/api';
import { cn, formatDate, formatVolume, type VolumeUnit } from '@/shared/lib';
import { Badge } from '@/shared/ui';
import { STATUS_COLUMNS, TYPE_LABELS } from './taskMeta';

interface TaskBoardProps {
  columns: Record<TaskStatus, readonly IrrigationTask[]>;
  fieldName: (id: string) => string;
  today: string;
  volumeUnit: VolumeUnit;
  canEdit: boolean;
  onMove: (id: string, status: TaskStatus) => void;
  onDelete: (task: IrrigationTask) => void;
}

const ORDER: TaskStatus[] = ['planned', 'inProgress', 'done'];

/** Kanban board presenter: HTML5 drag & drop + keyboard-accessible move buttons. */
export function TaskBoard({ columns, fieldName, today, volumeUnit, canEdit, onMove, onDelete }: TaskBoardProps) {
  const [over, setOver] = useState<TaskStatus | null>(null);
  return (
    <div className="kanban">
      {STATUS_COLUMNS.map(({ status, title }) => (
        <section
          key={status}
          className={cn('kanban__col', over === status && 'is-over')}
          aria-label={title}
          onDragOver={(e) => {
            if (!canEdit) return;
            e.preventDefault();
            setOver(status);
          }}
          onDragLeave={() => setOver(null)}
          onDrop={(e) => {
            const id = e.dataTransfer.getData('text/task-id');
            setOver(null);
            if (id) onMove(id, status);
          }}
        >
          <header className="kanban__head">
            <span className={cn('kanban__dot', `kanban__dot--${status}`)} />
            {title}
            <span className="tabs__count">{columns[status].length}</span>
          </header>
          <div className="kanban__list">
            {columns[status].map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                fieldName={fieldName(task.fieldId)}
                today={today}
                volumeUnit={volumeUnit}
                canEdit={canEdit}
                onMove={onMove}
                onDelete={onDelete}
              />
            ))}
            {columns[status].length === 0 && <p className="kanban__empty">Перетащите задачу сюда</p>}
          </div>
        </section>
      ))}
    </div>
  );
}

const TaskCard = memo(function TaskCard({
  task,
  fieldName,
  today,
  volumeUnit,
  canEdit,
  onMove,
  onDelete,
}: {
  task: IrrigationTask;
  fieldName: string;
  today: string;
  volumeUnit: VolumeUnit;
  canEdit: boolean;
  onMove: (id: string, status: TaskStatus) => void;
  onDelete: (task: IrrigationTask) => void;
}) {
  const idx = ORDER.indexOf(task.status);
  const overdue = task.status !== 'done' && task.dueDate < today;
  return (
    <article className="task-card" draggable={canEdit} onDragStart={(e) => e.dataTransfer.setData('text/task-id', task.id)}>
      <div className="row row--between">
        <Badge tone={task.type === 'irrigation' ? 'info' : task.type === 'inspection' ? 'accent' : 'neutral'}>{TYPE_LABELS[task.type]}</Badge>
        <span className={cn('task-card__due', overdue && 'is-overdue')}>
          {overdue ? 'Просрочено · ' : ''}
          {formatDate(task.dueDate)}
        </span>
      </div>
      <h4 className="task-card__title">{task.title}</h4>
      <div className="task-card__meta">{fieldName}</div>
      {task.volume ? (
        <div className="task-card__meta row">
          <Droplets size={13} /> {formatVolume(task.volume, volumeUnit)}
        </div>
      ) : null}
      <div className="row row--between task-card__foot">
        <span className="faint">{task.assignee}</span>
        {canEdit && (
          <span className="row" style={{ gap: 0 }}>
            <button className="icon-btn icon-btn--sm" disabled={idx === 0} onClick={() => onMove(task.id, ORDER[idx - 1]!)} aria-label="Переместить назад">
              <ChevronLeft size={15} />
            </button>
            <button
              className="icon-btn icon-btn--sm"
              disabled={idx === ORDER.length - 1}
              onClick={() => onMove(task.id, ORDER[idx + 1]!)}
              aria-label="Переместить вперёд"
            >
              <ChevronRight size={15} />
            </button>
            <button className="icon-btn icon-btn--sm" onClick={() => onDelete(task)} aria-label="Удалить задачу">
              <Trash2 size={14} />
            </button>
          </span>
        )}
      </div>
    </article>
  );
});
