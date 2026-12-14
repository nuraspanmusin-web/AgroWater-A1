import { Link } from 'react-router-dom';
import { EmptyState } from '@/shared/ui';

export default function NotFoundPage() {
  return <EmptyState title="Страница не найдена" description="Проверьте адрес или вернитесь на дашборд." action={<Link to="/">На дашборд</Link>} />;
}
