import { NextRequest, NextResponse } from 'next/server';
import { getDealerSession, verifyMutationOrigin } from '@/lib/session';
import {
  isSafeLogoUrl,
  isValidLegalRegType,
  isValidRequiredMapUrl,
  isValidSlug,
  normalizeEmail,
  normalizeIndianPhone,
  normalizeIndianPincode,
  slugifyDealerName,
  validateLegalRegNumber,
  type LegalRegType,
} from '@/lib/dealer-utils';
import {
  isValidGstinFormat,
  isValidOptionalGoogleMapsUrl,
  isValidTradeCertNumber,
  normalizeLanguagesList,
  normalizeNotificationPrefs,
  normalizeServicesList,
  normalizeShareLanguage,
  normalizeSpecialities,
  normalizeVerificationStatus,
  normalizeViewingSlot,
  normalizeWeeklyHours,
  type DealerProfileSectionId,
} from '@/lib/dealer-profile';
import {
  getDealerByUserId,
  ownsUploadedPhotos,
  ownsVerificationDocument,
  getDealerVerificationLogs,
  isSlugAvailable,
  mapDealerRowToFullProfile,
  recordDealerSlugRedirect,
  recordDealerVerificationLog,
  updateDealerProfile,
  updateDealerProfileFields,
} from '@/lib/dealer-queries';
import { revalidatePublicInventory } from '@/lib/revalidate';

