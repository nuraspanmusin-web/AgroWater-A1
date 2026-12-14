import { useSelector } from 'react-redux';
import { useThunkDispatch } from '@/shared/lib';
import { login, selectAuth } from '../model/authSlice';
import { LoginForm } from '../ui/LoginForm';

const DEMO = [
  { email: 'admin@agrowater.kz', label: 'Администратор' },
  { email: 'agronom@agrowater.kz', label: 'Агроном' },
  { email: 'viewer@agrowater.kz', label: 'Наблюдатель' },
];

export function LoginContainer({ onSuccess }: { onSuccess: () => void }) {
  const dispatch = useThunkDispatch();
  const { loginStatus, loginError } = useSelector(selectAuth);
  return (
    <LoginForm
      loading={loginStatus === 'loading'}
      serverError={loginError}
      demoAccounts={DEMO}
      onSubmit={async (values) => {
        const result = await dispatch(login(values));
        if (login.fulfilled.match(result)) onSuccess();
      }}
    />
  );
}
