import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { cars } from '@/src/db/schema.ts';
import { PUBLIC_CAR_ID_REGEX } from '@/lib/registration';

export const runtime = 'nodejs';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id.trim().toLowerCase();

  if (!PUBLIC_CAR_ID_REGEX.test(cleanId)) {
    return NextResponse.json({ action: 'not_found' }, { status: 404 });
  }

  try {
    const [row] = await db
      .select({
        regNumber: cars.regNumber,
        plateVisibility: cars.plateVisibility,
        showRegNumber: cars.showRegNumber,
      })
      .from(cars)
      .where(
        and(
          eq(cars.publicId, cleanId),
          inArray(cars.status, ['active', 'sold'])
        )
      )
      .orderBy(
        sql`CASE WHEN ${cars.status} = 'active' THEN 0 ELSE 1 END`,
        desc(cars.updatedAt)
      )
      .limit(1);

    if (!row) {
      return NextResponse.json({ action: 'not_found' }, { status: 404 });
    }

    if (row.plateVisibility === 'shown' && row.showRegNumber) {
      return NextResponse.json(
        { action: 'redirect', location: `/${row.regNumber}` },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { action: 'render' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to resolve hidden car path:', error);
    return NextResponse.json({ action: 'render' }, { status: 500 });
  }
}
