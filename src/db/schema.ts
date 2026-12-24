import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  DealerNotificationPrefs,
  DealerSpecialities,
  DealerViewingSlot,
  DealerWeeklyHours,
} from '../../lib/dealer-profile';

export const sellerTypeEnum = pgEnum('seller_type', ['dealer', 'individual']);

export const accountRoleEnum = pgEnum('account_role', ['buyer', 'dealer']);

export const carBodyTypeEnum = pgEnum('car_body_type', [
  'hatchback',
  'sedan',
  'suv',
  'muv',
  'coupe',
  'pickup',
  'other',
]);

export const serviceHistoryEnum = pgEnum('service_history', [
  'full',
  'partial',
  'none',
]);

export const carStatusEnum = pgEnum('car_status', ['draft', 'active', 'sold']);

export const carVisibilityEnum = pgEnum('car_visibility', [
  'public',
  'link_only',
]);

export const plateVisibilityEnum = pgEnum('plate_visibility', [
  'shown',
  'hidden',
]);

export const carPhotoKindEnum = pgEnum('car_photo_kind', [
  'front',
  'rear',
  'left',
  'right',
  'interior',
  'dashboard',
  'odometer',
  'engine',
  'extra',
]);

export const analyticsEventTypeEnum = pgEnum('analytics_event_type', [
  'view',
  'wa_tap',
  'call_tap',
  'share',
]);

export const analyticsEventSourceEnum = pgEnum('analytics_event_source', [
  'wa',
  'site',
  'direct',
]);

export const priceBandEnum = pgEnum('price_band', [
  'under-3',
  '3-6',
  '6-10',
  '10-20',
  '20-plus',
]);

export const legalRegTypeEnum = pgEnum('legal_reg_type', [
  'gstin',
  'cin',
  'shop_act',
  'udyam',
  'llpin',
  'pan',
  'other',
]);