const VERIFICATION_DOC_URL_RE =
  /^\/api\/dealer\/verification-doc\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isSafeCoverUrl(url: string | null | undefined): boolean {
  if (!url) return true;
  if (/^\/api\/photos\/[0-9a-f-]{36}$/i.test(url)) return true;
  if (url.length > 2_800_000) return false;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(url)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function GET() {
  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const dealer = await getDealerByUserId(session.userId);
    if (!dealer) {
      return NextResponse.json(
        { error: 'Dealer profile not found.' },
        { status: 404 }
      );
    }
    const verificationLogs = await getDealerVerificationLogs(dealer.id);
    return NextResponse.json({
      ok: true,
      dealer: mapDealerRowToFullProfile(dealer, session.identifier),
      verificationLogs,
    });
  } catch (error) {
    console.error('Failed to fetch dealer profile:', error);
    return NextResponse.json(
      { error: 'Could not load profile right now.' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json(
      { error: 'Invalid request origin.' },
      { status: 403 }
    );
  }

  const session = await getDealerSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const existing = await getDealerByUserId(session.userId);
    if (!existing) {
      return NextResponse.json(
        { error: 'Complete dealer setup first.' },
        { status: 404 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const section =
      typeof body.section === 'string'
        ? (body.section as DealerProfileSectionId)
        : null;

    if (section === 'business') {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const rawSlug =
        typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
      const about = typeof body.about === 'string' ? body.about.trim() : '';
      const logoUrl =
        typeof body.logoUrl === 'string' && body.logoUrl.trim()
          ? body.logoUrl.trim()
          : null;
      const coverUrl =
        typeof body.coverUrl === 'string' && body.coverUrl.trim()
          ? body.coverUrl.trim()
          : null;

      let establishedYear: number | null = null;
      if (
        body.establishedYear !== null &&
        body.establishedYear !== undefined &&
        body.establishedYear !== ''
      ) {
        const parsedYear = Number(body.establishedYear);
        const currentYear = new Date().getFullYear();
        if (
          !Number.isInteger(parsedYear) ||
          parsedYear < 1950 ||
          parsedYear > currentYear
        ) {
          return NextResponse.json(
            {
              error: `Enter a valid year between 1950 and ${currentYear}.`,
            },
            { status: 400 }
          );
        }
        establishedYear = parsedYear;
      }

      if (name.length < 2 || name.length > 80) {
        return NextResponse.json(
          { error: 'Enter a business name (2–80 characters).' },
          { status: 400 }
        );
      }

      if (!isValidSlug(rawSlug)) {
        return NextResponse.json(
          {
            error:
              'Page link must be 2–48 lowercase letters, numbers, or hyphens.',
          },
          { status: 400 }
        );
      }

      if (about.length > 300) {
        return NextResponse.json(
          { error: 'About must be 300 characters or fewer.' },
          { status: 400 }
        );
      }

      if (!isSafeLogoUrl(logoUrl)) {
        return NextResponse.json(
          { error: 'Logo must be a valid image under 1 MB.' },
          { status: 400 }
        );
      }

      if (coverUrl?.startsWith('/api/photos/') && !(await ownsUploadedPhotos(existing.id, [{ url: coverUrl }]))) {
        return NextResponse.json({ error: 'Cover photo must belong to your dealership.' }, { status: 400 });
      }

      if (!isSafeCoverUrl(coverUrl)) {
        return NextResponse.json(
          { error: 'Cover photo must be a valid image under 2 MB.' },
          { status: 400 }
        );
      }

      if (rawSlug !== existing.slug) {
        const available = await isSlugAvailable(rawSlug, existing.id);
        if (!available) {
          return NextResponse.json(
            { error: 'This page link is already taken. Choose another one.' },
            { status: 409 }
          );
        }
      }

      const previousSlug = existing.slug;
      const updated = await updateDealerProfileFields(existing.id, {
        name,
        slug: rawSlug,
        about,
        logoUrl,
        coverUrl,
        establishedYear,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Could not update profile.' },
          { status: 404 }
        );
      }

      if (rawSlug !== previousSlug) {
        await recordDealerSlugRedirect(previousSlug, rawSlug, existing.id);
      }

      revalidatePublicInventory({
        dealerSlug: updated.slug,
        previousDealerSlug: previousSlug,
      });

      return NextResponse.json({
        ok: true,
        dealer: mapDealerRowToFullProfile(updated, session.identifier),
        previousSlug,
      });
    }

    if (section === 'contact') {
      const contactName =
        typeof body.contactName === 'string' ? body.contactName.trim() : '';
      const phone =
        typeof body.phone === 'string' ? normalizeIndianPhone(body.phone) : null;
      const whatsappNumber =
        typeof body.whatsappNumber === 'string'
          ? normalizeIndianPhone(body.whatsappNumber)
          : null;
      const rawEmail =
        typeof body.email === 'string' ? body.email.trim() : '';
      const showPhonePublicly =
        typeof body.showPhonePublicly === 'boolean'
          ? body.showPhonePublicly
          : true;

      if (contactName.length < 2 || contactName.length > 80) {
        return NextResponse.json(
          { error: 'Enter a contact person name (2–80 characters).' },
          { status: 400 }
        );
      }

      if (!phone) {
        return NextResponse.json(
          { error: 'Enter a valid 10-digit Indian mobile number.' },
          { status: 400 }
        );
      }

      if (!whatsappNumber) {
        return NextResponse.json(
          { error: 'Enter a valid 10-digit WhatsApp number.' },
          { status: 400 }
        );
      }

      let email: string | null = null;
      if (rawEmail) {
        const normalizedEmail = normalizeEmail(rawEmail);
        if (!normalizedEmail) {
          return NextResponse.json(
            { error: 'Enter a valid email address.' },
            { status: 400 }
          );
        }
        email = normalizedEmail;
      }

      const updated = await updateDealerProfileFields(existing.id, {
        contactName,
        phone,
        whatsappNumber,
        email,
        showPhonePublicly,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Could not update contact details.' },
          { status: 404 }
        );
      }

      revalidatePublicInventory({ dealerSlug: updated.slug });

      return NextResponse.json({
        ok: true,
        dealer: mapDealerRowToFullProfile(updated, session.identifier),
      });
    }

    if (section === 'location') {
      const address =
        typeof body.address === 'string' ? body.address.trim() : '';
      const area = typeof body.area === 'string' ? body.area.trim() : '';
      const rawPincode =
        typeof body.pincode === 'string' ? body.pincode.trim() : '';
      const rawLandmark =
        typeof body.landmark === 'string' ? body.landmark.trim() : '';
      const rawMapUrl =
        typeof body.mapUrl === 'string' ? body.mapUrl.trim() : '';

      if (address.length < 5 || address.length > 240) {
        return NextResponse.json(
          { error: 'Enter your showroom address (5–240 characters).' },
          { status: 400 }
        );
      }

      if (area.length < 2 || area.length > 60) {
        return NextResponse.json(
          { error: 'Select or enter your Pune area or locality.' },
          { status: 400 }
        );
      }

      let pincode: string | null = null;
      if (rawPincode) {
        const normalizedPin = normalizeIndianPincode(rawPincode);
        if (!normalizedPin) {
          return NextResponse.json(
            { error: 'Enter a valid 6-digit PIN code.' },
            { status: 400 }
          );
        }
        pincode = normalizedPin;
      }

      if (rawLandmark.length > 120) {
        return NextResponse.json(
          { error: 'Landmark must be 120 characters or fewer.' },
          { status: 400 }
        );
      }

      if (!isValidOptionalGoogleMapsUrl(rawMapUrl)) {
        return NextResponse.json(
          { error: 'Enter a valid Google Maps link (https://...).' },
          { status: 400 }
        );
      }

      const mapUrl = rawMapUrl || null;
      const updated = await updateDealerProfileFields(existing.id, {
        address,
        area,
        pincode,
        landmark: rawLandmark || null,
        mapUrl,
        mapsUrl: mapUrl,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Could not update location details.' },
          { status: 404 }
        );
      }

      revalidatePublicInventory({ dealerSlug: updated.slug });

      return NextResponse.json({
        ok: true,
        dealer: mapDealerRowToFullProfile(updated, session.identifier),
      });
    }

    if (section === 'hours') {
      const hours = normalizeWeeklyHours(body.hours);
      const appointmentOnly = Boolean(body.appointmentOnly);
      const viewingSlot = normalizeViewingSlot(body.viewingSlot);

      const updated = await updateDealerProfileFields(existing.id, {
        hours,
        appointmentOnly,
        viewingSlot,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Could not update hours and viewing settings.' },
          { status: 404 }
        );
      }

      revalidatePublicInventory({ dealerSlug: updated.slug });

      return NextResponse.json({
        ok: true,
        dealer: mapDealerRowToFullProfile(updated, session.identifier),
      });
    }

    if (section === 'specialities') {
      const specialities = normalizeSpecialities(body.specialities);
      const services = normalizeServicesList(body.services);
      const languages = normalizeLanguagesList(body.languages);
      const shareLanguage = normalizeShareLanguage(body.shareLanguage);

      const updated = await updateDealerProfileFields(existing.id, {
        specialities,
        services,
        languages,
        shareLanguage,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Could not update specialities and services.' },
          { status: 404 }
        );
      }

      revalidatePublicInventory({ dealerSlug: updated.slug });

      return NextResponse.json({
        ok: true,
        dealer: mapDealerRowToFullProfile(updated, session.identifier),
      });
    }

    if (section === 'verification') {
      const rawGstin =
        typeof body.gstin === 'string'
          ? body.gstin.trim().toUpperCase().replace(/\s+/g, '')
          : '';
      const rawTradeCert =
        typeof body.tradeCertNo === 'string'
          ? body.tradeCertNo.trim().toUpperCase()
          : '';
      const rawDocUrl =
        typeof body.verificationDocUrl === 'string'
          ? body.verificationDocUrl.trim()
          : '';

      if (rawGstin && !isValidGstinFormat(rawGstin)) {
        return NextResponse.json(
          { error: 'Enter a valid 15-character GSTIN (e.g. 27ABCDE1234F1Z5).' },
          { status: 400 }
        );
      }

      if (rawTradeCert && !isValidTradeCertNumber(rawTradeCert)) {
        return NextResponse.json(
          {
            error:
              'Trade certificate number must be 4–40 letters, numbers, spaces, hyphens, or slashes.',
          },
          { status: 400 }
        );
      }

      if (rawDocUrl && !VERIFICATION_DOC_URL_RE.test(rawDocUrl)) {
        return NextResponse.json(
          { error: 'Invalid verification document reference.' },
          { status: 400 }
        );
      }

      if (rawDocUrl && !(await ownsVerificationDocument(existing.id, rawDocUrl))) {
        return NextResponse.json({ error: 'Verification document must belong to your dealership.' }, { status: 400 });
      }

      const rawAppealNote =
        typeof body.appealNote === 'string' ? body.appealNote.trim() : '';
      const isAppealOrResubmit = Boolean(body.resubmit);

      if (rawAppealNote.length > 500) {
        return NextResponse.json(
          { error: 'Appeal note must be 500 characters or fewer.' },
          { status: 400 }
        );
      }

      const nextGstin = rawGstin || null;
      const nextTradeCert = rawTradeCert || null;
      const nextDocUrl = rawDocUrl || null;
      const hasAnyVerification = Boolean(
        nextGstin || nextTradeCert || nextDocUrl
      );

      if (isAppealOrResubmit && !hasAnyVerification) {
        return NextResponse.json(
          {
            error:
              'Enter a GSTIN, trade certificate number, or upload a business document before resubmitting.',
          },
          { status: 400 }
        );
      }

      const currentStatus = normalizeVerificationStatus(
        existing.verificationStatus
      );
      const changedValues =
        nextGstin !== (existing.gstin ?? null) ||
        nextTradeCert !== (existing.tradeCertNo ?? null) ||
        nextDocUrl !== (existing.verificationDocUrl ?? null);

      let nextStatus = currentStatus;
      let nextNote = existing.verificationNote ?? null;

      if (!hasAnyVerification) {
        nextStatus = 'not_submitted';
        nextNote = null;
      } else if (isAppealOrResubmit) {
        nextStatus = 'pending';
        nextNote = null;
      } else if (
        changedValues ||
        currentStatus === 'not_submitted' ||
        currentStatus === 'needs_changes'
      ) {
        nextStatus = 'pending';
        nextNote = null;
      }

      const updated = await updateDealerProfileFields(existing.id, {
        gstin: nextGstin,
        tradeCertNo: nextTradeCert,
        verificationDocUrl: nextDocUrl,
        verificationStatus: nextStatus,
        verificationNote: nextNote,
        legalRegType: nextGstin ? 'gstin' : null,
        legalRegNumber: nextGstin,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Could not update verification details.' },
          { status: 404 }
        );
      }

      if (nextStatus === 'pending' && (currentStatus !== 'pending' || isAppealOrResubmit)) {
        const isResubmission =
          isAppealOrResubmit ||
          currentStatus === 'rejected' ||
          currentStatus === 'needs_changes';
        await recordDealerVerificationLog({
          dealerId: existing.id,
          action: isResubmission ? 'resubmitted' : 'submitted',
          fromStatus: currentStatus,
          toStatus: 'pending',
          note:
            rawAppealNote ||
            (isResubmission
              ? 'Resubmitted updated verification details for review.'
              : 'Submitted dealership verification details for review.'),
          actorIdentifier: session.identifier,
        });
      }

      revalidatePublicInventory({ dealerSlug: updated.slug });

      const verificationLogs = await getDealerVerificationLogs(updated.id);

      return NextResponse.json({
        ok: true,
        dealer: mapDealerRowToFullProfile(updated, session.identifier),
        verificationLogs,
      });
    }

    if (section === 'account') {
      const notificationPrefs = normalizeNotificationPrefs(
        body.notificationPrefs
      );

      const updated = await updateDealerProfileFields(existing.id, {
        notificationPrefs,
      });

      if (!updated) {
        return NextResponse.json(
          { error: 'Could not update account preferences.' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        ok: true,
        dealer: mapDealerRowToFullProfile(updated, session.identifier),
      });
    }

    // Legacy full-form fallback
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const slug =
      typeof body.slug === 'string' ? slugifyDealerName(body.slug) : '';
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

    if (address.length > 240) {
      return NextResponse.json(
        { error: 'Dealership address must be 240 characters or fewer.' },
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
        { error: 'Logo must be a valid PNG, JPG, or WebP image under 1 MB.' },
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

    const available = await isSlugAvailable(slug, existing.id);
    if (!available) {
      return NextResponse.json(
        { error: 'This link slug is already taken. Choose another one.' },
        { status: 409 }
      );
    }

    const previousSlug = existing.slug;
    const updated = await updateDealerProfile(existing.id, {
      name,
      slug,
      phone,
      whatsappNumber,
      address,
      pincode,
      mapUrl,
      area,
      sellerType,
      logoUrl,
      legalRegType,
      legalRegNumber,
    });

    if (!updated) {
      return NextResponse.json(
        { error: 'Could not update profile.' },
        { status: 404 }
      );
    }

    if (updated.slug !== previousSlug) {
      await recordDealerSlugRedirect(previousSlug, updated.slug, existing.id);
    }

    revalidatePublicInventory({
      dealerSlug: updated.slug,
      previousDealerSlug: previousSlug,
    });

    return NextResponse.json({
      ok: true,
      dealer: mapDealerRowToFullProfile(updated, session.identifier),
    });
  } catch (error: unknown) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';

    if (pgCode === '23505') {
      return NextResponse.json(
        { error: 'This page link is already taken. Choose another one.' },
        { status: 409 }
      );
    }

    console.error('Dealer profile update failed:', error);
    return NextResponse.json(
      { error: 'Could not save your profile right now. Please try again.' },
      { status: 500 }
    );
  }
}
