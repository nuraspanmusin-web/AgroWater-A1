import { AlertTriangle, Inbox, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

export function EmptyState({ title, description, action, icon }: { title: string; description?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="state">
      <div className="state__icon">{icon ?? <Inbox size={28} />}</div>
      <h4>{title}</h4>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <div className="state__icon">
        <AlertTriangle size={28} />
      </div>
      <h4>Не удалось загрузить данные</h4>
      <p>{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" icon={<RotateCw size={14} />} onClick={onRetry}>
          Повторить
        </Button>
      )}
    </div>
  );
}
