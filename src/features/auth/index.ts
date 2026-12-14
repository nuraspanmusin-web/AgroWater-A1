/** Public API of the `auth` feature. */
export { createAuthApi, type AuthApi } from './api/authApi';
export {
  authSlice,
  login,
  restoreSession,
  loggedOut,
  sessionExpired,
  sessionInitialized,
  selectToken,
  selectCurrentUser,
  selectIsAuthenticated,
  selectRole,
  type AuthDeps,
  type AuthState,
} from './model/authSlice';
export { can, ROLE_LABELS, type Permission } from './lib/permissions';
export { useAuth, usePermission } from './hooks/useAuth';
export { LoginContainer } from './containers/LoginContainer';
export { ProfileContainer } from './containers/ProfileContainer';
export { RequireAuth } from './containers/RequireAuth';
