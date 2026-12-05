import { NextResponse } from 'next/server';
import { requireOwnerSession } from '@/lib/supabase/server';
import { formatIST } from '@/lib/christmas-unlock';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { authorized, supabase } = await requireOwnerSession();
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const filter = searchParams.get('filter') || 'all';

  const { data: submissions, error } = await supabase
    .from('submissions')
    .select(
      `
      id,
      created_at,
      submission_status,
      notification_status,
      notification_error,
      wishes (
        id,
        wish_number,
        wish_text,
        status,
        created_at
      ),
      notification_logs (
        id,
        channel,
        status,
        error_message,
        attempts,
        updated_at
      )
    `
    )
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching submissions:', error);
    return NextResponse.json({ error: 'Failed to load submissions' }, { status: 500 });
  }

  const normalized = (submissions ?? [])
    .map((sub) => {
      const sortedWishes = [...(sub.wishes ?? [])].sort(
        (a, b) => a.wish_number - b.wish_number
      );
      const hasUnread = sortedWishes.some((w) => w.status === 'unread');
      return {
        ...sub,
        created_at_ist: formatIST(sub.created_at),
        has_unread: hasUnread,
        wishes: sortedWishes,
      };
    })
    .filter((sub) => {
      if (filter === 'unread') return sub.has_unread;
      if (filter === 'read') return !sub.has_unread;
      return true;
    });

  return NextResponse.json({ submissions: normalized }, { status: 200 });
}
