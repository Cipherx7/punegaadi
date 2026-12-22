import { eq, sql } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import {
  dealers,
  phoneAccounts,
  type Dealer,
  type PhoneAccount,
} from '../src/db/schema.ts';
import {
  resolvePhoneRoleDecision,
  type AccountRole,
  type PhoneRoleDecision,
} from './phone-role';

export interface PhoneRoleLookupResult extends PhoneRoleDecision {
  phone: string;
  dealer: Dealer | null;
  account: PhoneAccount | null;
}

export async function getPhoneAccountByPhone(
  e164Phone: string
): Promise<PhoneAccount | null> {
  const rows = await db
    .select()
    .from(phoneAccounts)
    .where(eq(phoneAccounts.phone, e164Phone))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Looks up whether a normalized E.164 Indian mobile number belongs to a dealer,
 * a buyer, or a new user. Dealer ownership is strictly matched on `dealers.userId`
 * (`phone:<e164>`) so editable showroom contact numbers cannot be abused for takeover.
 */
export async function lookupPhoneRole(
  e164Phone: string
): Promise<PhoneRoleLookupResult> {
  const dealerUserId = `phone:${e164Phone}`;

  const [dealerRows, accountRows] = await Promise.all([
    db.select().from(dealers).where(eq(dealers.userId, dealerUserId)).limit(1),
    db
      .select()
      .from(phoneAccounts)
      .where(eq(phoneAccounts.phone, e164Phone))
      .limit(1),
  ]);

  const dealer = dealerRows[0] ?? null;
  const account = accountRows[0] ?? null;
  const decision = resolvePhoneRoleDecision({
    hasDealerProfile: Boolean(dealer),
    storedAccountRole: account?.role ?? null,
  });

  return {
    ...decision,
    phone: e164Phone,
    dealer,
    account,
  };
}

/**
 * Atomically records or updates a verified phone account in PostgreSQL.
 * - Recording a 'buyer' login never downgrades an existing 'dealer' row.
 * - Recording a 'dealer' login upgrades an existing 'buyer' row to 'dealer'.
 */
export async function upsertPhoneAccount(input: {
  phone: string;
  role: AccountRole;
  name?: string;
}): Promise<PhoneAccount> {
  const now = new Date();
  const cleanName = (input.name ?? '').trim().slice(0, 80);

  const [row] = await db
    .insert(phoneAccounts)
    .values({
      phone: input.phone,
      role: input.role,
      name: cleanName,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    })
    .onConflictDoUpdate({
      target: phoneAccounts.phone,
      set: {
        role:
          input.role === 'dealer'
            ? 'dealer'
            : sql`CASE WHEN ${phoneAccounts.role} = 'dealer' THEN 'dealer'::account_role ELSE 'buyer'::account_role END`,
        name: cleanName
          ? cleanName
          : sql`${phoneAccounts.name}`,
        updatedAt: now,
        lastLoginAt: now,
      },
    })
    .returning();

  return row;
}
