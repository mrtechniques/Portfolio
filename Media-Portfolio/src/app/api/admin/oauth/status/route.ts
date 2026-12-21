import { NextResponse } from 'next/server';
import { getAllowedAdminEmails, isGoogleOAuthConfigured } from '@/lib/admin/auth';

export async function GET() {
  return NextResponse.json({
    configured: isGoogleOAuthConfigured(),
    hasAllowList: getAllowedAdminEmails().length > 0,
  });
}
