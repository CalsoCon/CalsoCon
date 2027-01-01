# CalsoCon
An extensible, multi-convention registration and management platform for attendee identity, event operations, access control, badges, vendors, transactions, and integrations

## Current stack
- Next.js, React, TypeScript, and Tailwind CSS for the web app
- Astro and Houdini CSS for the marketing site
- Vue and Vite for the admin app
- Node.js and Fastify for the API
- PostgreSQL for transactional data
- MySQL for reporting events
- Redis and BullMQ for background jobs
- Go for the check-in engine
- Rust and WebAssembly for badge layout validation
- Docker Compose for local infrastructure

## Modules
- User registration, login, logout, and session authentication
- Conventions and attendee registrations
- Vendors and volunteers
- Badge designs and check-ins
- Orders and mock payment processing
- Audit logs and MySQL reporting summary
- Registration background jobs
- Reference research in `docs/reference/registration-systems.md`

## Project structure
- `apps/api`: Fastify API, PostgreSQL schema, MySQL reporting, and queues
- `apps/web`: Next.js registration and operations interface
- `apps/worker`: BullMQ registration worker
- `apps/marketing`: Astro marketing site
- `apps/vue-admin`: Vue admin app
- `engines/checkin`: Go check-in service
- `engines/badge`: Rust and WebAssembly badge layout engine
- `infra`: local Docker Compose services
- `docs/reference`: registration system research
- `.github/workflows`: CI checks

## Getting started
Set `POSTGRES_PASSWORD` and `MYSQL_ROOT_PASSWORD`, then start the local databases and Redis:

```bash
docker compose -f infra/docker-compose.yml up -d
```

Set `DATABASE_URL`, `MYSQL_URL`, `REDIS_URL`, `NEXT_PUBLIC_API_URL`, and `VITE_API_URL` to your local service connection strings and origins, then install and verify:

```bash
npm ci
npm run typecheck
npm test
npm run build
```

CI also runs the full registration flow against PostgreSQL, MySQL, and Redis service containers.

Run the API, worker, and web apps separately:

```bash
npm run dev --workspace @calso-con/api
npm run dev --workspace @calso-con/worker
npm run dev --workspace @calso-con/web
npm run dev --workspace @calso-con/marketing
npm run dev --workspace @calso-con/vue-admin
```

The payment provider is currently a mock provider for local development. Connect a real payment provider before production.

## Engines

```bash
cd engines/checkin && go build ./...
cd ../badge && cargo test && cargo build --release --target wasm32-unknown-unknown
```

Both Node development servers bind to `127.0.0.1`, and the Go engine binds to `127.0.0.1:3002`.
