import { redirect } from 'next/navigation';
import { getAdminSession, isUsingDefaultCredentials } from '@/lib/admin/auth';
import AdminDashboardClient from '@/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect('/admin/login');
  }

  return (
    <AdminDashboardClient
      user={{
        id: session.userId,
        email: session.email,
        name: session.name,
        role: session.role,
      }}
      usingDefaultCredentials={isUsingDefaultCredentials()}
    />
  );
}
