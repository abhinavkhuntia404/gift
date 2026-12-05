import { NextResponse } from 'next/server';
import { getServerUnlockStatus } from '@/lib/christmas-unlock';

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = getServerUnlockStatus();
  return NextResponse.json(status, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    },
  });
}
