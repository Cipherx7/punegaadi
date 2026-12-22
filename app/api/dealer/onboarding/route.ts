import { NextRequest, NextResponse } from 'next/server';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import {
  isSafeLogoUrl,
  isValidLegalRegType,
  isValidRequiredMapUrl,
  isValidSlug,
  normalizeIndianPhone,
  normalizeIndianPincode,
  slugifyDealerName,
  validateLegalRegNumber,
  type LegalRegType,
} from '@/lib/dealer-utils';
import {
  createDealerProfile,
  getDealerByUserId,
  isSlugAvailable,
} from '@/lib/dealer-queries';
import { revalidatePublicInventory } from '@/lib/revalidate';
import { upsertPhoneAccount } from '@/lib/phone-account-queries';

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const existing = await getDealerByUserId(session.userId);
    if (existing) {
      return NextResponse.json({ ok: true, dealer: existing, redirectTo: '/dealer' });
    }

    const body = (await request.json()) as {
      name?: unknown;
      slug?: unknown;
      contactName?: unknown;
      phone?: unknown;
      whatsappNumber?: unknown;
      area?: unknown;
      address?: unknown;
      pincode?: unknown;
      landmark?: unknown;
      mapUrl?: unknown;
      sellerType?: unknown;
      logoUrl?: unknown;
      legalRegType?: unknown;
      legalRegNumber?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const slug =
      typeof body.slug === 'string' ? slugifyDealerName(body.slug) : '';
    const contactName =
      typeof body.contactName === 'string' ? body.contactName.trim() : '';
    const phone =
      typeof body.phone === 'string' ? normalizeIndianPhone(body.phone) : null;
    const whatsappNumber =
      typeof body.whatsappNumber === 'string'
        ? normalizeIndianPhone(body.whatsappNumber)
        : null;
    const area = typeof body.area === 'string' ? body.area.trim() : '';
    const address =
      typeof body.address === 'string' ? body.address.trim() : '';
    const rawPincode =
      typeof body.pincode === 'string' ? body.pincode.trim() : '';
    const landmark =
      typeof body.landmark === 'string' && body.landmark.trim()
        ? body.landmark.trim()
        : null;
    const rawMapUrl =
      typeof body.mapUrl === 'string' ? body.mapUrl.trim() : '';
    if (body.sellerType === 'individual') {
      return NextResponse.json(
        { error: 'Only car dealers can list cars on PuneGaadi.' },
        { status: 400 }
      );
    }
    const sellerType = 'dealer' as const;
    const logoUrl =
      typeof body.logoUrl === 'string' && body.logoUrl.trim()
        ? body.logoUrl.trim()
        : null;
    const rawLegalType =
      typeof body.legalRegType === 'string' && body.legalRegType.trim()
        ? body.legalRegType.trim()
        : null;
    const rawLegalNumber =
      typeof body.legalRegNumber === 'string'
        ? body.legalRegNumber.trim()
        : '';

    if (name.length < 2 || name.length > 80) {
      return NextResponse.json(
        { error: 'Enter a dealership name (2–80 characters).' },
        { status: 400 }
      );
    }

    if (!isValidSlug(slug)) {
      return NextResponse.json(
        { error: 'Slug must be 2–48 lowercase letters, numbers, or hyphens.' },
        { status: 400 }
      );
    }

    if (contactName.length < 2 || contactName.length > 80) {
      return NextResponse.json(
        { error: 'Enter a contact person name (2–80 characters).' },
        { status: 400 }
      );
    }

    if (!phone) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian phone number.' },
        { status: 400 }
      );
    }

    if (!whatsappNumber) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit WhatsApp number.' },
        { status: 400 }
      );
    }

    if (area.length < 2 || area.length > 60) {
      return NextResponse.json(
        { error: 'Enter your Pune area or locality.' },
        { status: 400 }
      );
    }

    if (address.length < 5 || address.length > 240) {
      return NextResponse.json(
        { error: 'Enter your dealership address (5–240 characters).' },
        { status: 400 }
      );
    }

    if (landmark && landmark.length > 120) {
      return NextResponse.json(
        { error: 'Landmark must be 120 characters or fewer.' },
        { status: 400 }
      );
    }

    let pincode: string | null = null;
    if (rawPincode) {
      const normalizedPin = normalizeIndianPincode(rawPincode);
      if (!normalizedPin) {
        return NextResponse.json(
          { error: 'Enter a valid 6-digit Indian pincode.' },
          { status: 400 }
        );
      }
      pincode = normalizedPin;
    }

    if (!isValidRequiredMapUrl(rawMapUrl)) {
      return NextResponse.json(
        {
          error:
            'Add a valid Google Maps link or pick your dealership location on the map.',
        },
        { status: 400 }
      );
    }
    const mapUrl = rawMapUrl;

    if (!isSafeLogoUrl(logoUrl)) {
      return NextResponse.json(
        { error: 'Logo must be a valid PNG, JPG, or WebP image under 500 KB.' },
        { status: 400 }
      );
    }

    let legalRegType: LegalRegType | null = null;
    let legalRegNumber: string | null = null;
    if (rawLegalNumber) {
      if (!isValidLegalRegType(rawLegalType)) {
        return NextResponse.json(
          { error: 'Choose the company registration document type.' },
          { status: 400 }
        );
      }
      const checked = validateLegalRegNumber(rawLegalType, rawLegalNumber);
      if (!checked.valid) {
        return NextResponse.json(
          { error: checked.error ?? 'Invalid company registration number.' },
          { status: 400 }
        );
      }
      legalRegType = rawLegalType;
      legalRegNumber = checked.normalized;
    }

    const available = await isSlugAvailable(slug);
    if (!available) {
      return NextResponse.json(
        { error: 'This link slug is already taken. Choose another one.' },
        { status: 409 }
      );
    }

    const dealer = await createDealerProfile({
      userId: session.userId,
      name,
      slug,
      contactName,
      phone,
      whatsappNumber,
      address,
      pincode,
      landmark,
      mapUrl,
      area,
      sellerType,
      logoUrl,
      legalRegType,
      legalRegNumber,
    });

    if (session.channel === 'phone') {
      await upsertPhoneAccount({
        phone: session.identifier,
        role: 'dealer',
        name: dealer.contactName || dealer.name,
      });
    }

    revalidatePublicInventory({ dealerSlug: dealer.slug });

    return NextResponse.json(
      { ok: true, dealer, redirectTo: '/dealer' },
      { status: 201 }
    );
  } catch (error: unknown) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';

    if (pgCode === '23505') {
      return NextResponse.json(
        { error: 'This link slug is already taken. Choose another one.' },
        { status: 409 }
      );
    }

    console.error('Dealer onboarding failed:', error);
    return NextResponse.json(
      { error: 'Could not save your profile right now. Please try again.' },
      { status: 500 }
    );
  }
}
