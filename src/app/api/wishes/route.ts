import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { wishSubmissionSchema } from '@/lib/validation';
import { checkRateLimit, getClientRateKey } from '@/lib/rate-limit';
import { dispatchOwnerNotifications } from '@/lib/notifications/dispatch';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    // 1. Rate limiting
    const rateKey = getClientRateKey(request.headers, 'wishes');
    const allowed = await checkRateLimit(rateKey, 60, 5);
    if (!allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Too many wish requests! Please wait a minute before trying again.',
        },
        { status: 429 }
      );
    }

    // 2. Parse & validate request body
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid JSON request body.' },
        { status: 400 }
      );
    }

    const parsed = wishSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Please fill in all 3 wishes validly.';
      return NextResponse.json(
        {
          success: false,
          error: firstIssue,
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    const [wish1, wish2, wish3] = parsed.data.wishes;
    const idempotencyKey = parsed.data.idempotencyKey ?? null;

    // 3. Atomic database transaction via PostgreSQL RPC
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.rpc('submit_christmas_wishes', {
      p_wish_1: wish1,
      p_wish_2: wish2,
      p_wish_3: wish3,
      p_idempotency_key: idempotencyKey,
    });

    if (error) {
      console.error('Supabase submit_christmas_wishes error:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Could not save wishes to the North Pole vault. Please try again.',
        },
        { status: 503 }
      );
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.submission_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unexpected database response when saving wishes.',
        },
        { status: 500 }
      );
    }

    const submissionId = row.submission_id as string;
    const createdAt = row.created_at as string;
    const isDuplicate = Boolean(row.is_duplicate);

    // 4. If duplicate submission, return success without re-sending notifications
    if (isDuplicate) {
      return NextResponse.json(
        {
          success: true,
          duplicate: true,
          submissionId,
          createdAt,
        },
        { status: 200 }
      );
    }

    // 5. Dispatch email & WhatsApp notifications (never fails the wish submission)
    let notificationSummary = null;
    try {
      notificationSummary = await dispatchOwnerNotifications(submissionId, createdAt);
    } catch (notifyErr) {
      console.error('Notification dispatch error:', notifyErr);
    }

    return NextResponse.json(
      {
        success: true,
        duplicate: false,
        submissionId,
        createdAt,
        notifications: notificationSummary
          ? {
              status: notificationSummary.notificationStatus,
              email: notificationSummary.email.status,
              whatsapp: notificationSummary.whatsapp.status,
            }
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/wishes unhandled error:', err);
    return NextResponse.json(
      {
        success: false,
        error: 'Something went wrong sending your wishes to Santa. Please try again.',
      },
      { status: 500 }
    );
  }
}
