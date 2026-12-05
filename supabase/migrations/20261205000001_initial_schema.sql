-- ============================================================================
-- Christmas Card Backend — Initial Schema, Atomic RPC, and RLS Policies
-- ============================================================================

-- Enable pgcrypto / uuid generation if not already enabled
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

-- Owner allowlist table for strict RLS authorization
CREATE TABLE IF NOT EXISTS public.santa_owners (
  email TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submission_status TEXT NOT NULL DEFAULT 'received'
    CHECK (submission_status IN ('received', 'archived')),
  notification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (notification_status IN ('pending', 'sent', 'partial', 'failed')),
  notification_error TEXT NULL,
  idempotency_key UUID UNIQUE NULL
);

CREATE TABLE IF NOT EXISTS public.wishes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wish_number INTEGER NOT NULL CHECK (wish_number IN (1, 2, 3)),
  wish_text TEXT NOT NULL CHECK (char_length(btrim(wish_text)) BETWEEN 1 AND 500),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read')),
  CONSTRAINT wishes_submission_wish_number_unique UNIQUE (submission_id, wish_number)
);

CREATE TABLE IF NOT EXISTS public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error_message TEXT NULL,
  provider_message_id TEXT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT notification_logs_submission_channel_unique UNIQUE (submission_id, channel)
);

-- Serverless-safe rate limit tracking table
CREATE TABLE IF NOT EXISTS public.rate_limits (
  rate_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  request_count INTEGER NOT NULL DEFAULT 1
);