export const dealers = pgTable('dealers', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().unique(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  contactName: text('contact_name').notNull().default(''),
  phone: text('phone').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  email: text('email'),
  showPhonePublicly: boolean('show_phone_publicly').notNull().default(true),
  address: text('address').notNull().default(''),
  pincode: text('pincode'),
  landmark: text('landmark'),
  mapUrl: text('map_url'),
  mapsUrl: text('maps_url'),
  area: text('area').notNull(),
  about: text('about').notNull().default(''),
  sellerType: sellerTypeEnum('seller_type').notNull().default('dealer'),
  logoUrl: text('logo_url'),
  coverUrl: text('cover_url'),
  establishedYear: integer('established_year'),
  hours: jsonb('hours').$type<DealerWeeklyHours | null>(),
  viewingSlot: jsonb('viewing_slot').$type<DealerViewingSlot | null>(),
  appointmentOnly: boolean('appointment_only').notNull().default(false),
  specialities: jsonb('specialities').$type<DealerSpecialities | null>(),
  services: jsonb('services').$type<string[] | null>(),
  languages: jsonb('languages').$type<string[] | null>(),
  shareLanguage: text('share_language').notNull().default('en'),
  notificationPrefs: jsonb('notification_prefs').$type<DealerNotificationPrefs | null>(),
  gstin: text('gstin'),
  tradeCertNo: text('trade_cert_no'),
  verificationDocUrl: text('verification_doc_url'),
  verificationStatus: text('verification_status').notNull().default('not_submitted'),
  verificationNote: text('verification_note'),
  legalRegType: legalRegTypeEnum('legal_reg_type'),
  legalRegNumber: text('legal_reg_number'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const dealerSlugRedirects = pgTable(
  'dealer_slug_redirects',
  {
    oldSlug: text('old_slug').primaryKey(),
    dealerId: uuid('dealer_id')
      .notNull()
      .references(() => dealers.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('dealer_slug_redirects_dealer_idx').on(table.dealerId)]
);

export const dealerVerificationDocs = pgTable(
  'dealer_verification_docs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dealerId: uuid('dealer_id')
      .notNull()
      .references(() => dealers.id, { onDelete: 'cascade' }),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    dataBase64: text('data_base64').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('dealer_verification_docs_dealer_idx').on(table.dealerId)]
);

export const dealerVerificationLogs = pgTable(
  'dealer_verification_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dealerId: uuid('dealer_id')
      .notNull()
      .references(() => dealers.id, { onDelete: 'cascade' }),
    action: text('action').notNull(),
    fromStatus: text('from_status').notNull(),
    toStatus: text('to_status').notNull(),
    note: text('note'),
    actorIdentifier: text('actor_identifier').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('dealer_verification_logs_dealer_created_idx').on(
      table.dealerId,
      table.createdAt
    ),
  ]
);

export const phoneAccounts = pgTable(
  'phone_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    phone: text('phone').notNull().unique(),
    role: accountRoleEnum('role').notNull().default('buyer'),
    name: text('name').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('phone_accounts_role_idx').on(table.role)]
);

export const authChallenges = pgTable(
  'auth_challenges',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    channel: text('channel').notNull(),
    identifier: text('identifier').notNull(),
    codeHash: text('code_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('auth_challenges_identifier_idx').on(table.channel, table.identifier),
  ]
);

export const cars = pgTable(
  'cars',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dealerId: uuid('dealer_id')
      .notNull()
      .references(() => dealers.id, { onDelete: 'cascade' }),
    regNumber: text('reg_number').notNull(),
    showRegNumber: boolean('show_reg_number').notNull().default(true),
    plateVisibility: plateVisibilityEnum('plate_visibility')
      .notNull()
      .default('shown'),
    publicId: text('public_id'),
    publicSlug: text('public_slug'),
    make: text('make').notNull(),
    model: text('model').notNull(),
    variant: text('variant'),
    bodyType: carBodyTypeEnum('body_type').notNull().default('other'),
    year: integer('year').notNull(),
    fuel: text('fuel').notNull(),
    transmission: text('transmission').notNull(),
    kmDriven: integer('km_driven').notNull(),
    ownerCount: integer('owner_count').notNull().default(1),
    priceInr: integer('price_inr').notNull(),
    insuranceValidTill: date('insurance_valid_till'),
    fitnessValidTill: date('fitness_valid_till'),
    pucValidTill: date('puc_valid_till'),
    taxValidTill: date('tax_valid_till'),
    insuranceCompany: text('insurance_company'),
    registeredAt: date('registered_at'),
    registeredPlace: text('registered_place'),
    rtoCode: text('rto_code'),
    manufacturingMonthYr: text('manufacturing_month_yr'),
    rcStatus: text('rc_status'),
    rcNorms: text('rc_norms'),
    vehicleClassDesc: text('vehicle_class_desc'),
    seatCapacity: integer('seat_capacity'),
    hypothecation: boolean('hypothecation'),
    financier: text('financier'),
    rtoNocIssued: boolean('rto_noc_issued'),
    ownerName: text('owner_name'),
    ownerNameMasked: text('owner_name_masked'),
    color: text('color'),
    keysCount: integer('keys_count'),
    serviceHistory: serviceHistoryEnum('service_history')
      .notNull()
      .default('none'),
    accidentFree: boolean('accident_free'),
    pendingWork: text('pending_work'),
    pendingWorkIncludedInPrice: boolean('pending_work_included_in_price'),
    reasonForSelling: text('reason_for_selling'),
    locationSameAsDealer: boolean('location_same_as_dealer')
      .notNull()
      .default(true),
    locationArea: text('location_area'),
    locationAddress: text('location_address'),
    locationMapUrl: text('location_map_url'),
    status: carStatusEnum('status').notNull().default('draft'),
    visibility: carVisibilityEnum('visibility').notNull().default('public'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('cars_active_reg_number_uniq')
      .on(table.regNumber)
      .where(sql`${table.status} = 'active'`),
    uniqueIndex('cars_active_public_slug_uniq')
      .on(table.publicSlug)
      .where(sql`${table.status} = 'active'`),
    index('cars_public_slug_idx').on(table.publicSlug),
    uniqueIndex('cars_public_id_uniq')
      .on(table.publicId)
      .where(sql`${table.publicId} IS NOT NULL`),
    index('cars_public_browse_idx').on(
      table.status,
      table.visibility,
      table.createdAt
    ),
    index('cars_dealer_id_idx').on(table.dealerId),
    check(
      'cars_reg_number_format_chk',
      sql`${table.regNumber} ~ '^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$'`
    ),
    check('cars_price_non_negative_chk', sql`${table.priceInr} >= 0`),
    check('cars_km_non_negative_chk', sql`${table.kmDriven} >= 0`),
    check('cars_owner_count_positive_chk', sql`${table.ownerCount} >= 1`),
  ]
);

export const carPhotos = pgTable(
  'car_photos',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    carId: uuid('car_id')
      .notNull()
      .references(() => cars.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    position: integer('position').notNull().default(0),
    kind: carPhotoKindEnum('kind').notNull().default('extra'),
  },
  (table) => [index('car_photos_car_position_idx').on(table.carId, table.position)]
);

export const photoBlobs = pgTable(
  'photo_blobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dealerId: uuid('dealer_id')
      .notNull()
      .references(() => dealers.id, { onDelete: 'cascade' }),
    mimeType: text('mime_type').notNull(),
    dataBase64: text('data_base64').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('photo_blobs_dealer_id_idx').on(table.dealerId)]
);

