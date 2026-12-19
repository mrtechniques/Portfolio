import { NextResponse } from 'next/server';
import { getAdminSession, isUsingDefaultCredentials } from '@/lib/admin/auth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: session.userId,
      email: session.email,
      name: session.name,
      role: session.role,
    },
    security: {
      usingDefaultCredentials: isUsingDefaultCredentials(),
      hasCustomSessionSecret: Boolean(process.env.ADMIN_SESSION_SECRET),
    },
  });
}
