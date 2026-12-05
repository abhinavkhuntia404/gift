import { z } from 'zod';

export const MAX_WISH_LENGTH = 500;

/**
 * Strips ASCII control characters (except spaces) and normalizes whitespace
 * while preserving normal punctuation and emojis.
 */
export function sanitizeWishText(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const wishItemSchema = z
  .string()
  .transform(sanitizeWishText)
  .refine((val) => val.length >= 1, {
    message: 'Each wish must not be empty.',
  })
  .refine((val) => val.length <= MAX_WISH_LENGTH, {
    message: `Each wish must be ${MAX_WISH_LENGTH} characters or fewer.`,
  });

export const wishSubmissionSchema = z.object({
  wishes: z
    .tuple([wishItemSchema, wishItemSchema, wishItemSchema])
    .describe('Exactly three wishes for Santa'),
  idempotencyKey: z.string().uuid().optional(),
});

export type WishSubmissionInput = z.infer<typeof wishSubmissionSchema>;

export const updateWishStatusSchema = z.object({
  status: z.enum(['read', 'unread']),
});

export const markSubmissionReadSchema = z.object({
  submissionId: z.string().uuid(),
  status: z.enum(['read', 'unread']),
});
