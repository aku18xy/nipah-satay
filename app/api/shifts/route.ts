import { NextRequest, NextResponse } from 'next/server';
import { getDbShifts, getDbActiveShift, createDbShift, isDbConnected } from '@/lib/db';
import { PosShift } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const activeShift = await getDbActiveShift();
    const allShifts = await getDbShifts();
    return NextResponse.json({
      activeShift,
      allShifts,
      isDbConnected: isDbConnected(),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to retrieve shifts', detail: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { cashierName, startingFloat, notes } = body;

    if (!cashierName || cashierName.trim() === '') {
      return NextResponse.json(
        { error: 'Nama juruwang diperlukan untuk memulakan syif' },
        { status: 400 }
      );
    }

    const floatVal = Number(startingFloat) || 0;
    const nowIso = new Date().toISOString();

    const newShift: PosShift = {
      id: `shift-${Date.now()}`,
      cashierName: cashierName.trim(),
      startTime: nowIso,
      startingFloat: floatVal,
      status: 'open',
      expectedCash: floatVal,
      cashSales: 0,
      qrSales: 0,
      cardSales: 0,
      totalSales: 0,
      totalOrders: 0,
      notes: notes?.trim() || '',
      createdAt: nowIso,
    };

    const saved = await createDbShift(newShift);
    return NextResponse.json({ success: true, shift: saved });
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Failed to start shift', detail: error.message },
      { status: 500 }
    );
  }
}
