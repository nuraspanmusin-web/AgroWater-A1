import { lazy } from 'react';
import { createHashRouter, Navigate } from 'react-router-dom';
import { RequireAuth } from '@/features/auth';
import { AppLayout } from './layout/AppLayout';

// Route-level code splitting: every page is a separate chunk loaded on demand.
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage'));
const FieldsPage = lazy(() => import('@/pages/fields/FieldsPage'));
const FieldDetailsPage = lazy(() => import('@/pages/fields/FieldDetailsPage'));
const TasksPage = lazy(() => import('@/pages/tasks/TasksPage'));
const AllocationPage = lazy(() => import('@/pages/allocation/AllocationPage'));
const NotificationsPage = lazy(() => import('@/pages/notifications/NotificationsPage'));
const ProfilePage = lazy(() => import('@/pages/profile/ProfilePage'));
const SettingsPage = lazy(() => import('@/pages/settings/SettingsPage'));
const ArchitecturePage = lazy(() => import('@/pages/architecture/ArchitecturePage'));
const LoginPage = lazy(() => import('@/pages/login/LoginPage'));
const NotFoundPage = lazy(() => import('@/pages/not-found/NotFoundPage'));

/**
 * Hash router: the build is a static bundle that works from any host or sub-path
 * (GitHub Pages, file shares) without server-side rewrite rules.
 */
export const router = createHashRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'fields', element: <FieldsPage /> },
      { path: 'fields/:fieldId', element: <FieldDetailsPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'allocation', element: <AllocationPage /> },
      { path: 'notifications', element: <NotificationsPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'architecture', element: <ArchitecturePage /> },
      { path: 'home', element: <Navigate to="/" replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
