import { ProfileContainer } from '@/features/auth';
import { useDocumentTitle } from '@/shared/hooks';
import { PageHeader } from '@/shared/ui';

export default function ProfilePage() {
  useDocumentTitle('Профиль');
  return (
    <>
      <PageHeader title="Профиль" description="Учётные данные и права доступа (RBAC)." />
      <ProfileContainer />
    </>
  );
}
