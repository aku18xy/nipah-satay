import { NextRequest, NextResponse } from 'next/server';
import { updateDbShift } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const nowIso = new Date().toISOString();
    const updates: any = { ...body };

    if (body.status === 'closed' || body.action === 'end') {
      updates.status = 'closed';
      updates.endTime = body.endTime || nowIso;
      updates.closedAt = nowIso;
    }

    const updated = await updateDbShift(id, updates);
    if (!updated) {
      return NextResponse.json({ error: 'Shift not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, shift: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to update shift', detail: error.message },
      { status: 500 }
    );
  }
}
