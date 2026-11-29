# Nearo Demo Accounts

These accounts are created by `pnpm --filter @nearo/api db:seed` in a local demo database. They use deterministic email addresses and the same demo password so you can try each subscription tier without registering manually.

| Persona                  | Email              | Password         | Plan       |
| ------------------------ | ------------------ | ---------------- | ---------- |
| LAUTECH student          | `free@nearo.demo`  | `NearoDemo2026!` | Nearo Free |
| Solar engineer           | `pro@nearo.demo`   | `NearoDemo2026!` | Nearo Pro  |
| Verified business owner  | `plus@nearo.demo`  | `NearoDemo2026!` | Nearo Plus |
| Network admin and driver | `admin@nearo.demo` | `NearoDemo2026!` | Nearo Pro  |

The seed also creates 20 additional Ogbomoso community personas, ten networks around LAUTECH and Ogbomoso neighborhoods, fresh synthetic PostGIS locations, join requests, and one-to-one demo conversations. All four quick-login accounts appear on the development sign-in screen. Their shared password is `NearoDemo2026!`.

> These are public demo credentials, not secrets. Use them only with a disposable local demo database. Never use the shared demo password for a real account or production environment.
