import { Droplets, LineChart, Sprout, Waves } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LoginContainer, useAuth } from '@/features/auth';
import { useDocumentTitle } from '@/shared/hooks';
import { PageLoader } from '@/shared/ui';

export default function LoginPage() {
  useDocumentTitle('Вход');
  const { isAuthenticated, initialized } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';

  if (!initialized) return <PageLoader label="Восстановление сессии…" />;
  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <div className="login">
      <section className="login__hero">
        <div className="brand brand--hero">
          <span className="brand__logo">
            <Droplets size={20} />
          </span>
          <span>
            <b>AgroWater</b>
            <small>водные ресурсы агросистем</small>
          </span>
        </div>
        <h1>Модели оптимизации гидрологического режима и распределения водных ресурсов агросистем</h1>
        <ul className="login__points">
          <li>
            <Sprout size={18} /> Водный баланс корнеобитаемого слоя по методике FAO-56
          </li>
          <li>
            <Waves size={18} /> Оптимальное распределение лимита воды между полями
          </li>
          <li>
            <LineChart size={18} /> Аналитика ET₀, потребности и запасов влаги
          </li>
        </ul>
        <p className="login__foot">Advanced Frontend · Assignment 1 · React 19 + Redux Toolkit</p>
      </section>
      <section className="login__form">
        <div className="login__card">
          <h2>Вход в систему</h2>
          <p className="muted" style={{ marginBottom: 20 }}>
            Используйте демо-аккаунт для проверки ролевого доступа.
          </p>
          <LoginContainer onSuccess={() => navigate(from, { replace: true })} />
        </div>
      </section>
    </div>
  );
}
