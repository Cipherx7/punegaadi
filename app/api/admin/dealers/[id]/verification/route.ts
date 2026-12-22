import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/src/db/index.ts';
import { dealers, dealerVerificationLogs } from '@/src/db/schema.ts';
import { verifyMutationOrigin } from '@/lib/session';
import { getAdminSession } from '@/lib/admin-session';
import { getAdminDealerDetail } from '@/lib/admin-queries';
import { validateAdminVerificationDecision } from '@/lib/admin-verification';
import { normalizeVerificationStatus } from '@/lib/dealer-profile';
import { revalidatePublicInventory } from '@/lib/revalidate';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid dealer ID.' }, { status: 400 });
  }

  try {
    const dealer = await getAdminDealerDetail(id);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Dealer not found.' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { ok: true, dealer },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to load dealer verification detail:', error);
    return NextResponse.json(
      { error: 'Could not load dealer details right now.' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: 'Invalid dealer ID.' }, { status: 400 });
  }

  try {
    const body = (await request.json()) as {
      decision?: unknown;
      note?: unknown;
    };

    const [existing] = await db
      .select({
        id: dealers.id,
        slug: dealers.slug,
        verificationStatus: dealers.verificationStatus,
      })
      .from(dealers)
      .where(eq(dealers.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Dealer not found.' }, { status: 404 });
    }

    const validated = validateAdminVerificationDecision({
      decision: body.decision,
      note: body.note,
      currentStatus: existing.verificationStatus,
    });

    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const fromStatus = normalizeVerificationStatus(existing.verificationStatus);

    await db.transaction(async (tx) => {
      await tx
        .update(dealers)
        .set({
          verificationStatus: validated.toStatus,
          verificationNote: validated.note,
        })
        .where(eq(dealers.id, existing.id));

      await tx.insert(dealerVerificationLogs).values({
        dealerId: existing.id,
        action: validated.action,
        fromStatus,
        toStatus: validated.toStatus,
        note: validated.note,
        actorIdentifier: session.identifier,
      });
    });

    revalidatePublicInventory({ dealerSlug: existing.slug });

    const updatedDealer = await getAdminDealerDetail(existing.id);

    return NextResponse.json(
      {
        ok: true,
        dealer: updatedDealer,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Failed to process admin verification decision:', error);
    return NextResponse.json(
      { error: 'Could not update verification status right now.' },
      { status: 500 }
    );
  }
}
