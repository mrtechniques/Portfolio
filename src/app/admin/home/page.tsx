import { getCentralSession } from '@home/lib/central/auth';
import { readGraph } from '@home/lib/graphStore';
import AdminDashboard from '@home/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminHomePage() {
  const session = await getCentralSession();
  const initialGraph = readGraph();

  return (
    <AdminDashboard
      initialAuthenticated={Boolean(session)}
      initialUsername={session?.username || 'admin'}
      initialGraph={initialGraph}
    />
  );
}
