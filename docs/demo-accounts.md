# Nearo Demo Accounts

These accounts are created by `pnpm --filter @nearo/api db:seed` in a local demo database. They use deterministic email addresses and the same demo password so you can try each subscription tier without registering manually.

| Persona | Email | Password | Plan |
| --- | --- | --- | --- |
| Free demo user | `free@nearo.demo` | `NearoDemo!2026` | Nearo Free |
| Pro demo user | `pro@nearo.demo` | `NearoDemo!2026` | Nearo Pro |
| Plus professional | `plus@nearo.demo` | `NearoDemo!2026` | Nearo Plus |

The seed also creates a fourth map persona, `guest@nearo.demo`, on the Free plan.

> These are public demo credentials, not secrets. Use them only with a disposable local demo database. Never use the shared demo password for a real account or production environment.
