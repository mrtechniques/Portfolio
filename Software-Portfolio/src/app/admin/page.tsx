import { isAuthenticated } from '@/lib/cms/auth';
import { readCms } from '@/lib/cms/store';
import SoftwareAdminDashboard from '@/components/admin/SoftwareAdminDashboard';

export const dynamic = 'force-dynamic';

export default async function SoftwareAdminPage() {
  const session = await isAuthenticated();
  const initialCms = session ? readCms() : null;
  return (
    <SoftwareAdminDashboard
      initialAuthenticated={Boolean(session)}
      initialUsername={session?.username || ''}
      initialCms={initialCms}
    />
  );
}
