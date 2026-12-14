import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useThunkDispatch } from '@/shared/lib';
import { Card } from '@/shared/ui';
import { can, ROLE_LABELS, type Permission } from '../lib/permissions';
import { profileStatusReset, selectAuth, updateProfile } from '../model/authSlice';
import { ProfileForm } from '../ui/ProfileForm';

const PERMISSION_LABELS: Record<Permission, string> = {
  'fields:edit': 'Создание и редактирование полей',
  'fields:delete': 'Удаление полей',
  'tasks:edit': 'Управление задачами полива',
  'scenarios:save': 'Сохранение сценариев распределения',
  'devtools:use': 'Режим разработчика',
};

export function ProfileContainer() {
  const dispatch = useThunkDispatch();
  const { user, profileStatus, profileError } = useSelector(selectAuth);
  useEffect(() => () => void dispatch(profileStatusReset()), [dispatch]);
  if (!user) return null;

  return (
    <div className="grid grid--main-aside">
      <Card title="Профиль пользователя">
        <ProfileForm
          key={user.id}
          user={user}
          status={profileStatus}
          error={profileError}
          readOnly={user.role === 'viewer'}
          onSubmit={(patch) => dispatch(updateProfile(patch))}
        />
      </Card>
      <Card title="Права доступа" subtitle={`Роль: ${ROLE_LABELS[user.role]}`}>
        <ul className="perm-list">
          {(Object.keys(PERMISSION_LABELS) as Permission[]).map((p) => (
            <li key={p} className={can(user.role, p) ? 'is-on' : 'is-off'}>
              <span aria-hidden>{can(user.role, p) ? '✓' : '—'}</span> {PERMISSION_LABELS[p]}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
