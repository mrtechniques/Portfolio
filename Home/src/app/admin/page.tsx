import { isAuthenticated } from '@/lib/auth';
import { readGraph } from '@/lib/graphStore';
import AdminDashboard from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await isAuthenticated();
  const initialData = session ? readGraph() : null;
  return (
    <AdminDashboard
      initialAuthenticated={Boolean(session)}
      initialUsername={session?.username || ''}
      initialGraph={initialData}
    />
  );
}
