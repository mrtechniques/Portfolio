import { NextResponse } from 'next/server';
import { getAllowedAdminEmails, isGoogleOAuthConfigured } from '@home/lib/central/auth';

export async function GET() {
  return NextResponse.json({
    configured: isGoogleOAuthConfigured(),
    hasAllowList: getAllowedAdminEmails().length > 0,
  });
}
