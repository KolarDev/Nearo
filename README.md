# Nearo

A foundation for the mobile-first Nearo platform. See [the PRD](docs/prd.md) for the product vision and [infrastructure notes](docs/infrastructure.md) for planned services.

## Prerequisites

- Node.js 22.13 or later (Node 22 recommended) and Corepack.
- pnpm 10.12.1 (`corepack enable`).
- For mobile: Expo Go on a physical device, Android Studio and an Android emulator, or Xcode and an iOS simulator (macOS only). A development build can be created later for native capabilities.

## Setup

```sh
pnpm install
```

Copy `apps/api/.env.example` to `apps/api/.env` and configure PostgreSQL with PostGIS, a random Better Auth secret of at least 32 characters, and Google OAuth credentials. Set `BETTER_AUTH_URL` to the API origin reachable by Google and the mobile device. Register `<BETTER_AUTH_URL>/api/v1/auth/callback/google` as an authorized redirect URI in a Google Cloud OAuth web client. Use HTTPS for a publicly accessible production endpoint and a stable HTTPS development tunnel if Google cannot reach your local API. Set `TRUSTED_WEB_ORIGINS` to the exact web origins you operate. Existing process environment variables take precedence. Never commit secrets.

Copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL` to the API origin reachable from the phone (not `localhost` on a physical device). Expo public variables are embedded in the app: never put secrets there. Restart Expo after changing them.

Install the PostGIS extension package on the database server and ensure the database role can run `CREATE EXTENSION`. Then run:

```sh
pnpm --filter @nearo/api db:generate
pnpm --filter @nearo/api db:deploy
```

The migration creates the Better Auth and preference tables and enables PostGIS. `db:migrate` is available for subsequent development migrations. No Redis service is required for this phase.

## Docker infrastructure and API

Install and start Docker Desktop or a compatible Docker Engine. Copy the root `.env.example` to `.env`. Set a unique `POSTGRES_PASSWORD`, and keep `DATABASE_URL` consistent with the PostgreSQL user, password, and database. Use a URL-safe password or percent-encode reserved characters in `DATABASE_URL`. The root `.env` is read by Compose; it is separate from `apps/api/.env`.

For **host development**, start only PostgreSQL/PostGIS and Redis:

```sh
docker compose -f compose.dev.yml up -d
# Configure apps/api/.env with localhost, matching credentials and POSTGRES_PORT.
pnpm --filter @nearo/api db:generate
pnpm --filter @nearo/api db:deploy
pnpm dev:api
```

The host URL in `apps/api/.env` must use `localhost` and the configured `POSTGRES_PORT`; its `REDIS_URL` uses `localhost` and `REDIS_PORT`. Those ports bind to loopback. Redis is provisioned for future use but the API does not yet connect to it. The API, web, and mobile apps remain host processes. Use `pnpm docker:dev:up` and `pnpm docker:dev:down` as shortcuts.

For the **full API stack**, set the root `.env` `DATABASE_URL` to use host `postgres` and port `5432`, and `REDIS_URL` to `redis://redis:6379`. Set a strong `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and the Google OAuth credentials; configure trusted web origins and the Google redirect URI as described above. Then run:

```sh
docker compose up --build -d
docker compose logs -f api
curl http://localhost:3001/api/v1/health
```

Use the configured `API_PORT` if different. Shortcuts are `pnpm docker:up`, `pnpm docker:logs`, and `pnpm docker:down`. The API waits for healthy PostgreSQL and Redis, runs `prisma migrate deploy`, and starts only after migration succeeds. Prisma uses a database advisory lock for concurrent migration attempts; a lock timeout or migration failure prevents that container from starting, and its logs should be checked before retrying. The database role must be allowed to create the PostGIS extension. For larger production deployments, run migrations as a controlled release step before starting API replicas.

The full stack publishes only the API port; its database and Redis communicate on the Compose network. The named full-stack and development volumes are separate. `down` preserves data; changing PostgreSQL credentials in `.env` does not change credentials in an existing database volume. Back up data and plan upgrades before removing volumes or changing database versions. Redis has no authentication and should stay on the private Compose network. The API health endpoint checks process availability, not database or Redis connectivity. The API needs outbound network access for Google OAuth; use TLS and appropriate ingress controls when deploying publicly.

## Development

From the repository root:

