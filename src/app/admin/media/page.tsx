import { getCentralSession } from '@home/lib/central/auth';
import AdminDashboardClient from '@media/components/admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminMediaPage() {
  const session = await getCentralSession();
  const user = {
    id: 'central-owner',
    email: `${session?.username || 'admin'}@mrtechniques.local`,
    name: session?.username || 'admin',
    role: (session?.role || 'owner') as 'owner' | 'editor',
    createdAt: new Date().toISOString(),
  };

  return <AdminDashboardClient user={user} usingDefaultCredentials={false} />;
}
