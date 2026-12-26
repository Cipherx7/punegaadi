# Security fixes and local verification

The previously reported dependency findings, including both high-severity entries, are resolved in the npm lockfile. `npm audit` reports **0 vulnerabilities**.

## Clerk authentication

Dealer phone codes, dealer email links and buyer phone codes use Clerk. The existing forms call the Clerk SDK for sign-in and registration. Configure phone codes and email links as independent options in the selected development instance. Enable SMS delivery to India. Set `APP_URL` to the exact app origin and configure both Clerk keys from `.env.example` in the local environment. Keep the secret key server-side.

Clients that called the previous challenge endpoints must migrate. Send the Clerk session JWT as a bearer token to `POST /api/auth/verify` with `role`, `channel`, `identifier` and optionally `name`. The website uses `portal: true` to keep each portal separate. The server checks the token, origin, active Clerk session and verified primary identifier before issuing the existing role-specific PuneGaadi session. The website then closes the temporary Clerk session. Revoking a Clerk session does not revoke an already issued PuneGaadi session. Admin login is unchanged.

Local integration tests use role-specific test sessions for downstream flows. They check rejection of missing Clerk credentials. Live SMS and email sign-in need separate testing with the linked Clerk instance.

## Earlier security review

- Pinned all PostCSS resolutions to the patched 8.5.35 series, including Next.js's nested copy. Updated Tailwind tooling to 4.3.5 to remove its vulnerable `tar` dependency. Removed unused Firebase CLI and typography packages, moved Drizzle's CLI to development dependencies, and patched the legacy loader's esbuild resolution. Schema application and the production build verify these overrides work here.
- Standardized on npm with `package-lock.json`; removed the stale Bun lockfile. Declared Node >=24.12.0 and made the existing `tsx` test runner explicit.
- Disabled test OTPs/previews in production and required a configured production session secret.
- Replaced application rate-limit maps with atomic PostgreSQL counters shared across workers. Expired rows are pruned; failure of the store fails requests closed. IP headers are ignored unless an administrator explicitly configures a trusted, ingress-overwritten single-IP header. Without one, callers share a conservative network bucket. The fixed-window burst ceiling is documented in the code.
- Implemented dealer email-link delivery and corrected admin email delivery to check HTTP failure. Both use the canonical `APP_URL`, a six-second timeout, optional webhook authorization, and reject redirects. SMS delivery also rejects redirects.
- Restricted draft/unattached photos to their owning dealer. Active-listing photos and explicitly selected public dealership images remain public. Responses use `private, no-store`; image cache minimum TTL is zero. Listings, profile covers and verification documents reject references owned by another dealer.
- Listing/photo writes are transactional. Quick publication runs the same completeness validation as full edits. Year limits, malformed listing payloads and browse-price URL preservation are covered by regression tests.
- Database query failures propagate to a buyer retry screen; the inventory API returns 503 instead of an empty successful result.

