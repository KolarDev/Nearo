# Nearo

A foundation for the mobile-first Nearo platform. See [the PRD](prd.md) for the product vision and [infrastructure notes](docs/infrastructure.md) for planned services.

## Prerequisites

- Node.js 20.19.4 or later (Node 22 recommended) and Corepack.
- pnpm 10.12.1 (`corepack enable`).
- For mobile: Expo Go on a physical device, Android Studio and an Android emulator, or Xcode and an iOS simulator (macOS only). A development build can be created later for native capabilities.

## Setup

```sh
pnpm install
```

Copy `apps/api/.env.example` to `apps/api/.env` if changing the default API port. The API reads this file when started via its workspace scripts. Existing process environment variables take precedence. The root `.env.example` documents future infrastructure only; no database or Redis is required. Web and mobile currently require no environment variables. Never commit secrets.

## Development

From the repository root:

```sh
pnpm dev             # all three applications
pnpm dev:api         # API: http://localhost:3001/api/v1/health
pnpm dev:web         # web: http://localhost:3000
pnpm dev:mobile      # Expo development server
```

The API exposes Swagger UI at http://localhost:3001/api/docs outside production. In the Expo terminal, press `a` for Android or `i` for iOS, or scan the QR code with Expo Go on a device on the same network. Expo Go supports this initial screen; future native capabilities may require an Expo development build and a new native build. Native iOS builds require macOS and Xcode. For a physical device, ensure the development machine and device can reach each other; Expo's tunnel option is available when LAN discovery fails.

## Scripts

- `pnpm build`: build the API and web applications. Mobile is served by Expo during development; native builds require the platform toolchains or EAS.
- `pnpm lint`: lint application source.
- `pnpm typecheck`: check TypeScript across applications.
- `pnpm format` / `pnpm format:check`: format / check formatting.
- `pnpm --filter @nearo/api start` and `pnpm --filter @nearo/web start`: run built applications.

The API uses `PORT` (default 3001) and validates its range at startup. Swagger is disabled when `NODE_ENV=production`.
