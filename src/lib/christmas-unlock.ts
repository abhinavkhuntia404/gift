/**
 * Server-side Christmas Unlock & IST Timezone Utilities.
 * Unlock target: December 25, 2026 at 00:00:00 Asia/Kolkata (UTC+05:30).
 */

export const CHRISTMAS_UNLOCK_ISO_IST = '2026-12-25T00:00:00+05:30';
export const CHRISTMAS_UNLOCK_TIMESTAMP_MS = Date.parse(CHRISTMAS_UNLOCK_ISO_IST);

export interface UnlockStatus {
  unlocked: boolean;
  serverNowMs: number;
  unlockAtMs: number;
  unlockAtIso: string;
  timezone: 'Asia/Kolkata';
  remainingMs: number;
}

/**
 * Computes unlock status strictly from the server clock in Asia/Kolkata.
 */
export function getServerUnlockStatus(nowMs: number = Date.now()): UnlockStatus {
  const forceUnlock = process.env.DEMO_FORCE_UNLOCK === 'true';
  const remainingMs = forceUnlock ? 0 : Math.max(0, CHRISTMAS_UNLOCK_TIMESTAMP_MS - nowMs);
  return {
    unlocked: forceUnlock || nowMs >= CHRISTMAS_UNLOCK_TIMESTAMP_MS,
    serverNowMs: nowMs,
    unlockAtMs: forceUnlock ? nowMs : CHRISTMAS_UNLOCK_TIMESTAMP_MS,
    unlockAtIso: CHRISTMAS_UNLOCK_ISO_IST,
    timezone: 'Asia/Kolkata',
    remainingMs,
  };
}

/**
 * Formats a Date or ISO timestamp in Asia/Kolkata (IST) for display and notifications.
 */
export function formatIST(input: string | number | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date) + ' IST'
  );
}
