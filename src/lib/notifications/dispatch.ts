import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { sendOwnerWishEmail } from '@/lib/notifications/email';
import { sendOwnerWhatsApp } from '@/lib/notifications/whatsapp';

/**
 * Dispatches Email and WhatsApp notifications after a submission is stored.
 * Updates submissions.notification_status and notification_error without ever
 * failing or rolling back the saved wishes.
 */
export async function dispatchOwnerNotifications(submissionId: string, createdAt: string) {
  const [emailResult, whatsappResult] = await Promise.all([
    sendOwnerWishEmail(submissionId, createdAt),
    sendOwnerWhatsApp(submissionId),
  ]);

  const emailOk = emailResult.status === 'sent';
  const whatsappOk = whatsappResult.status === 'sent';

  let notificationStatus: 'sent' | 'partial' | 'failed';
  if (emailOk && whatsappOk) {
    notificationStatus = 'sent';
  } else if (emailOk || whatsappOk) {
    notificationStatus = 'partial';
  } else {
    notificationStatus = 'failed';
  }

  const errors: string[] = [];
  if (!emailOk && emailResult.error) {
    errors.push(`email: ${emailResult.error}`);
  }
  if (!whatsappOk && whatsappResult.error) {
    errors.push(`whatsapp: ${whatsappResult.error}`);
  }

  const supabase = getSupabaseAdmin();
  await supabase
    .from('submissions')
    .update({
      notification_status: notificationStatus,
      notification_error: errors.length > 0 ? errors.join(' | ') : null,
    })
    .eq('id', submissionId);

  return {
    notificationStatus,
    email: emailResult,
    whatsapp: whatsappResult,
  };
}
