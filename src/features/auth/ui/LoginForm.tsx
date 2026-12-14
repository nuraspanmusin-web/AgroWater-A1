import { LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Button, TextInput } from '@/shared/ui';

export interface LoginFormProps {
  loading: boolean;
  serverError: string | null;
  onSubmit: (values: { email: string; password: string }) => void;
  demoAccounts: ReadonlyArray<{ email: string; label: string }>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Presentational login form with client-side validation. */
export function LoginForm({ loading, serverError, onSubmit, demoAccounts }: LoginFormProps) {
  const [values, setValues] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState(false);

  const errors = {
    email: !values.email ? 'Введите email' : !EMAIL_RE.test(values.email) ? 'Некорректный email' : undefined,
    password: values.password.length < 6 ? 'Пароль — минимум 6 символов' : undefined,
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!errors.email && !errors.password) onSubmit(values);
  };

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <TextInput
        label="Email"
        type="email"
        autoComplete="username"
        value={values.email}
        error={touched ? errors.email : undefined}
        onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
      />
      <TextInput
        label="Пароль"
        type="password"
        autoComplete="current-password"
        value={values.password}
        error={touched ? errors.password : undefined}
        onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
      />
      {serverError && (
        <div className="callout callout--warning" role="alert">
          {serverError}
        </div>
      )}
      <Button type="submit" loading={loading} icon={<LogIn size={16} />}>
        Войти
      </Button>
      <div className="divider" />
      <div className="stack stack--sm">
        <span className="faint" style={{ fontSize: 'var(--fs-xs)' }}>
          Демо-доступ (пароль <code>demo123</code>):
        </span>
        <div className="row row--wrap">
          {demoAccounts.map((a) => (
            <Button key={a.email} variant="secondary" size="sm" onClick={() => setValues({ email: a.email, password: 'demo123' })}>
              {a.label}
            </Button>
          ))}
        </div>
      </div>
    </form>
  );
}