-- ----------------------------------------------------------------------------
-- 2. Indexes
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_submissions_created_at
  ON public.submissions (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wishes_submission_id
  ON public.wishes (submission_id);

CREATE INDEX IF NOT EXISTS idx_wishes_status
  ON public.wishes (status);

CREATE INDEX IF NOT EXISTS idx_notification_logs_submission_id
  ON public.notification_logs (submission_id);

CREATE INDEX IF NOT EXISTS idx_notification_logs_status
  ON public.notification_logs (status);

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- ----------------------------------------------------------------------------

ALTER TABLE public.santa_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- Helper function: checks if the authenticated JWT belongs to a registered Santa owner
CREATE OR REPLACE FUNCTION public.is_santa_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.santa_owners
    WHERE lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- santa_owners: no public access; only service role or matching owner can read own row
DROP POLICY IF EXISTS "Owner can view own record" ON public.santa_owners;
CREATE POLICY "Owner can view own record"
  ON public.santa_owners
  FOR SELECT
  TO authenticated
  USING (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- submissions: strictly owner-only SELECT and UPDATE (public inserts go through server API + RPC)
DROP POLICY IF EXISTS "Owner can view submissions" ON public.submissions;
CREATE POLICY "Owner can view submissions"
  ON public.submissions
  FOR SELECT
  TO authenticated
  USING (public.is_santa_owner());

DROP POLICY IF EXISTS "Owner can update submissions" ON public.submissions;
CREATE POLICY "Owner can update submissions"
  ON public.submissions
  FOR UPDATE
  TO authenticated
  USING (public.is_santa_owner())
  WITH CHECK (public.is_santa_owner());

-- wishes: strictly owner-only SELECT and UPDATE (marking read/unread)
DROP POLICY IF EXISTS "Owner can view wishes" ON public.wishes;
CREATE POLICY "Owner can view wishes"
  ON public.wishes
  FOR SELECT
  TO authenticated
  USING (public.is_santa_owner());

DROP POLICY IF EXISTS "Owner can update wishes" ON public.wishes;
CREATE POLICY "Owner can update wishes"
  ON public.wishes
  FOR UPDATE
  TO authenticated
  USING (public.is_santa_owner())
  WITH CHECK (public.is_santa_owner());

-- notification_logs: strictly owner-only SELECT
DROP POLICY IF EXISTS "Owner can view notification logs" ON public.notification_logs;
CREATE POLICY "Owner can view notification logs"
  ON public.notification_logs
  FOR SELECT
  TO authenticated
  USING (public.is_santa_owner());

-- rate_limits: no client access at all (service role only)

-- ----------------------------------------------------------------------------
-- 4. Atomic RPC for Three-Wish Submission
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.submit_christmas_wishes(
  p_wish_1 TEXT,
  p_wish_2 TEXT,
  p_wish_3 TEXT,
  p_idempotency_key UUID DEFAULT NULL
)
RETURNS TABLE (
  submission_id UUID,
  created_at TIMESTAMPTZ,
  is_duplicate BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_id UUID;
  v_existing_created_at TIMESTAMPTZ;
  v_new_submission_id UUID;
  v_new_created_at TIMESTAMPTZ;
  v_w1 TEXT := btrim(coalesce(p_wish_1, ''));
  v_w2 TEXT := btrim(coalesce(p_wish_2, ''));
  v_w3 TEXT := btrim(coalesce(p_wish_3, ''));
BEGIN
  -- Validate all three wishes are present and within character limit
  IF char_length(v_w1) < 1 OR char_length(v_w1) > 500 THEN
    RAISE EXCEPTION 'Wish #1 must be between 1 and 500 characters';
  END IF;
  IF char_length(v_w2) < 1 OR char_length(v_w2) > 500 THEN
    RAISE EXCEPTION 'Wish #2 must be between 1 and 500 characters';
  END IF;
  IF char_length(v_w3) < 1 OR char_length(v_w3) > 500 THEN
    RAISE EXCEPTION 'Wish #3 must be between 1 and 500 characters';
  END IF;

  -- Idempotency check to prevent duplicate submissions
  IF p_idempotency_key IS NOT NULL THEN
    SELECT s.id, s.created_at
      INTO v_existing_id, v_existing_created_at
      FROM public.submissions s
      WHERE s.idempotency_key = p_idempotency_key;

    IF v_existing_id IS NOT NULL THEN
      RETURN QUERY SELECT v_existing_id, v_existing_created_at, TRUE;
      RETURN;
    END IF;
  END IF;

  -- Insert submission
  INSERT INTO public.submissions (idempotency_key, submission_status, notification_status)
  VALUES (p_idempotency_key, 'received', 'pending')
  RETURNING id, public.submissions.created_at
  INTO v_new_submission_id, v_new_created_at;

  -- Insert all three wishes atomically
  INSERT INTO public.wishes (submission_id, wish_number, wish_text, status)
  VALUES
    (v_new_submission_id, 1, v_w1, 'unread'),
    (v_new_submission_id, 2, v_w2, 'unread'),
    (v_new_submission_id, 3, v_w3, 'unread');

  -- Initialize notification logs for idempotent delivery tracking
  INSERT INTO public.notification_logs (submission_id, channel, status)
  VALUES
    (v_new_submission_id, 'email', 'pending'),
    (v_new_submission_id, 'whatsapp', 'pending');

  RETURN QUERY SELECT v_new_submission_id, v_new_created_at, FALSE;
END;
$$;

-- Restrict RPC execution to service_role only (public visitors must go through Next.js API)
REVOKE ALL ON FUNCTION public.submit_christmas_wishes(TEXT, TEXT, TEXT, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.submit_christmas_wishes(TEXT, TEXT, TEXT, UUID) FROM anon;
REVOKE ALL ON FUNCTION public.submit_christmas_wishes(TEXT, TEXT, TEXT, UUID) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.submit_christmas_wishes(TEXT, TEXT, TEXT, UUID) TO service_role;

-- ----------------------------------------------------------------------------
-- 5. Atomic Rate Limit Check RPC (service_role only)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_rate_key TEXT,
  p_window_seconds INTEGER DEFAULT 60,
  p_max_requests INTEGER DEFAULT 5
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_window_start TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  SELECT window_start, request_count
    INTO v_window_start, v_count
    FROM public.rate_limits
    WHERE rate_key = p_rate_key
    FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.rate_limits (rate_key, window_start, request_count)
    VALUES (p_rate_key, v_now, 1);
    RETURN TRUE;
  END IF;

  IF v_now - v_window_start > make_interval(secs => p_window_seconds) THEN
    UPDATE public.rate_limits
      SET window_start = v_now, request_count = 1
      WHERE rate_key = p_rate_key;
    RETURN TRUE;
  END IF;

  IF v_count >= p_max_requests THEN
    RETURN FALSE;
  END IF;

  UPDATE public.rate_limits
    SET request_count = request_count + 1
    WHERE rate_key = p_rate_key;
  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