Upstream references: [PostCSS advisory](https://github.com/advisories/GHSA-qx2v-qp2m-jg93), [node-tar advisory](https://github.com/advisories/GHSA-25mm-r35j-6hgm). The clean npm audit also covers the other advisories discovered in those dependency chains.

## Local environment

- App: http://127.0.0.1:3000
- PostgreSQL 18.7: `127.0.0.1:55432`, database `punegaadi_local`.
- PostgreSQL was built from [official source](https://www.postgresql.org/ftp/source/v18.7/) into `.local/postgres`; no system package or Docker access was needed.
- Node 24.24.0 is installed in `.local/node`, with the official binary checksum checked.
- `.env.local` contains generated local credentials and the development-only OTP flag. It and `.local/` are ignored by Git. The app uses a separate database role; schema administration uses the local cluster owner.
- TCP authentication uses SCRAM; the database listens only on loopback. Unix-socket authentication uses peer identity.

From this repository directory:

```sh
export PATH="$PWD/.local/node/bin:$PATH"
# PostgreSQL is already running; use this after stopping it or restarting the environment:
npm run db:start
npm run dev -- --hostname 127.0.0.1
```

Stop the database with `npm run db:stop`. The workspace-local binaries/data persist, but processes may stop when the execution environment resets.

For an existing deployment, apply `supabase/legacy/0003_rate_limits.sql` and `supabase/legacy/0004_onboarding_drafts.sql` before deploying this code. Use a server-only database role with access to both RLS-protected tables. Keep browser roles restricted. Set `APP_URL`, live delivery webhooks and `SESSION_SECRET`. Set `TRUSTED_CLIENT_IP_HEADER` only behind an ingress that overwrites the header and blocks direct app access. Existing long-lived photo caches from the old version need purging at the CDN/image cache on deployment; already downloaded copies cannot be recalled.

For a fresh local schema, `npm run db:push` reads `.env.local`. The current local schema and both migrations are already applied. Do not overwrite the existing `.env.local` with the example.

## Verification

```sh
npm test
npm run test:integration
npm run lint
npm run build
npm audit
```

- All **15 unit-test files** pass.
- The production build, including TypeScript validation, passes with the real local database.
- Lint passes with **0 errors and 17 pre-existing warnings**.
- `git diff --check` passes.
- Before the Clerk migration, browser OTP login reached authenticated onboarding and logout returned to login.
- The pre-Clerk integration suite passed the following checks. independent concurrent rate-limit callers; buyer/dealer OTP and replay prevention; role and dealer ownership isolation; onboarding; private uploads/documents; verification submission and admin approval; draft validation; publication; hidden-plate inventory/detail pages; public photo access; rollback after deliberately failed photo inserts on both create and edit; sold-photo withdrawal; deletion; and local email magic-link login.
- Controlled table-access failure returns inventory 503 and blocks login when the rate-limit store is unavailable; restoring permissions recovers inventory successfully.
- Integration fixtures are explicitly local and cleaned up. The suite refuses other database names/origins and resets local rate-limit state, so run it only in this development database.
- Logs are retained under `.local/`: `audit.json`, `tests.log`, `integration.log`, `lint.log`, `build.log`, `dev.log`, and `postgres.log`.

## Scope still requiring real service configuration

Live SMS/email delivery, Google Maps, Firebase sign-in, Gemini plate scanning and the vehicle-data provider cannot be end-to-end verified without their service credentials. Local OTP/magic-link previews and mocked email-delivery success/failure checks were used; no real messages were sent. This verification covers the main local app flows and the identified security findings, not every possible application vulnerability.

## Supabase deployment

For a fresh project use the current baseline under `supabase/migrations`. The archived partial schemas under `supabase/legacy` are for historical reference only. For an existing current Drizzle database, allow remote objects with `ALTER TABLE photo_blobs ALTER COLUMN data_base64 DROP NOT NULL` instead of recreating the schema.

Set a unique login password for the dedicated `punegaadi_app` role through a secure administrative connection. Use its pooled PostgreSQL URL as `DATABASE_URL` with `?sslmode=verify-full&sslrootcert=src/db/supabase-ca.crt`. The [Supabase root certificate](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) expires in April 2031. Keep server credentials out of client variables. Create the private `punegaadi-photos` Storage bucket for JPEG and WebP files up to 1,500,000 bytes. Set `SUPABASE_URL` and `PHOTO_STORAGE_TOKEN` on the server. An existing photo with inline data remains readable. New Storage objects use the photo UUID as their key.

The Supabase Edge Function `dealer-photos` checks a dedicated random token before reading, uploading, or deleting objects in this bucket. Only the SHA-256 digest of the 64-character lowercase hex token is in the function source. For a new deployment or rotation, generate 32 random bytes, encode them as hex, set the digest of the hex text in the function, deploy it with its own token authentication, and set the matching secret as `PHOTO_STORAGE_TOKEN` on Vercel. A mismatch blocks all photo access. Never put the token or a Supabase admin key in client code.