export const events = pgTable(
  'events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    dealerId: uuid('dealer_id')
      .notNull()
      .references(() => dealers.id, { onDelete: 'cascade' }),
    carId: uuid('car_id')
      .notNull()
      .references(() => cars.id, { onDelete: 'cascade' }),
    type: analyticsEventTypeEnum('type').notNull(),
    source: analyticsEventSourceEnum('source').notNull().default('direct'),
    visitorId: text('visitor_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    bodyType: carBodyTypeEnum('body_type').notNull().default('other'),
    make: text('make').notNull(),
    model: text('model').notNull(),
    priceBand: priceBandEnum('price_band').notNull(),
    priceInr: integer('price_inr').notNull(),
  },
  (table) => [
    index('events_dealer_created_idx').on(table.dealerId, table.createdAt),
    index('events_view_dedup_idx').on(
      table.carId,
      table.visitorId,
      table.type,
      table.createdAt
    ),
    index('events_created_at_idx').on(table.createdAt),
  ]
);

export const searchEvents = pgTable(
  'search_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    visitorId: text('visitor_id').notNull(),
    bodyType: text('body_type'),
    make: text('make'),
    model: text('model'),
    budgetBand: text('budget_band'),
    resultCount: integer('result_count').notNull().default(0),
  },
  (table) => [index('search_events_created_at_idx').on(table.createdAt)]
);

export const dailyCarStats = pgTable(
  'daily_car_stats',
  {
    day: date('day').notNull(),
    dealerId: uuid('dealer_id')
      .notNull()
      .references(() => dealers.id, { onDelete: 'cascade' }),
    carId: uuid('car_id')
      .notNull()
      .references(() => cars.id, { onDelete: 'cascade' }),
    source: analyticsEventSourceEnum('source').notNull(),
    views: integer('views').notNull().default(0),
    uniqueVisitors: integer('unique_visitors').notNull().default(0),
    waTaps: integer('wa_taps').notNull().default(0),
    callTaps: integer('call_taps').notNull().default(0),
    shares: integer('shares').notNull().default(0),
  },
  (table) => [
    primaryKey({
      name: 'daily_car_stats_pk',
      columns: [table.day, table.dealerId, table.carId, table.source],
    }),
    index('daily_car_stats_dealer_day_idx').on(table.dealerId, table.day),
    index('daily_car_stats_car_day_idx').on(table.carId, table.day),
  ]
);

export const dealersRelations = relations(dealers, ({ many }) => ({
  cars: many(cars),
}));

export const carsRelations = relations(cars, ({ one, many }) => ({
  dealer: one(dealers, {
    fields: [cars.dealerId],
    references: [dealers.id],
  }),
  photos: many(carPhotos),
}));

export const carPhotosRelations = relations(carPhotos, ({ one }) => ({
  car: one(cars, {
    fields: [carPhotos.carId],
    references: [cars.id],
  }),
}));

export type Dealer = typeof dealers.$inferSelect;
export type NewDealer = typeof dealers.$inferInsert;
export type DealerVerificationLog = typeof dealerVerificationLogs.$inferSelect;
export type NewDealerVerificationLog = typeof dealerVerificationLogs.$inferInsert;
export type PhoneAccount = typeof phoneAccounts.$inferSelect;
export type NewPhoneAccount = typeof phoneAccounts.$inferInsert;
export type Car = typeof cars.$inferSelect;
export type NewCar = typeof cars.$inferInsert;
export type CarPhoto = typeof carPhotos.$inferSelect;
export type NewCarPhoto = typeof carPhotos.$inferInsert;
export type AnalyticsEvent = typeof events.$inferSelect;
export type SearchEvent = typeof searchEvents.$inferSelect;
export type DailyCarStat = typeof dailyCarStats.$inferSelect;

export const dealerOnboardingDrafts = pgTable('dealer_onboarding_drafts', {
  userId: text('user_id').primaryKey(),
  draft: jsonb('draft').notNull(),
}).enableRLS();

export const rateLimitBuckets = pgTable('rate_limit_buckets', {
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
}, (table) => [index('rate_limit_buckets_expiry_idx').on(table.expiresAt)]).enableRLS();
