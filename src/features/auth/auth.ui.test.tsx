import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/utils';
import { LoginContainer } from './containers/LoginContainer';
import { can } from './lib/permissions';

describe('LoginContainer', () => {
  it('validates input before calling the API', async () => {
    const onSuccess = vi.fn();
    renderWithProviders(<LoginContainer onSuccess={onSuccess} />);
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(screen.getByText('Введите email')).toBeInTheDocument();
    expect(screen.getByText('Пароль — минимум 6 символов')).toBeInTheDocument();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('logs in with a demo account', async () => {
    const onSuccess = vi.fn();
    const { store } = renderWithProviders(<LoginContainer onSuccess={onSuccess} />);
    await userEvent.click(screen.getByRole('button', { name: 'Администратор' }));
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(store.getState().auth.user?.role).toBe('admin');
  });

  it('shows the server error for wrong password', async () => {
    renderWithProviders(<LoginContainer onSuccess={() => {}} />);
    await userEvent.type(screen.getByLabelText('Email'), 'admin@agrowater.kz');
    await userEvent.type(screen.getByLabelText('Пароль'), 'badpass');
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Неверный email или пароль');
  });
});

describe('RBAC', () => {
  it('grants permissions by role', () => {
    expect(can('admin', 'fields:delete')).toBe(true);
    expect(can('agronomist', 'fields:delete')).toBe(false);
    expect(can('viewer', 'fields:edit')).toBe(false);
    expect(can(undefined, 'tasks:edit')).toBe(false);
  });
});
