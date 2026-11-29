<div align="center">

# Nearo

**Discover what's around you. Connect with the people and communities nearby.**

A map-first mobile platform for discovering people, exploring public networks, and connecting with permission.

[Get started](#get-started) ? [Explore the app](#explore-the-app) ? [Architecture](#architecture) ? [API](#api-reference) ? [Troubleshooting](#troubleshooting)

</div>

> **Project status:** Nearo is an evolving demo. Maps, public networks, messaging, and subscription flows have application code; AI discovery, radar alerts, and notifications include explicitly labeled local previews. Real payment and OAuth integration require your own credentials and end-to-end testing.

## Table of contents

- [What is Nearo?](#what-is-nearo)
- [Explore the app](#explore-the-app)
- [Privacy and location](#privacy-and-location)
- [Plans and payments](#plans-and-payments)
- [Architecture](#architecture)
- [Get started](#get-started)
- [Run a guided local demo](#run-a-guided-local-demo)
- [Run the full API stack with Docker](#run-the-full-api-stack-with-docker)
- [API reference](#api-reference)
- [Commands and verification](#commands-and-verification)
- [Troubleshooting](#troubleshooting)
- [Roadmap and documentation](#roadmap-and-documentation)

## What is Nearo?

Nearo helps people discover nearby people and public communities through a shared map. A user can opt into location sharing, view a network before joining, request membership, and contact other users only when their settings permit it. The experience is mobile-first: the Expo app contains the primary product UI; the Next.js web app is currently a minimal foundation.

| Experience             | What you can try                                                                      | Current boundary                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **Map and discovery**  | View nearby opted-in people and inspect their profile previews.                       | Foreground location and polling; no background tracking or WebSocket updates.                                   |
| **Public networks**    | Discover networks, view their maps, request to join, and manage requests as an admin. | Network locations require global and network sharing to be enabled.                                             |
| **Direct messaging**   | Start permitted one-to-one conversations and revisit them in the inbox.               | Foreground polling; no group chat, media attachments, or push delivery.                                         |
| **Plans and checkout** | View Free, Pro, and Plus; use a local payment simulation or configure Interswitch.    | A payment must be verified by the server. Live gateway onboarding and end-to-end verification remain necessary. |
| **AI and proximity**   | Explore local Smart Discovery and Proximity Radar previews on Pro/Plus.               | Simulated UI only: no LLM requests, geofencing, or real proximity alerts.                                       |
| **Notifications**      | Open the notification interface and interact with local demo items.                   | No notification backend or push delivery.                                                                       |

## Explore the app

```mermaid
flowchart LR
    A[Continue with email and password] --> B[Global map]
    B --> C[Person preview]
    C --> D[Message or call<br/>when permitted]
    B --> E[Discover public networks]
    E --> F[View network map]
    F --> G[Request to join]
    G --> H[Admin approves or rejects]
    H --> I[Approved member chooses<br/>network location sharing]
    B --> J[Profile and privacy]
    J --> K[Subscription and plans]
    B --> L[Inbox and notifications]
```

### Map and profile

The signed-in landing screen is the map. The floating controls lead to network discovery, profile settings, notifications, and the inbox. Tap a person marker to see their public details and any permitted contact actions. Location permission and sharing are separate: granting the device permission alone does not make a user visible.

In **Profile & Settings**, users can edit their name, bio, profession, interests, image, and communication preferences. Sign-out is available from the account experience. A user may see an upgrade prompt when opening a premium preview on the Free plan.

### Public networks

Anyone signed in can browse a public network and open its map before joining. Creating a network makes its creator an approved administrator. A visitor can request to join; an administrator can approve or reject the request. An approved member must explicitly enable location sharing in that network to appear on its map.

```mermaid
stateDiagram-v2
    [*] --> Visitor
    Visitor --> Pending: Request to join
    Pending --> Approved: Admin approves
    Pending --> Rejected: Admin rejects
    Rejected --> Pending: Request again
    Approved --> Visitor: Leave network
```

### Inbox, notifications, and previews

A **Message** action appears only where the target user allows direct messages. Conversations are one-to-one, and the inbox displays recent activity and unread counts. The chat and inbox use polling while open; they do not provide real-time socket connections.

The notification screen is a local demo. Smart Discovery uses curated local examples, and Proximity Radar rules and simulated alerts are local UI state. They do not monitor the device in the background or deliver real alerts.

## Privacy and location

New users receive restrictive defaults: global discoverability, global location sharing, direct messages, and calls are off. A phone number is exposed only when calls are enabled and the relevant API response permits it. A valid international-format number is required to enable calls.

```mermaid
flowchart TD
    A[Foreground location permission] --> B{Global sharing enabled?}
    B -- No --> C[Location is not accepted for sharing]
    B -- Yes --> D[Submit foreground location]
    D --> E{Global discoverability enabled<br/>and location fresh?}
    E -- Yes --> F[Eligible for global discovery]
    D --> G{Approved network member<br/>and network sharing enabled?}
    G -- Yes --> H[Eligible for that public network map]
```

A location is considered fresh for discovery for up to 60 minutes. Public network maps may be viewed by signed-in nonmembers, but only qualifying approved members are shown. Review the [technical PRD](docs/technical-prd.md) for further privacy and product context.

## Plans and payments

| Plan     |    Default price | Created public networks | AI / radar previews         | Plus subscriber badge |
| -------- | ---------------: | ----------------------: | --------------------------- | --------------------- |
| **Free** |             Free |                       1 | Locked / upgrade prompt     | No                    |
| **Pro**  | ?2,500 / 30 days |                       5 | Available as UI simulations | No                    |
| **Plus** | ?6,500 / 30 days |                      25 | Available as UI simulations | Yes                   |

Prices are configured on the API in kobo. The Plus badge indicates a subscription; **it does not verify identity, qualifications, or a business**. Limits beyond network creation are not currently enforced. Purchases are for 30 days; there is no automatic renewal.

```mermaid
sequenceDiagram
    actor User
    participant App as Expo app
    participant API as Nearo API
    participant IPG as Interswitch
    User->>App: Choose Pro or Plus
    App->>API: Create checkout
    API-->>App: Pending reference and checkout link
    App->>IPG: Open server-generated checkout form
    IPG-->>User: Return to app
    App->>API: Verify reference
    API->>IPG: Requery transaction status and amount
    IPG-->>API: Provider result
    API-->>App: Activate only after valid confirmation
```

In local mock mode, a confirmation simulates a payment without charging money. Production disallows mock payments and sandbox entitlements. Signed webhooks are checked and followed by a provider requery; neither a redirect nor an unsigned notification activates a subscription. Provider outages can leave a payment pending for later verification. A late Pro payment while Plus is active may need manual reconciliation.

For live deployment, configure the merchant, pay item, provider URLs, HTTPS return URL, and webhook secret. Confirm the gateway configuration and webhook behavior with Interswitch before accepting money. See [Interswitch Web Checkout](https://docs.interswitchgroup.com/v1.1/docs/web-checkout) and [webhooks](https://docs.interswitchgroup.com/docs/webhooks).

## Architecture

```mermaid
flowchart TB
    Phone[Expo mobile app<br/>React Native + Expo Router]
    Web[Next.js web app<br/>minimal foundation]
    API[NestJS REST API<br/>/api/v1]
    Auth[Better Auth<br/>email and password]
    DB[(PostgreSQL + PostGIS<br/>Prisma)]
    Redis[(Redis<br/>provisioned for future use)]
    IPG[Interswitch IPG]
    Tiles[Carto / OpenStreetMap tiles]
    Phone --> API
    Phone --> Tiles
    API --> Auth
    Auth --> DB
    API --> DB
    API --> IPG
    Web -. separate app .-> API
    Redis -. not integrated yet .-> API
```

| Layer    | Technology                                                        |
| -------- | ----------------------------------------------------------------- |
| Monorepo | pnpm workspaces, Turborepo, TypeScript                            |
| Mobile   | Expo, React Native, Expo Router, `react-native-maps`              |
| Web      | Next.js App Router, Tailwind CSS                                  |
| API      | NestJS, REST, Swagger, Better Auth                                |
| Data     | Prisma, PostgreSQL, PostGIS; Redis provisioned for future use     |
| Payments | Interswitch Web Checkout and server-side transaction verification |

<details>
<summary><strong>Repository layout</strong></summary>

```text
nearo/
??? apps/
?   ??? api/                 NestJS API, Prisma schema, migrations, tests
?   ??? mobile/              Expo app and mobile UI
?   ??? web/                 Next.js application
??? packages/                Reserved shared config, types, and utilities
??? docs/                    Product, technical, and infrastructure notes
??? compose.dev.yml          Local PostGIS and Redis
??? compose.yml              API + PostGIS + Redis
??? .env.example             Compose environment template
??? README.md
```

</details>

## Get started

### 1. Prerequisites

- Node.js **22.13 or newer** and pnpm **10.12.1**. With Corepack, enable pnpm using `corepack enable`.
- Docker Desktop with its engine running, or an existing PostgreSQL database with PostGIS available.
- An iPhone or Android phone with a compatible Expo Go, or an Android emulator. The iOS simulator and native iOS builds require macOS and Xcode.
- An API origin reachable from the phone for sign-in, protected actions, and payment verification.
- An Interswitch account only if you want to test the real gateway; the local mock needs no merchant credentials.

### 2. Install and create environment files

From the repository root, using PowerShell:

```powershell
pnpm install
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/mobile/.env.example apps/mobile/.env
```

The root `.env` configures Compose; `apps/api/.env` configures the API running on your computer; `apps/mobile/.env` configures the Expo app. They are separate files. Never commit credentials or put secrets in `EXPO_PUBLIC_` variables, which are embedded in the app.

### 3. Configure your environment

| File               | Values to set                                                                                                                                                         |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.env`             | Set `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` for Docker. Use a unique URL-safe password.                                                               |
| `apps/api/.env`    | Set `DATABASE_URL` with **localhost** and credentials matching the root `.env`, `BETTER_AUTH_SECRET` (at least 32 random characters), and `BETTER_AUTH_URL`.          |
| `apps/mobile/.env` | Set `EXPO_PUBLIC_API_URL` to an API origin reachable from your phone, for example `http://192.168.1.20:3001`. Replace the address with your computer's actual LAN IP. |

For a physical phone, `localhost` refers to the phone itself. The computer and phone must be able to reach one another, and the API port must be allowed through the firewall. Restart Expo after changing its environment variables.

Authentication uses Better Auth email and password. No Google OAuth client or callback is required. Set `TRUSTED_WEB_ORIGINS` to the exact browser origins you operate.

<details>
<summary><strong>Local payment simulation and configuration variables</strong></summary>

For a host-run demo, set these in `apps/api/.env`:

```dotenv
NODE_ENV=development
INTERSWITCH_SANDBOX_MOCK=true
INTERSWITCH_MERCHANT_CODE=""
INTERSWITCH_PAY_ITEM_ID=""
INTERSWITCH_CURRENCY_CODE=566
INTERSWITCH_PRO_AMOUNT_KOBO=250000
INTERSWITCH_PLUS_AMOUNT_KOBO=650000
```

Mock mode does not charge money. To use the Interswitch sandbox instead, set `INTERSWITCH_SANDBOX_MOCK=false` and the sandbox credentials supplied for your merchant (the demo values you provided were merchant `MX6072` and pay item `9405967`). Keep the sandbox checkout and verification URLs from the API example. Sandbox transactions remain test-only. The example files also include `INTERSWITCH_WEBHOOK_SECRET` and optional `INTERSWITCH_REDIRECT_URL`. For production, disable mock mode, use **live** Interswitch endpoints and credentials, set a public HTTPS `BETTER_AUTH_URL`, and configure a strong separate webhook secret. Register the return URL and the `/api/v1/billing/webhook` endpoint with the provider. A localhost HTTP origin is supported only for local development; a reachable HTTPS origin is needed for the real provider flow.

</details>

### 4. Start infrastructure and apply migrations

```powershell
docker compose -f compose.dev.yml up -d
pnpm --filter @nearo/api db:generate
pnpm --filter @nearo/api db:deploy
```

The development Compose file exposes PostgreSQL/PostGIS on `localhost:5432` and Redis on `localhost:6379` by default. Set `POSTGRES_PORT` or `REDIS_PORT` in the root `.env` to change the host ports and update the API URLs to match. The database role must be able to create the PostGIS extension. Redis is provisioned for future use; the API does not currently use it.

### 5. Start the applications

Run each command in a separate terminal from the repository root:

```powershell
pnpm dev:api
pnpm dev:web
pnpm dev:mobile
```

Alternatively, `pnpm dev` starts the workspace development tasks together. The API health endpoint is [localhost:3001/api/v1/health](http://localhost:3001/api/v1/health); Swagger is at [localhost:3001/api/docs](http://localhost:3001/api/docs) outside production; the web app is at [localhost:3000](http://localhost:3000). Scan the Expo QR code with the iPhone Camera or Android Expo Go. A compatible Expo Go version is required; native development builds may be needed for future native capabilities.

## Run a guided local demo

1. **Browse as guest:** The app opens directly to the map. Browse nearby public content without creating an account.
2. **Sign in when needed:** Choose the profile or a protected action, then create an account or sign in with email and password.
3. **Set privacy:** Turn on global discoverability and global location sharing only if you want to appear on the global map. Allow foreground location permission on the device. Enable calls or messages only if desired.
4. **Explore:** Open **Networks**, view a public network map, and create a network or submit a join request. Use a second signed-in account to exercise admin approval and member sharing.
5. **Connect:** Open an eligible person's marker, inspect their profile, and use Message or Call only when their settings expose the action. Reopen conversations from the inbox.
6. **Try a plan:** Open **Profile & Settings → Subscription & Plans**, choose Pro or Plus, and confirm the mock payment. Refresh the screen to see the updated plan. The simulation does not charge money.
7. **Show previews:** Open Smart Discovery or Proximity Radar on Pro/Plus. Their results and alerts are simulated; notification examples are local only.

<details>
<summary><strong>Optional: populate a demo-only database</strong></summary>

```powershell
pnpm --filter @nearo/api db:seed
```

The seed creates 24 Ogbomoso personas, fresh synthetic locations near LAUTECH and local neighborhoods, ten networks, pending join requests, and demo conversations. It also creates four ready-to-use login accounts:

| Persona                        | Login              | Password         |
| ------------------------------ | ------------------ | ---------------- |
| LAUTECH student · Free         | `free@nearo.demo`  | `NearoDemo2026!` |
| Solar engineer · Pro           | `pro@nearo.demo`   | `NearoDemo2026!` |
| Verified business owner · Plus | `plus@nearo.demo`  | `NearoDemo2026!` |
| Network admin · Pro            | `admin@nearo.demo` | `NearoDemo2026!` |

The sign-in page shows these quick demo accounts in development; tapping a card signs in immediately. Locations expire after 60 minutes, so rerun the seed to refresh them. Phone numbers are placeholders. Use a **demo-only** database; do not seed real user data.

</details>

## Run the full API stack with Docker

`compose.yml` runs the API, PostgreSQL/PostGIS, and Redis; web and mobile still run on the host. It uses a separate set of persistent volumes from `compose.dev.yml`. Before starting, configure the root `.env` with container service URLs (`postgres:5432` and `redis:6379`), a strong auth secret, and an appropriate API origin. Because this stack sets `NODE_ENV=production`, mock payments and sandbox provider URLs are not suitable for checkout; configure live payment settings before using it.

```powershell
docker compose up --build -d
docker compose logs -f api
```

The API waits for healthy backing services and runs `prisma migrate deploy` before starting. A migration failure prevents startup; inspect the API logs. `docker compose down` stops the stack while keeping named volumes. Database credentials already stored in an existing volume do not change just because `.env` changes. Back up data before any volume removal. The health endpoint checks the API process, not database or Redis connectivity.

## API reference

The REST prefix is `/api/v1`. Most application endpoints require a Better Auth session. The complete interactive documentation is available through Swagger when the API is running outside production.

<details>
<summary><strong>Routes by feature</strong></summary>

| Feature                | Routes                                                                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Health and auth        | `GET /health`; email and password auth under `/auth`                                                                                                                 |
| Profile                | `GET/PATCH /users/me`, `GET /users/:id`                                                                                                                              |
| Preferences            | `GET/PATCH /users/me/preferences`                                                                                                                                    |
| Location and discovery | `POST /locations`, `GET /discovery/nearby`, `GET /discovery/networks`                                                                                                |
| Networks               | `GET/POST /networks`, `GET /networks/:id`, `POST /networks/:id/join`, `POST /networks/:id/leave`, `GET /networks/:id/locations`                                      |
| Network administration | `GET /networks/:id/requests`, `POST /networks/:id/requests/:userId/approve`, `POST /networks/:id/requests/:userId/reject`, `PATCH /networks/:id/location-preference` |
| Messaging              | `GET/POST /conversations`, `GET/POST /conversations/:id/messages`                                                                                                    |
| Billing                | `GET /billing/plans`, `GET /billing/subscription`, `POST /billing/checkout`, `POST /billing/verify`, `GET /billing/verify/:reference`, `POST /billing/webhook`       |

Billing also provides a signed checkout page and a payment return page. The webhook is authenticated by signature rather than a user session, and server-side provider verification determines whether value is granted.

</details>

## Commands and verification

| Command                                                    | Purpose                                                    |
| ---------------------------------------------------------- | ---------------------------------------------------------- |
| `pnpm dev`                                                 | Start workspace development tasks.                         |
| `pnpm dev:api`, `pnpm dev:web`, `pnpm dev:mobile`          | Start one app.                                             |
| `pnpm build`                                               | Build API and web tasks; Expo native bundles are separate. |
| `pnpm lint` / `pnpm typecheck`                             | Lint and check TypeScript across the workspace.            |
| `pnpm format` / `pnpm format:check`                        | Format or check formatting.                                |
| `pnpm --filter @nearo/api test`                            | Run API unit tests using database doubles.                 |
| `pnpm --filter @nearo/api db:generate`                     | Generate Prisma Client.                                    |
| `pnpm --filter @nearo/api db:deploy`                       | Apply committed migrations.                                |
| `pnpm --filter @nearo/api db:seed`                         | Seed a demo-only database.                                 |
| `pnpm docker:dev:up` / `pnpm docker:dev:down`              | Start or stop development infrastructure.                  |
| `pnpm docker:up` / `pnpm docker:down` / `pnpm docker:logs` | Manage the full API stack.                                 |

Check mobile dependencies and compile native JavaScript bundles from `apps/mobile`:

```powershell
npx expo install --check
npx expo export --platform ios
npx expo export --platform android
```

Unit tests use in-memory database doubles; they do not replace a real PostgreSQL migration, email and password test, device test, or live Interswitch integration test. Maps require network access to their tile provider. Check current tile-provider terms, attribution, and native platform requirements before deployment.

## Troubleshooting

<details>
<summary><strong>My phone cannot reach the API</strong></summary>

Use the computer's LAN IP or a reachable HTTPS tunnel in `EXPO_PUBLIC_API_URL`, not `localhost`. Ensure the phone and computer can communicate, port 3001 is reachable, and restart Expo after changing the environment.

</details>

<details>
<summary><strong>Email and password sign-in fails</strong></summary>

Confirm the API is running, the mobile app points to a reachable API origin, and the account exists. Run `pnpm --filter @nearo/api db:seed` against your local demo database to create the quick-login accounts. For a physical phone, do not use `localhost` as the API hostname.

</details>

<details>
<summary><strong>Docker or Prisma cannot connect</strong></summary>

Start Docker Desktop, inspect `docker compose -f compose.dev.yml ps`, and verify matching database credentials and ports in the root and API environment files. For a host-run API use `localhost`; for the containerized API use `postgres`. Existing Docker volumes keep their original database credentials.

</details>

<details>
<summary><strong>A person does not appear on the map</strong></summary>

Check foreground location permission, global sharing, discoverability for the global map, and location freshness. For a network map, confirm the person is an approved member and has also enabled sharing for that network. Mock seed locations become stale after 60 minutes.

</details>

<details>
<summary><strong>Checkout is unavailable or stays pending</strong></summary>

For a local simulation, use `NODE_ENV=development` and `INTERSWITCH_SANDBOX_MOCK=true` in `apps/api/.env`. For real checkout, disable mock mode and check the merchant credentials, matching environment URLs, API origin, and provider reachability. Retry verification from Plans after payment; a return to the app alone does not activate a subscription.

</details>

<details>
<summary><strong>Expo Go reports an incompatible SDK</strong></summary>

Install an Expo Go version compatible with the project's Expo SDK, then restart the Expo server. On iOS, Expo Go availability is controlled by the App Store; a development build is another option when a compatible Go version is unavailable.

</details>

## Roadmap and documentation

The current AI and radar interfaces are previews. **Real-time map interpretation** and **live AI chat guiding users to a destination** are future, post-hackathon ideas and are not implemented. Background geofencing, real notifications, group chat, and automatic subscription renewal are also outside the current demo.

- [Product requirements](docs/prd.md)
- [Technical PRD](docs/technical-prd.md)
- [Infrastructure notes](docs/infrastructure.md)

<div align="center"><strong>Nearo ? discover what's around you.</strong></div>
