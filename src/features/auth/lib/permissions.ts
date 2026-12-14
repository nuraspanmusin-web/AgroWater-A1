import type { UserRole } from '@/shared/api';

/** Role-based access control matrix (RBAC). UI hides actions; the API enforces them too. */
export type Permission = 'fields:edit' | 'fields:delete' | 'tasks:edit' | 'scenarios:save' | 'devtools:use';

const MATRIX: Record<UserRole, readonly Permission[]> = {
  admin: ['fields:edit', 'fields:delete', 'tasks:edit', 'scenarios:save', 'devtools:use'],
  agronomist: ['fields:edit', 'tasks:edit', 'scenarios:save', 'devtools:use'],
  viewer: [],
};

export const can = (role: UserRole | undefined, permission: Permission) => !!role && MATRIX[role].includes(permission);

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Администратор',
  agronomist: 'Агроном',
  viewer: 'Наблюдатель',
};
