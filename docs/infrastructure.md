# Infrastructure

`compose.dev.yml` starts PostgreSQL 16 with PostGIS and Redis 7 for host development; its published ports bind to localhost. `compose.yml` builds the API and runs the same service images on a private Compose network, publishing only the API. Separate named volumes preserve full-stack and development data. Redis is provisioned for future work; the API does not yet use it.

Copy the root `.env.example` to `.env` for Compose, and configure `apps/api/.env` separately for host development. Set a strong database password, auth secret and Google OAuth credentials. The container `DATABASE_URL` uses `postgres:5432`; the host URL uses `localhost` and `POSTGRES_PORT`. See the [README](../README.md) for commands, URL encoding, OAuth, and operational details.

The API image contains the production dependency tree and Prisma CLI. On startup it runs `prisma migrate deploy` before starting Nest; the migration creates PostGIS if available. PostgreSQL must have the extension installed and the migration role must be allowed to create it. Prisma uses advisory locks; migration failures and lock timeouts stop startup. In production, prefer a controlled release migration before scaling API replicas. Healthchecks indicate PostgreSQL and Redis readiness and API process availability, not full application dependency health.
