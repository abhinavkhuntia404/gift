import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { NotificationResult } from '@/lib/notifications/email';

const WHATSAPP_BODY =
  '🎅 HO HO HO! A new Christmas wish has arrived!\n\nSomeone just sent three wishes to Santa.\n\nCheck your private Santa Dashboard. 🎁';

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxRetries = 2
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, init);
      if (response.ok || (response.status >= 400 && response.status < 500)) {
        return response;
      }
      lastError = new Error(`HTTP ${response.status}`);
    } catch (err) {
      lastError = err;
    }

    if (attempt < maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('WhatsApp request failed');
}

async function sendViaMetaCloudApi(): Promise<string | undefined> {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const ownerNumber = process.env.OWNER_WHATSAPP_NUMBER;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;
  const templateLang = process.env.WHATSAPP_TEMPLATE_LANG || 'en';

  if (!accessToken || !phoneNumberId || !ownerNumber) {
    throw new Error(
      'Missing WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, or OWNER_WHATSAPP_NUMBER'
    );
  }

  const to = ownerNumber.replace(/[^\d]/g, '');
  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;

  // Use an approved WhatsApp template when configured (required by Meta for business-initiated alerts)
  const payload = templateName
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: templateName,
          language: { code: templateLang },
        },
      }
    : {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: WHATSAPP_BODY },
      };

  const response = await fetchWithRetry(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as {
    messages?: Array<{ id?: string }>;
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(data.error?.message || `Meta WhatsApp API error (${response.status})`);
  }

  return data.messages?.[0]?.id;
}

async function sendViaTwilio(): Promise<string | undefined> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_WHATSAPP_FROM;
  const ownerNumber = process.env.OWNER_WHATSAPP_NUMBER;
  const contentSid = process.env.TWILIO_CONTENT_SID;

  if (!accountSid || !authToken || !fromNumber || !ownerNumber) {
    throw new Error(
      'Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM, or OWNER_WHATSAPP_NUMBER'
    );
  }

  const to = ownerNumber.startsWith('whatsapp:') ? ownerNumber : `whatsapp:${ownerNumber}`;
  const from = fromNumber.startsWith('whatsapp:') ? fromNumber : `whatsapp:${fromNumber}`;
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

  const params: Record<string, string> = {
    From: from,
    To: to,
  };
  if (contentSid) {
    params.ContentSid = contentSid;
  } else {
    params.Body = WHATSAPP_BODY;
  }
  const body = new URLSearchParams(params);

  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');

  const response = await fetchWithRetry(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  const data = (await response.json()) as { sid?: string; message?: string };
  if (!response.ok) {
    throw new Error(data.message || `Twilio WhatsApp API error (${response.status})`);
  }

  return data.sid;
}

/**
 * Sends a WhatsApp notification to the owner using the configured provider ("meta" or "twilio").
 * Idempotent: skips if already marked 'sent' in notification_logs.
 */
export async function sendOwnerWhatsApp(submissionId: string): Promise<NotificationResult> {
  const supabase = getSupabaseAdmin();

  const { data: existingLog } = await supabase
    .from('notification_logs')
    .select('status, attempts, provider_message_id')
    .eq('submission_id', submissionId)
    .eq('channel', 'whatsapp')
    .maybeSingle();

  if (existingLog?.status === 'sent') {
    return {
      channel: 'whatsapp',
      status: 'sent',
      providerMessageId: existingLog.provider_message_id ?? undefined,
    };
  }

  const attempts = (existingLog?.attempts ?? 0) + 1;
  const provider = (process.env.WHATSAPP_PROVIDER || 'meta').toLowerCase();

  try {
    let providerMessageId: string | undefined;
    if (provider === 'twilio') {
      providerMessageId = await sendViaTwilio();
    } else if (provider === 'meta') {
      providerMessageId = await sendViaMetaCloudApi();
    } else {
      throw new Error(`Unsupported WHATSAPP_PROVIDER: ${provider}`);
    }

    await supabase
      .from('notification_logs')
      .upsert(
        {
          submission_id: submissionId,
          channel: 'whatsapp',
          status: 'sent',
          error_message: null,
          provider_message_id: providerMessageId ?? null,
          attempts,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'submission_id,channel' }
      );

    return {
      channel: 'whatsapp',
      status: 'sent',
      providerMessageId,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown WhatsApp delivery error';
    await supabase
      .from('notification_logs')
      .upsert(
        {
          submission_id: submissionId,
          channel: 'whatsapp',
          status: 'failed',
          error_message: errorMessage,
          attempts,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'submission_id,channel' }
      );

    return { channel: 'whatsapp', status: 'failed', error: errorMessage };
  }
}
