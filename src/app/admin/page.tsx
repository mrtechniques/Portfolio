import { getCentralSession } from '@home/lib/central/auth';
import { readGraph } from '@home/lib/graphStore';
import CentralAdminShell from '@home/components/admin/CentralAdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await getCentralSession();
  const initialData = session ? readGraph() : null;
  return (
    <CentralAdminShell
      initialAuthenticated={Boolean(session)}
      initialUsername={session?.username || ''}
      initialRole={session?.role || 'owner'}
      initialGraph={initialData}
    />
  );
}