```sh
pnpm dev             # all three applications
pnpm dev:api         # API: http://localhost:3001/api/v1/health
pnpm dev:web         # web: http://localhost:3000
pnpm dev:mobile      # Expo development server
```

The API exposes Swagger UI at http://localhost:3001/api/docs outside production. In the Expo terminal, press `a` for Android or `i` for iOS, or scan the QR code with Expo Go on a device on the same network. Google sign-in requires a Google OAuth client and an accessible callback URL; future native capabilities may require an Expo development build and a new native build. Native iOS builds require macOS and Xcode. For a physical device, ensure the development machine and device can reach each other; Expo's tunnel option is available when LAN discovery fails.

## Scripts

- `pnpm build`: build the API and web applications. Mobile is served by Expo during development; native builds require the platform toolchains or EAS.
- `pnpm lint`: lint application source.
- `pnpm typecheck`: check TypeScript across applications.
- `pnpm format` / `pnpm format:check`: format / check formatting.
- `pnpm --filter @nearo/api start` and `pnpm --filter @nearo/web start`: run built applications.

The API uses `PORT` (default 3001) and validates its range at startup. Swagger is disabled when `NODE_ENV=production`.

## Authentication and privacy

Better Auth exposes Google sign-in under `/api/v1/auth`; email/password is disabled. Profile and preference endpoints require a valid Better Auth session. New preferences default to disabled. Public profiles require global discoverability, never reveal email, and reveal a phone number only when calls are enabled. A valid international number (for example, +2348012345678) is required to enable calls. Setting location preferences does not start location collection or sharing.

Run the API unit tests with `pnpm --filter @nearo/api test`. They use in-memory database doubles; a PostgreSQL-backed and Google OAuth end-to-end check still requires configured services.

## Map and demo networks

After applying the migrations, run `pnpm --filter @nearo/api db:seed` against a **demo-only** database to create four fictional users and two public networks. `SEED_BASE_LAT` and `SEED_BASE_LNG` can override the Yaba coordinates; rerun the seed to refresh demo locations, which expire from maps after 60 minutes. The demo profiles have no Google credentials and cannot sign in. Their phone numbers are placeholders and must not be called. Do not use the seed to create or overwrite real user data.

The mobile app requests foreground location permission. Global location sharing must be enabled in settings before the API accepts updates. The public network map can be viewed without joining; only approved members who opt in to that network and enable global sharing appear on it. The Carto/OpenStreetMap tile layer requires visible attribution. CARTO's current terms may require an API key and keyless tiles may be watermarked; standalone Android native maps may require provider configuration. Check provider terms and platform requirements before deployment.

## Demo inbox

The demo seed also adds a conversation between fictional demo users. To populate the inbox of a real signed-in test account in a **demo-only** database, set `SEED_INBOX_USER_ID` to that existing user's ID before running `pnpm --filter @nearo/api db:seed`. The seeded sender is fictional and cannot reply. The notification sheet contains local samples only and does not deliver notifications.


### Subscriptions and Interswitch setup

Apply the Prisma migrations before starting the API. Configure the Interswitch variables shown in the root and API `.env.example`: merchant code, pay item ID, checkout and verification URLs, NGN currency 566, plan amounts in kobo, and a separate webhook secret. For local simulation, set `NODE_ENV=development` and `INTERSWITCH_SANDBOX_MOCK=true`; a simulated transaction never charges money. Test/sandbox purchases are excluded from production entitlements. Production requires `INTERSWITCH_SANDBOX_MOCK=false`, live Interswitch URLs and credentials, a public HTTPS `BETTER_AUTH_URL`, and a strong `INTERSWITCH_WEBHOOK_SECRET`. The Compose production stack also requires those settings; its sandbox example URLs are not suitable for production.

Register the public checkout return URL (`INTERSWITCH_REDIRECT_URL`, or `/api/v1/billing/return` on `BETTER_AUTH_URL`) with Interswitch, and configure its webhook to POST to `/api/v1/billing/webhook` using the matching HMAC-SHA512 secret. Confirm gateway onboarding, response format and webhook configuration with Interswitch before accepting live payments. An authenticated user can retry a pending verification in Plans; provider callbacks alone never activate a subscription. Purchases cover 30 days, with no automatic renewal. A Plus badge identifies a subscriber and does not attest identity or professional credentials. Pro/Plus AI and radar are local simulations, not operational AI or alerts.
