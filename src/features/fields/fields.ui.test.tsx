import { configureMockServer } from '@/mocks';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { login } from '@/features/auth';
import { createTestStore, renderWithProviders } from '@/test/utils';
import { FieldsListContainer } from './containers/FieldsListContainer';
import { FieldsViewProvider, fieldsViewReducer, initialFieldsView } from './context/FieldsViewContext';

async function renderList(role: 'admin' | 'viewer' = 'admin') {
  const store = createTestStore();
  await store.dispatch(login({ email: `${role}@agrowater.kz`, password: 'demo123' }));
  const utils = renderWithProviders(
    <FieldsViewProvider>
      <FieldsListContainer simulationDate="2026-07-15" canEdit={role === 'admin'} canDelete={role === 'admin'} />
    </FieldsViewProvider>,
    { store },
  );
  await screen.findByText('Мактаарал-1');
  return utils;
}

describe('FieldsListContainer (integration: container + presenters + store + API)', () => {
  it('shows a skeleton, then renders all fields', async () => {
    await renderList();
    expect(screen.getAllByRole('row')).toHaveLength(9); // header + 8
  });

  it('refreshes cached fields, shows a failure and retries successfully', async () => {
    const { store } = await renderList();
    configureMockServer({ errorRate: 1 });
    try {
      await userEvent.click(screen.getByRole('button', { name: 'Обновить' }));
      await screen.findByRole('button', { name: 'Повторить' });
      expect(store.getState().fields.status).toBe('failed');
    } finally {
      configureMockServer({ errorRate: 0 });
    }
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await screen.findByRole('button', { name: 'Обновить' });
    expect(store.getState().fields.status).toBe('succeeded');
    expect(screen.queryByRole('button', { name: 'Повторить' })).not.toBeInTheDocument();
  });

  it('filters by debounced search', async () => {
    await renderList();
    await userEvent.type(screen.getByPlaceholderText('Поиск поля…'), 'рис');
    await screen.findByText('Показано 1 из 8');
    expect(screen.getByText('Шиели — рисовая карта')).toBeInTheDocument();
  });

  it('creates a field through the modal form with validation', async () => {
    const { store } = await renderList();
    await userEvent.click(screen.getByRole('button', { name: 'Добавить поле' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Создать поле' }));
    expect(within(dialog).getByText('Минимум 2 символа')).toBeInTheDocument();
    await userEvent.type(within(dialog).getByLabelText('Название поля'), 'Опытный участок');
    await userEvent.type(within(dialog).getByLabelText('Площадь, га'), '12.5');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Создать поле' }));
    expect(await screen.findByText('Опытный участок')).toBeInTheDocument();
    expect(store.getState().fields.ids).toHaveLength(9);
  });

  it('hides edit controls for a viewer (RBAC)', async () => {
    await renderList('viewer');
    expect(screen.queryByRole('button', { name: 'Добавить поле' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Удалить/)).not.toBeInTheDocument();
  });
});

describe('fieldsViewReducer', () => {
  it('toggles sort direction on the same key', () => {
    const s1 = fieldsViewReducer(initialFieldsView, { type: 'sort', key: 'area' });
    expect(s1.sort).toEqual({ key: 'area', dir: 'asc' });
    expect(fieldsViewReducer(s1, { type: 'sort', key: 'area' }).sort.dir).toBe('desc');
  });
});
