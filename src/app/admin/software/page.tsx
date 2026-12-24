import { getCentralSession } from '@home/lib/central/auth';
import { readCms } from '@software/lib/cms/store';
import SoftwareAdminDashboard from '@software/components/admin/SoftwareAdminDashboard';

export const dynamic = 'force-dynamic';

export default async function AdminSoftwarePage() {
  const session = await getCentralSession();
  const initialCms = readCms();

  return (
    <SoftwareAdminDashboard
      initialAuthenticated={Boolean(session)}
      initialUsername={session?.username || 'admin'}
      initialCms={initialCms}
    />
  );
}
