import { getCentralSession } from '@home/lib/central/auth';
import UnifiedAdminLogin from '@/components/admin/UnifiedAdminLogin';
import UnifiedAdminTopNav from '@/components/admin/UnifiedAdminTopNav';

export const dynamic = 'force-dynamic';

export default async function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCentralSession();

  if (!session) {
    return <UnifiedAdminLogin />;
  }

  return (
    <div className="min-h-screen bg-[#050814] text-slate-100 flex flex-col">
      <UnifiedAdminTopNav username={session.username} role={session.role} />
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}
