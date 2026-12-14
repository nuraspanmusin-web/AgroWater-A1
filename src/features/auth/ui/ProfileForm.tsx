import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { User } from '@/shared/api';
import { Badge, Button, TextInput } from '@/shared/ui';
import { ROLE_LABELS } from '../lib/permissions';
import type { ProfilePatch } from '../api/authApi';

interface ProfileFormProps {
  user: User;
  status: 'idle' | 'saving' | 'saved' | 'failed';
  error: string | null;
  readOnly: boolean;
  onSubmit: (patch: ProfilePatch) => void;
}

export function ProfileForm({ user, status, error, readOnly, onSubmit }: ProfileFormProps) {
  const [values, setValues] = useState({ name: user.name, position: user.position, organization: user.organization, phone: user.phone ?? '' });
  const nameError = values.name.trim().length < 2 ? 'Имя — минимум 2 символа' : undefined;
  const dirty =
    values.name !== user.name || values.position !== user.position || values.organization !== user.organization || values.phone !== (user.phone ?? '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!nameError) onSubmit(values);
  };
  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [k]: e.target.value }));

  return (
    <form onSubmit={submit} className="stack">
      <div className="row">
        <div className="avatar avatar--lg" aria-hidden>
          {user.name.slice(0, 1)}
        </div>
        <div>
          <h2 style={{ fontSize: 'var(--fs-xl)' }}>{user.name}</h2>
          <div className="row" style={{ marginTop: 4 }}>
            <span className="muted">{user.email}</span>
            <Badge tone="accent">{ROLE_LABELS[user.role]}</Badge>
          </div>
        </div>
      </div>
      <div className="form-grid">
        <TextInput label="ФИО" value={values.name} onChange={set('name')} error={nameError} disabled={readOnly} />
        <TextInput label="Телефон" value={values.phone} onChange={set('phone')} disabled={readOnly} />
        <TextInput label="Должность" value={values.position} onChange={set('position')} disabled={readOnly} />
        <TextInput label="Организация" value={values.organization} onChange={set('organization')} disabled={readOnly} />
      </div>
      {error && (
        <div className="callout callout--warning" role="alert">
          {error}
        </div>
      )}
      {!readOnly && (
        <div className="row">
          <Button type="submit" icon={<Save size={16} />} loading={status === 'saving'} disabled={!dirty || !!nameError}>
            Сохранить
          </Button>
          {status === 'saved' && !dirty && (
            <span className="muted" role="status">
              Изменения сохранены
            </span>
          )}
        </div>
      )}
    </form>
  );
}
