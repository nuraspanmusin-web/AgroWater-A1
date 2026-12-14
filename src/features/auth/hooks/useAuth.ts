import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useThunkDispatch } from '@/shared/lib';
import { can, type Permission } from '../lib/permissions';
import { loggedOut, selectAuth, selectRole } from '../model/authSlice';

export function useAuth() {
  const dispatch = useThunkDispatch();
  const auth = useSelector(selectAuth);
  const logout = useCallback(() => dispatch(loggedOut()), [dispatch]);
  return { user: auth.user, isAuthenticated: !!auth.user && !!auth.token, initialized: auth.initialized, logout };
}

/** RBAC check for the current user. */
export function usePermission(permission: Permission): boolean {
  return can(useSelector(selectRole), permission);
}
