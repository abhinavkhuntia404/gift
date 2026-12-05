import { redirect } from 'next/navigation';
import { requireOwnerSession } from '@/lib/supabase/server';
import { formatIST } from '@/lib/christmas-unlock';
import SantaDashboardClient, { type SubmissionRecord } from '@/components/SantaDashboardClient';

export const dynamic = 'force-dynamic';

export default async function SantaDashboardPage() {
  const { authorized, user, supabase } = await requireOwnerSession();

  if (!authorized || !user) {
    redirect('/santa-dashboard/login');
  }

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

  const initialSubmissions: SubmissionRecord[] = (submissions ?? []).map((sub) => {
    const sortedWishes = [...(sub.wishes ?? [])].sort((a, b) => a.wish_number - b.wish_number);
    return {
      ...sub,
      created_at_ist: formatIST(sub.created_at),
      has_unread: sortedWishes.some((w) => w.status === 'unread'),
      wishes: sortedWishes,
      notification_logs: sub.notification_logs ?? [],
    };
  });

  return (
    <SantaDashboardClient
      ownerEmail={user.email ?? ''}
      initialSubmissions={initialSubmissions}
      initialLoadError={error ? 'Failed to load submissions from Supabase.' : null}
    />
  );
}
