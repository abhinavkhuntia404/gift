import { getSupabaseAdmin } from '@/lib/supabase/admin';

// Fallback in-memory rate limit store if Supabase RPC is unreachable
const memoryStore = new Map<string, { windowStart: number; count: number }>();

/**
 * Checks rate limit for a given key (e.g. client IP hash) using Supabase RPC
 * so it works across serverless Vercel instances, with an in-memory fallback.
 */
export async function checkRateLimit(
  rateKey: string,
  windowSeconds = 60,
  maxRequests = 5
): Promise<boolean> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_rate_key: rateKey,
      p_window_seconds: windowSeconds,
      p_max_requests: maxRequests,
    });

    if (!error && typeof data === 'boolean') {
      return data;
    }
  } catch {
    // Fall back to in-memory limiter if DB is temporarily unreachable
  }

  const now = Date.now();
  const entry = memoryStore.get(rateKey);
  if (!entry || now - entry.windowStart > windowSeconds * 1000) {
    memoryStore.set(rateKey, { windowStart: now, count: 1 });
    return true;
  }

  if (entry.count >= maxRequests) {
    return false;
  }

  entry.count += 1;
  return true;
}

/**
 * Extracts a client identifier from request headers without storing raw PII.
 */
export function getClientRateKey(headers: Headers, prefix = 'wishes'): string {
  const forwarded = headers.get('x-forwarded-for');
  const realIp = headers.get('x-real-ip');
  const rawIp = forwarded ? forwarded.split(',')[0].trim() : realIp || 'unknown';
  return `${prefix}:${rawIp}`;
}
