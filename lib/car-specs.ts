import {
  formatPriceLakh,
  matchesTransmission,
  type CatalogueIndex,
  type Engine,
  type Model,
  type Trim,
  type Variant,
} from './catalogue-core';

export interface CarSpecInput {
  make: string;
  model: string;
  variant?: string | null;
  year: number;
  fuel: string;
  transmission: string;
  bodyType?: string | null;
  kmDriven?: number | null;
  ownerCount?: number | null;
  color?: string | null;
  keysCount?: number | null;
  serviceHistory?: 'full' | 'partial' | 'none' | null;
  accidentFree?: boolean | null;
  insuranceValidTill?: string | null;
  fitnessValidTill?: string | null;
  pucValidTill?: string | null;
  taxValidTill?: string | null;
  insuranceCompany?: string | null;
  registeredAt?: string | null;
  registeredPlace?: string | null;
  rtoCode?: string | null;
  manufacturingMonthYr?: string | null;
  rcStatus?: string | null;
  rcNorms?: string | null;
  vehicleClassDesc?: string | null;
  seatCapacity?: number | null;
  hypothecation?: boolean | null;
  financier?: string | null;
  rtoNocIssued?: boolean | null;
}

export interface CarSpecItem {
  label: string;
  value: string;
}

export interface CarSpecSection {
  id: string;
  title: string;
  items: CarSpecItem[];
}

export interface CarSpecResult {
  matched: boolean;
  matchedModelLabel: string | null;
  matchedVariantUrl: string | null;
  referenceExShowroomPrice: string | null;
  attributionCredit: string | null;
  attributionLink: string | null;
  sections: CarSpecSection[];
}

const BRAND_ALIASES: Record<string, string> = {
  maruti: 'maruti suzuki',
  'maruti suzuki': 'maruti suzuki',
  suzuki: 'maruti suzuki',
  mercedes: 'mercedes-benz',
  'mercedes benz': 'mercedes-benz',
  'mercedes-benz': 'mercedes-benz',
  vw: 'volkswagen',
  volkswagen: 'volkswagen',
  mg: 'mg',
  'mg motor': 'mg',
  'land rover': 'land rover',
  landrover: 'land rover',
  citroen: 'citroen',
  'citroën': 'citroen',
  skoda: 'skoda',
  'škoda': 'skoda',
};

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeBrand(value: string): string {
  const cleaned = normalizeKey(value);
  return BRAND_ALIASES[cleaned] ?? cleaned;
}

function tokenize(value: string): string[] {
  return normalizeKey(value)
    .split(' ')
    .filter((token) => token.length > 0);
}

function normalizeFuel(value: string): string {
  const lower = normalizeKey(value);
  if (lower.includes('cng')) return 'cng';
  if (lower.includes('electric') || lower === 'ev') return 'electric';
  if (lower.includes('hybrid')) return 'hybrid';
  if (lower.includes('diesel')) return 'diesel';
  if (lower.includes('petrol')) return 'petrol';
  return lower;
}

function toTransmissionFilter(transmission: string): string {
  const upper = transmission.trim().toUpperCase();
  if (upper.includes('MANUAL') || upper === 'MT') return 'MT';
  if (upper.includes('AMT')) return 'AMT';
  if (upper.includes('IMT')) return 'IMT';
  if (upper.includes('DCT') || upper.includes('DCA') || upper.includes('DSG')) {
    return 'DCT';
  }
  if (upper.includes('CVT')) return 'CVT';
  if (upper.includes('AUTO') || upper === 'AT') return 'AT';
  return upper;
}

function formatBoolean(value: boolean | undefined): string | null {
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return null;
}

const UPPERCASE_WORDS = new Set(['suv', 'muv', 'mpv', 'cng', 'ev', 'awd', 'fwd', 'rwd', '4wd', 'adas']);

function formatSentenceCase(raw: string): string {
  const cleaned = raw.replace(/_/g, ' ').trim();
  if (!cleaned) return cleaned;
  const lower = cleaned.toLowerCase();
  if (UPPERCASE_WORDS.has(lower)) return lower.toUpperCase();
  return cleaned
    .split(/\s+/)
    .map((word, idx) => {
      const lw = word.toLowerCase();
      if (UPPERCASE_WORDS.has(lw)) return lw.toUpperCase();
      return idx === 0 ? lw.charAt(0).toUpperCase() + lw.slice(1) : lw;
    })
    .join(' ');
}

