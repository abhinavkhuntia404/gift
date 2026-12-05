'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export interface WishRecord {
  id: string;
  wish_number: number;
  wish_text: string;
  status: 'unread' | 'read' | string;
  created_at: string;
}

export interface NotificationLogRecord {
  id: string;
  channel: 'email' | 'whatsapp' | string;
  status: 'pending' | 'sent' | 'failed' | string;
  error_message: string | null;
  attempts: number;
  updated_at: string;
}

export interface SubmissionRecord {
  id: string;
  created_at: string;
  created_at_ist: string;
  submission_status: string;
  notification_status: string;
  notification_error: string | null;
  has_unread: boolean;
  wishes: WishRecord[];
  notification_logs: NotificationLogRecord[];
}

interface Props {
  ownerEmail: string;
  initialSubmissions: SubmissionRecord[];
  initialLoadError: string | null;
}

const WISH_COLORS: Record<number, string> = {
  1: 'bg-pink-paper text-on-pink-paper',
  2: 'bg-sky-paper text-on-sky-paper',
  3: 'bg-mint-paper text-on-mint-paper',
};

export default function SantaDashboardClient({
  ownerEmail,
  initialSubmissions,
  initialLoadError,
}: Props) {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(initialSubmissions);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialLoadError);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function refreshSubmissions(nextFilter = filter) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/santa/submissions?filter=${nextFilter}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        router.push('/santa-dashboard/login');
        return;
      }
      if (!res.ok) {
        throw new Error('Failed to refresh submissions');
      }
      const data = (await res.json()) as { submissions: SubmissionRecord[] };
      setSubmissions(data.submissions ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh submissions');
    } finally {
      setLoading(false);
    }
  }

  async function toggleWishStatus(wishId: string, currentStatus: string) {
    const nextStatus = currentStatus === 'unread' ? 'read' : 'unread';
    setBusyId(wishId);
    try {
      const res = await fetch(`/api/santa/wishes/${wishId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update wish status');

      setSubmissions((prev) =>
        prev.map((sub) => {
          const updatedWishes = sub.wishes.map((w) =>
            w.id === wishId ? { ...w, status: nextStatus } : w
          );
          return {
            ...sub,
            wishes: updatedWishes,
            has_unread: updatedWishes.some((w) => w.status === 'unread'),
          };
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update wish');
    } finally {
      setBusyId(null);
    }
  }

  async function markSubmissionAll(submissionId: string, status: 'read' | 'unread') {
    setBusyId(submissionId);
    try {
      const res = await fetch(`/api/santa/submissions/${submissionId}/read`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update submission');

      setSubmissions((prev) =>
        prev.map((sub) => {
          if (sub.id !== submissionId) return sub;
          return {
            ...sub,
            has_unread: status === 'unread',
            wishes: sub.wishes.map((w) => ({ ...w, status })),
          };
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update submission');
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    await fetch('/api/santa/auth/logout', { method: 'POST' });
    router.push('/santa-dashboard/login');
    router.refresh();
  }

  const visibleSubmissions = submissions.filter((sub) => {
    if (filter === 'unread') return sub.has_unread;
    if (filter === 'read') return !sub.has_unread;
    return true;
  });

  const unreadCount = submissions.filter((s) => s.has_unread).length;

  return (
    <main className="min-h-screen w-full max-w-5xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6">
      {/* Header */}
      <header className="bg-surface-container-low rounded-xl border-4 border-dashed border-primary p-6 shadow-[6px_6px_0px_#26211D] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center self-start bg-sunshine text-on-sunshine px-3 py-0.5 rounded-full border-2 border-on-surface shadow-[2px_2px_0px_#26211D]">
            <span className="font-label text-label-sm">PRIVATE SANTA DASHBOARD</span>
          </div>
          <h1 className="font-display text-headline-lg text-primary mt-1">
            North Pole Wish Vault 🎅🎁
          </h1>
          <p className="font-body text-body-sm text-outline">
            Signed in as <strong className="text-on-surface">{ownerEmail}</strong> ·{' '}
            {submissions.length} total submissions ({unreadCount} unread)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => refreshSubmissions('all')}
            disabled={loading}
            className="bg-sky-paper text-on-sky-paper font-label text-label-sm px-4 py-2 rounded-full border-2 border-on-surface shadow-[2px_2px_0px_#26211D] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Refreshing...' : 'Refresh ↻'}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="bg-primary text-on-primary font-label text-label-sm px-4 py-2 rounded-full border-2 border-on-surface shadow-[2px_2px_0px_#26211D] cursor-pointer"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-3">
        {(['all', 'unread', 'read'] as const).map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`font-label text-label-sm px-4 py-2 rounded-full border-2 border-on-surface shadow-[2px_2px_0px_#26211D] cursor-pointer capitalize ${
                active ? 'bg-secondary text-on-secondary' : 'bg-surface text-on-surface'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="bg-primary-container text-on-primary-container border-2 border-primary rounded-lg p-4 font-body text-body-sm"
        >
          {error}
        </div>
      )}

      {/* Submissions List */}
      {visibleSubmissions.length === 0 ? (
        <section className="bg-surface rounded-xl border-2 border-on-surface shadow-[4px_4px_0px_#26211D] p-8 text-center flex flex-col items-center gap-2">
          <p className="font-headline text-headline-sm text-secondary">
            No {filter === 'all' ? '' : filter} wish submissions yet! 🎄
          </p>
          <p className="font-body text-body-sm text-outline">
            When Rhiannon submits her three wishes, they will appear here with IST timestamps and
            delivery logs.
          </p>
        </section>
      ) : (
        <div className="flex flex-col gap-6">
          {visibleSubmissions.map((sub) => (
            <article
              key={sub.id}
              className="bg-surface rounded-xl border-2 border-on-surface shadow-[5px_5px_0px_#26211D] p-6 flex flex-col gap-4"
            >
              {/* Submission Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b-2 border-dashed border-outline-variant pb-4">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-label text-label-sm px-3 py-0.5 rounded-full border-2 border-on-surface ${
                        sub.has_unread
                          ? 'bg-sunshine text-on-sunshine'
                          : 'bg-mint-paper text-on-mint-paper'
                      }`}
                    >
                      {sub.has_unread ? 'UNREAD' : 'ALL READ'}
                    </span>
                    <span className="font-mono text-body-sm text-on-surface">
                      {sub.created_at_ist}
                    </span>
                  </div>
                  <span className="font-mono text-label-sm text-outline">ID: {sub.id}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyId === sub.id}
                    onClick={() =>
                      markSubmissionAll(sub.id, sub.has_unread ? 'read' : 'unread')
                    }
                    className="bg-secondary text-on-secondary font-label text-label-sm px-3 py-1.5 rounded-full border-2 border-on-surface shadow-[2px_2px_0px_#26211D] cursor-pointer disabled:opacity-60"
                  >
                    {sub.has_unread ? 'Mark All Read ✓' : 'Mark All Unread'}
                  </button>
                </div>
              </div>

              {/* Three Wishes Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {sub.wishes.map((wish) => {
                  const colorClass = WISH_COLORS[wish.wish_number] || 'bg-surface-container-low';
                  return (
                    <div
                      key={wish.id}
                      className={`${colorClass} rounded-lg border-2 border-on-surface shadow-[3px_3px_0px_#26211D] p-4 flex flex-col justify-between gap-3`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-headline text-label-md">
                            Wish #{wish.wish_number} 🎁
                          </span>
                          <span className="font-label text-label-sm uppercase px-2 py-0.5 rounded-full bg-surface border border-on-surface">
                            {wish.status}
                          </span>
                        </div>
                        <p className="font-body text-body-md break-words whitespace-pre-wrap">
                          {wish.wish_text}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busyId === wish.id}
                        onClick={() => toggleWishStatus(wish.id, wish.status)}
                        className="self-start bg-surface text-on-surface font-label text-label-sm px-3 py-1 rounded-full border-2 border-on-surface cursor-pointer disabled:opacity-60"
                      >
                        {wish.status === 'unread' ? 'Mark Read' : 'Mark Unread'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Notification Delivery Status */}
              <div className="bg-surface-container-low rounded-lg border-2 border-outline-variant p-3 flex flex-wrap items-center gap-4 text-body-sm">
                <span className="font-label text-label-sm text-on-surface">
                  Notifications ({sub.notification_status}):
                </span>
                {sub.notification_logs.map((log) => (
                  <span
                    key={log.id}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-on-surface font-label text-label-sm ${
                      log.status === 'sent'
                        ? 'bg-mint-paper text-on-mint-paper'
                        : log.status === 'failed'
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-sunshine text-on-sunshine'
                    }`}
                    title={log.error_message ?? undefined}
                  >
                    {log.channel === 'email' ? '📧 Email' : '💬 WhatsApp'}: {log.status}
                    {log.error_message ? ` (${log.error_message})` : ''}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
