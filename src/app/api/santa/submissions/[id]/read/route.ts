import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOwnerSession } from '@/lib/supabase/server';
import { updateWishStatusSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { authorized, supabase } = await requireOwnerSession();
  if (!authorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: 'Invalid submission ID' }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = updateWishStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
  }

  const { error } = await supabase
    .from('wishes')
    .update({ status: parsed.data.status })
    .eq('submission_id', id);

  if (error) {
    return NextResponse.json({ error: 'Failed to update submission wishes' }, { status: 500 });
  }

  return NextResponse.json({ success: true, status: parsed.data.status }, { status: 200 });
}
