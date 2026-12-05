import { Resend } from 'resend';
import { formatIST } from '@/lib/christmas-unlock';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

export interface NotificationResult {
  channel: 'email' | 'whatsapp';
  status: 'sent' | 'failed';
  error?: string;
  providerMessageId?: string;
}

/**
 * Sends a transactional notification email to the owner's Gmail via Resend.
 * Idempotent: skips if already marked 'sent' in notification_logs.
 * Never includes private wish text in the email body.
 */
export async function sendOwnerWishEmail(
  submissionId: string,
  createdAt: string
): Promise<NotificationResult> {
  const supabase = getSupabaseAdmin();

  // Idempotency check: do not send duplicate emails for the same submission
  const { data: existingLog } = await supabase
    .from('notification_logs')
    .select('status, attempts, provider_message_id')
    .eq('submission_id', submissionId)
    .eq('channel', 'email')
    .maybeSingle();

  if (existingLog?.status === 'sent') {
    return {
      channel: 'email',
      status: 'sent',
      providerMessageId: existingLog.provider_message_id ?? undefined,
    };
  }

  const attempts = (existingLog?.attempts ?? 0) + 1;
  const resendApiKey = process.env.RESEND_API_KEY;
  const ownerEmail = process.env.OWNER_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'Santa Wish Desk <onboarding@resend.dev>';
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  const dashboardUrl = `${appUrl}/santa-dashboard`;

  if (!resendApiKey || !ownerEmail) {
    const errorMessage = 'Missing RESEND_API_KEY or OWNER_EMAIL environment variable';
    await supabase
      .from('notification_logs')
      .upsert(
        {
          submission_id: submissionId,
          channel: 'email',
          status: 'failed',
          error_message: errorMessage,
          attempts,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'submission_id,channel' }
      );
    return { channel: 'email', status: 'failed', error: errorMessage };
  }

  const istTimestamp = formatIST(createdAt);
  const resend = new Resend(resendApiKey);

  try {
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [ownerEmail],
      subject: '🎅 A new Christmas wish has arrived!',
      text: [
        'Santa! Someone has submitted their Christmas wishes.',
        '',
        `Submission received: ${istTimestamp}`,
        '',
        'Three new wishes are waiting in your Santa Dashboard.',
        '',
        `Open Santa Dashboard: ${dashboardUrl}`,
        '',
        'Ho ho ho!',
      ].join('\n'),
      html: `
        <div style="font-family: sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; background: #FFF9E8; border: 2px solid #26211D; border-radius: 16px; color: #26211D;">
          <h2 style="color: #C92020; margin-top: 0;">🎅 A new Christmas wish has arrived!</h2>
          <p>Santa! Someone has submitted their Christmas wishes.</p>
          <p><strong>Submission received:</strong> ${istTimestamp}</p>
          <p>Three new wishes are waiting in your Santa Dashboard.</p>
          <p style="margin: 24px 0;">
            <a href="${dashboardUrl}" style="display: inline-block; background: #1B7A34; color: #FFFFFF; text-decoration: none; padding: 12px 20px; border-radius: 9999px; border: 2px solid #26211D; font-weight: bold;">
              Open Private Santa Dashboard 🎁
            </a>
          </p>
          <p style="margin-bottom: 0;">Ho ho ho!</p>
        </div>
      `,
    });

    if (error) {
      throw new Error(error.message || 'Resend API returned an error');
    }

    await supabase
      .from('notification_logs')
      .upsert(
        {
          submission_id: submissionId,
          channel: 'email',
          status: 'sent',
          error_message: null,
          provider_message_id: data?.id ?? null,
          attempts,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'submission_id,channel' }
      );

    return {
      channel: 'email',
      status: 'sent',
      providerMessageId: data?.id,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown email delivery error';
    await supabase
      .from('notification_logs')
      .upsert(
        {
          submission_id: submissionId,
          channel: 'email',
          status: 'failed',
          error_message: errorMessage,
          attempts,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'submission_id,channel' }
      );

    return { channel: 'email', status: 'failed', error: errorMessage };
  }
}