function formatIndianKmValue(km: number): string {
  return `${Math.round(km).toLocaleString('en-IN')} km`;
}

function formatOwnerValue(count: number): string {
  if (count === 1) return '1st owner';
  if (count === 2) return '2nd owner';
  if (count === 3) return '3rd owner';
  return `${count}th owner`;
}

function formatValidity(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
}

function findMatchingModel(
  index: CatalogueIndex,
  make: string,
  modelName: string
): Model | null {
  const targetBrand = normalizeBrand(make);
  const rawModel = normalizeKey(modelName);
  if (!rawModel) return null;

  const strippedModel = rawModel.startsWith(`${targetBrand} `)
    ? rawModel.slice(targetBrand.length).trim()
    : rawModel;
  const compactTarget = strippedModel.replace(/\s+/g, '');

  let bestModel: Model | null = null;
  let bestScore = 0;

  for (const candidate of index.catalogue.models) {
    const candidateBrand = normalizeBrand(candidate.brand);
    if (targetBrand && candidateBrand !== targetBrand) {
      continue;
    }

    const candidateName = normalizeKey(candidate.name);
    const compactCandidate = candidateName.replace(/\s+/g, '');

    let score = 0;
    if (candidateName === strippedModel || compactCandidate === compactTarget) {
      score = 100;
    } else if (
      candidateName.startsWith(strippedModel) ||
      strippedModel.startsWith(candidateName)
    ) {
      score = 80;
    } else if (
      compactCandidate.includes(compactTarget) ||
      compactTarget.includes(compactCandidate)
    ) {
      score = 65;
    } else {
      const targetTokens = tokenize(strippedModel);
      const candidateTokens = new Set(tokenize(candidateName));
      const overlap = targetTokens.filter((t) => candidateTokens.has(t)).length;
      if (overlap > 0) {
        score = Math.round((overlap / Math.max(targetTokens.length, candidateTokens.size)) * 60);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestModel = candidate;
    }
  }

  return bestScore >= 50 ? bestModel : null;
}

function selectBestVariant(
  model: Model,
  car: CarSpecInput
): {
  variant: Variant | null;
  engine: Engine | null;
  trim: Trim | null;
} {
  const enginesById = new Map<string, Engine>();
  for (const eng of model.engines ?? []) {
    enginesById.set(eng.id, eng);
  }
  const trimsById = new Map<string, Trim>();
  for (const trim of model.trims ?? []) {
    trimsById.set(trim.id, trim);
  }

  const targetFuel = normalizeFuel(car.fuel);
  const targetTrans = toTransmissionFilter(car.transmission);
  const variantTokens = tokenize(car.variant ?? '');

  let bestVariant: Variant | null = null;
  let bestScore = -1;

  for (const variant of model.variants ?? []) {
    const engine = enginesById.get(variant.engineId) ?? null;
    const trim = trimsById.get(variant.trimId) ?? null;
    let score = 0;

    if (engine?.fuel && normalizeFuel(engine.fuel) === targetFuel) {
      score += 40;
    }

    if (variant.transmission && matchesTransmission(variant.transmission, targetTrans)) {
      score += 25;
    }

    if (variantTokens.length > 0 && trim?.name) {
      const trimTokens = new Set(tokenize(trim.name));
      let matches = 0;
      for (const token of variantTokens) {
        if (trimTokens.has(token)) matches += 1;
      }
      if (normalizeKey(trim.name) === normalizeKey(car.variant ?? '')) {
        score += 50;
      } else if (matches > 0) {
        score += Math.min(35, matches * 15);
      }
    }

    // Slight preference for mid/well-documented trims when variant is unspecified
    if (variantTokens.length === 0 && trim?.features) {
      score += 2;
    }

    if (score > bestScore) {
      bestScore = score;
      bestVariant = variant;
    }
  }

  if (bestVariant) {
    return {
      variant: bestVariant,
      engine: enginesById.get(bestVariant.engineId) ?? null,
      trim: trimsById.get(bestVariant.trimId) ?? null,
    };
  }

  const fallbackEngine =
    (model.engines ?? []).find((e) => normalizeFuel(e.fuel) === targetFuel) ??
    model.engines?.[0] ??
    null;
  const fallbackTrim = model.trims?.[0] ?? null;

  return { variant: null, engine: fallbackEngine, trim: fallbackTrim };
}

function getDimensionNumber(
  model: Model,
  key: keyof NonNullable<Model['dimensions']>
): number | undefined {
  const fromObj = model.dimensions?.[key];
  if (typeof fromObj === 'number' && Number.isFinite(fromObj)) return fromObj;
  const fromTop = model[key];
  if (typeof fromTop === 'number' && Number.isFinite(fromTop)) return fromTop;
  return undefined;
}

export function buildCarSpecSections(
  index: CatalogueIndex,
  car: CarSpecInput
): CarSpecResult {
  const matchedModel = findMatchingModel(index, car.make, car.model);
  const sections: CarSpecSection[] = [];

  // Primary RC & registration section (built first so verified RC/API facts take precedence)
  const rcItems: CarSpecItem[] = [];
  if (car.rtoCode?.trim()) {
    rcItems.push({ label: 'RTO code', value: car.rtoCode.trim() });
  }
  if (car.registeredPlace?.trim()) {
    rcItems.push({
      label: 'Registered place',
      value: car.registeredPlace.trim(),
    });
  }
  if (car.manufacturingMonthYr?.trim()) {
    rcItems.push({
      label: 'Mfg month / year',
      value: car.manufacturingMonthYr.trim(),
    });
  }
  const regDate = formatValidity(car.registeredAt);
  if (regDate) {
    rcItems.push({ label: 'Registration date', value: regDate });
  }
  if (car.rcStatus?.trim()) {
    rcItems.push({ label: 'RC status', value: car.rcStatus.trim() });
  }
  if (car.vehicleClassDesc?.trim()) {
    rcItems.push({
      label: 'Vehicle class',
      value: car.vehicleClassDesc.trim(),
    });
  }
  if (car.rcNorms?.trim()) {
    rcItems.push({ label: 'Emission norms', value: car.rcNorms.trim() });
  }
  if (car.insuranceCompany?.trim()) {
    rcItems.push({
      label: 'Insurance company',
      value: car.insuranceCompany.trim(),
    });
  }
  const insurance = formatValidity(car.insuranceValidTill);
  if (insurance) {
    rcItems.push({ label: 'Insurance valid till', value: insurance });
  }
  const fitness = formatValidity(car.fitnessValidTill);
  if (fitness) {
    rcItems.push({ label: 'Fitness valid till', value: fitness });
  }
  const puc = formatValidity(car.pucValidTill);
  if (puc) {
    rcItems.push({ label: 'PUC valid till', value: puc });
  }
  const tax = formatValidity(car.taxValidTill);
  if (tax) {
    rcItems.push({ label: 'Road tax valid till', value: tax });
  }
  if (car.financier?.trim()) {
    rcItems.push({
      label: 'Financier / hypothecation',
      value: car.financier.trim(),
    });
  } else if (car.hypothecation !== undefined && car.hypothecation !== null) {
    rcItems.push({
      label: 'Hypothecation',
      value: car.hypothecation ? 'Yes' : 'No',
    });
  }
  if (car.rtoNocIssued !== undefined && car.rtoNocIssued !== null) {
    rcItems.push({
      label: 'RTO NOC issued',
      value: car.rtoNocIssued ? 'Yes' : 'No',
    });
  }

  const hasExtendedRcSection = Boolean(
    car.rtoCode?.trim() ||
      car.registeredPlace?.trim() ||
      car.manufacturingMonthYr?.trim() ||
      car.registeredAt ||
      car.rcStatus?.trim() ||
      car.vehicleClassDesc?.trim() ||
      car.rcNorms?.trim() ||
      car.insuranceCompany?.trim() ||
      car.pucValidTill ||
      car.taxValidTill ||
      car.financier?.trim() ||
      (car.hypothecation !== undefined && car.hypothecation !== null) ||
      (car.rtoNocIssued !== undefined && car.rtoNocIssued !== null)
  );

  if (hasExtendedRcSection && rcItems.length > 0) {
    sections.push({
      id: 'rc',
      title: 'RC & compliance details',
      items: rcItems,
    });
  }

  let matchedModelLabel: string | null = null;
  let matchedVariantUrl: string | null = null;
  let referenceExShowroomPrice: string | null = null;

  if (matchedModel) {
    const { variant, engine, trim } = selectBestVariant(matchedModel, car);
    matchedModelLabel = car.variant?.trim()
      ? `${car.make} ${car.model} · ${car.variant.trim()}`
      : trim?.name
        ? `${matchedModel.brand} ${matchedModel.name} · ${trim.name}`
        : `${matchedModel.brand} ${matchedModel.name}`;
    matchedVariantUrl = variant?.url ?? null;
    referenceExShowroomPrice = formatPriceLakh(variant?.price);

    // 1. Engine & performance (primary car/RC fuel & transmission take precedence; VariantWise fills missing engineering data)
    const engineItems: CarSpecItem[] = [];
    const primaryFuel = car.fuel?.trim()
      ? car.fuel.trim()
      : engine?.fuel
        ? formatSentenceCase(engine.fuel)
        : null;
    const primaryTransmission =
      car.transmission?.trim() || variant?.transmission || null;

    if (engine) {
      if (engine.name) {
        engineItems.push({ label: 'Engine / motor', value: engine.name });
      }
      if (typeof engine.displacementCc === 'number') {
        engineItems.push({
          label: 'Displacement',
          value: `${engine.displacementCc.toLocaleString('en-IN')} cc`,
        });
      }
      if (typeof engine.powerPs === 'number') {
        engineItems.push({ label: 'Max power', value: `${engine.powerPs} PS` });
      }
      if (typeof engine.torqueNm === 'number') {
        engineItems.push({
          label: 'Max torque',
          value: `${engine.torqueNm} Nm`,
        });
      }
    }
    if (primaryFuel) {
      engineItems.push({ label: 'Fuel type', value: primaryFuel });
    }
    if (primaryTransmission) {
      engineItems.push({ label: 'Gearbox', value: primaryTransmission });
    }
    if (engine) {
      if (engine.driveType) {
        engineItems.push({
          label: 'Drive type',
          value: engine.driveType.toUpperCase(),
        });
      }
      if (typeof engine.batteryKwh === 'number') {
        engineItems.push({
          label: 'Battery pack',
          value: `${engine.batteryKwh} kWh`,
        });
      }
      if (typeof engine.rangeKmClaimed === 'number') {
        engineItems.push({
          label: 'Claimed range',
          value: `${engine.rangeKmClaimed} km`,
        });
      }
      const efficiency =
        (variant?.transmission &&
          engine.officialEfficiencyByTransmission?.[variant.transmission]) ??
        engine.officialEfficiency ??
        engine.mileageKmpl;
      if (typeof efficiency === 'number' && !engine.batteryKwh) {
        const unit =
          normalizeFuel(primaryFuel ?? engine.fuel) === 'cng'
            ? 'km/kg'
            : 'km/l';
        engineItems.push({
          label: 'Claimed mileage',
          value: `${efficiency} ${unit}`,
        });
      }
      if (typeof engine.dcChargingKw === 'number') {
        engineItems.push({
          label: 'DC fast charging',
          value: `${engine.dcChargingKw} kW`,
        });
      }
      if (typeof engine.e20Compliant === 'boolean') {
        engineItems.push({
          label: 'E20 fuel compliant',
          value: engine.e20Compliant ? 'Yes' : 'No',
        });
      }
    }
    if (engineItems.length > 0) {
      sections.push({
        id: 'engine',
        title: 'Engine & performance',
        items: engineItems,
      });
    }

    // 2. Dimensions & capacity (primary bodyType & seatCapacity > 0 override VariantWise)
    const dimItems: CarSpecItem[] = [];
    const primaryBodyStyle =
      car.bodyType?.trim() && car.bodyType.trim().toLowerCase() !== 'other'
        ? formatSentenceCase(car.bodyType)
        : matchedModel.bodyStyle || matchedModel.bodyType
          ? formatSentenceCase(matchedModel.bodyStyle ?? matchedModel.bodyType ?? '')
          : null;
    if (primaryBodyStyle) {
      dimItems.push({ label: 'Body style', value: primaryBodyStyle });
    }
    const resolvedSeats =
      typeof car.seatCapacity === 'number' && car.seatCapacity > 0
        ? car.seatCapacity
        : typeof matchedModel.seats === 'number' && matchedModel.seats > 0
          ? matchedModel.seats
          : null;
    if (resolvedSeats !== null) {
      dimItems.push({
        label: 'Seating capacity',
        value: `${resolvedSeats} seats`,
      });
    }

    const lengthMm = getDimensionNumber(matchedModel, 'lengthMm');
    const widthMm = getDimensionNumber(matchedModel, 'widthMm');
    const heightMm = getDimensionNumber(matchedModel, 'heightMm');
    if (lengthMm && widthMm && heightMm) {
      dimItems.push({
        label: 'L × W × H',
        value: `${lengthMm} × ${widthMm} × ${heightMm} mm`,
      });
    }
    const wheelbaseMm = getDimensionNumber(matchedModel, 'wheelbaseMm');
    if (wheelbaseMm) {
      dimItems.push({ label: 'Wheelbase', value: `${wheelbaseMm} mm` });
    }
    const gcMm = getDimensionNumber(matchedModel, 'groundClearanceMm');
    if (gcMm) {
      dimItems.push({ label: 'Ground clearance', value: `${gcMm} mm` });
    }
    const bootLitres =
      typeof engine?.bootLitres === 'number'
        ? engine.bootLitres
        : getDimensionNumber(matchedModel, 'bootLitres');
    if (bootLitres) {
      dimItems.push({ label: 'Boot space', value: `${bootLitres} L` });
    }
    const fuelTankL = getDimensionNumber(matchedModel, 'fuelTankL');
    if (fuelTankL) {
      dimItems.push({ label: 'Fuel tank', value: `${fuelTankL} L` });
    }
    const kerbWeightKg = getDimensionNumber(matchedModel, 'kerbWeightKg');
    if (kerbWeightKg) {
      dimItems.push({ label: 'Kerb weight', value: `${kerbWeightKg} kg` });
    }
    if (matchedModel.warrantyYears && matchedModel.warrantyKm) {
      dimItems.push({
        label: 'Factory warranty',
        value: `${matchedModel.warrantyYears} yrs / ${matchedModel.warrantyKm.toLocaleString('en-IN')} km`,
      });
    }
    if (dimItems.length > 0) {
      sections.push({
        id: 'dimensions',
        title: 'Dimensions & capacity',
        items: dimItems,
      });
    }

    // 3. Safety & features (VariantWise fills missing equipment list)
    const featureItems: CarSpecItem[] = [];
    const features = trim?.features;
    if (features) {
      if (typeof features.airbags === 'number') {
        featureItems.push({ label: 'Airbags', value: `${features.airbags}` });
      }
      if (typeof features.adas === 'string' && features.adas.trim()) {
        featureItems.push({
          label: 'ADAS',
          value: formatSentenceCase(features.adas),
        });
      }
      const esc = formatBoolean(features.esc);
      if (esc) {
        featureItems.push({ label: 'Electronic stability control', value: esc });
      }
      const allDisc = formatBoolean(features.allDiscBrakes);
      if (allDisc) {
        featureItems.push({ label: 'All-disc brakes', value: allDisc });
      }
      const isofix = formatBoolean(features.isofix);
      if (isofix) featureItems.push({ label: 'ISOFIX mounts', value: isofix });
      const tpms = formatBoolean(features.tpms);
      if (tpms) {
        featureItems.push({ label: 'Tyre pressure monitor', value: tpms });
      }
      if (features.camera360) {
        featureItems.push({
          label: 'Parking camera',
          value: '360-degree camera',
        });
      } else if (features.rearCamera) {
        featureItems.push({
          label: 'Parking camera',
          value: 'Rear view camera',
        });
      }
      if (typeof features.sunroof === 'string' && features.sunroof.trim()) {
        featureItems.push({
          label: 'Sunroof',
          value: formatSentenceCase(features.sunroof),
        });
      }
      if (typeof features.touchscreenIn === 'number') {
        featureItems.push({
          label: 'Infotainment screen',
          value: `${features.touchscreenIn}-inch touchscreen`,
        });
      }
      const cruise = formatBoolean(features.cruiseControl);
      if (cruise) {
        featureItems.push({ label: 'Cruise control', value: cruise });
      }
      const autoClimate = formatBoolean(features.autoClimate);
      if (autoClimate) {
        featureItems.push({
          label: 'Auto climate control',
          value: autoClimate,
        });
      }
      const wireless = formatBoolean(features.wirelessCharger);
      if (wireless) {
        featureItems.push({ label: 'Wireless charger', value: wireless });
      }
      const ventilated = formatBoolean(features.ventilatedFrontSeats);
      if (ventilated) {
        featureItems.push({
          label: 'Ventilated front seats',
          value: ventilated,
        });
      }
    }
    if (featureItems.length > 0) {
      sections.push({
        id: 'features',
        title: 'Safety & features',
        items: featureItems,
      });
    }
  } else if (hasExtendedRcSection) {
    matchedModelLabel = `${car.make} ${car.model}${
      car.variant?.trim() ? ` · ${car.variant.trim()}` : ''
    }`;
  }

  // 4. Listing & ownership details (always populated from the primary car/RC entry; never includes owner name)
  const listingItems: CarSpecItem[] = [
    { label: 'Make', value: car.make },
    { label: 'Model', value: car.model },
    ...(car.variant?.trim()
      ? [{ label: 'Variant', value: car.variant.trim() }]
      : []),
    { label: 'Model year', value: String(car.year) },
    ...(car.bodyType?.trim()
      ? [{ label: 'Body type', value: formatSentenceCase(car.bodyType) }]
      : []),
    { label: 'Fuel', value: car.fuel },
    { label: 'Transmission', value: car.transmission },
    ...(typeof car.seatCapacity === 'number' && car.seatCapacity > 0
      ? [{ label: 'Seating capacity', value: `${car.seatCapacity} seats` }]
      : []),
    ...(car.color?.trim()
      ? [{ label: 'Colour', value: car.color.trim() }]
      : []),
    ...(typeof car.kmDriven === 'number'
      ? [{ label: 'Odometer', value: formatIndianKmValue(car.kmDriven) }]
      : []),
    ...(typeof car.ownerCount === 'number'
      ? [{ label: 'Ownership', value: formatOwnerValue(car.ownerCount) }]
      : []),
    ...(typeof car.keysCount === 'number'
      ? [{ label: 'Keys available', value: String(car.keysCount) }]
      : []),
    ...(car.serviceHistory
      ? [
          {
            label: 'Service history',
            value:
              car.serviceHistory === 'full'
                ? 'Full'
                : car.serviceHistory === 'partial'
                  ? 'Partial'
                  : 'None',
          },
        ]
      : []),
    ...(car.accidentFree !== undefined && car.accidentFree !== null
      ? [{ label: 'Accident free', value: car.accidentFree ? 'Yes' : 'No' }]
      : []),
  ];

  if (!hasExtendedRcSection) {
    if (insurance) {
      listingItems.push({ label: 'Insurance valid till', value: insurance });
    }
    if (fitness) {
      listingItems.push({ label: 'Fitness valid till', value: fitness });
    }
  }

  sections.push({
    id: 'listing',
    title: 'Listing & ownership details',
    items: listingItems,
  });

  return {
    matched: Boolean(matchedModel),
    matchedModelLabel,
    matchedVariantUrl,
    referenceExShowroomPrice,
    attributionCredit: matchedModel
      ? index.catalogue.attribution.creditLine
      : null,
    attributionLink: matchedModel ? index.catalogue.attribution.link : null,
    sections,
  };
}
