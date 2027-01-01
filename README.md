# CalsoCon
An extensible, multi-convention registration and management platform for attendee identity, event operations, access control, badges, vendors, transactions, and integrations

## Current stack
- Next.js, React, TypeScript, and Tailwind CSS for the web app
- Node.js and Fastify for the API
- PostgreSQL for transactional data
- MySQL for reporting events
- Docker Compose for local infrastructure

## Modules
- Conventions and attendee registrations
- Vendors and volunteers
- Badge designs and check-ins
- Orders and audit logs
- MySQL reporting summary
- Reference research in `docs/reference/registration-systems.md`

## Project structure
- `apps/api`: Fastify API, PostgreSQL schema, and MySQL reporting
- `apps/web`: Next.js registration and operations interface
- `infra`: local Docker Compose services
- `docs/reference`: registration system research
- `.github/workflows`: CI checks

## Getting started
Set `POSTGRES_PASSWORD` and `MYSQL_ROOT_PASSWORD`, then start the local databases:

```bash
docker compose -f infra/docker-compose.yml up -d
```

Set `DATABASE_URL`, `MYSQL_URL`, and `NEXT_PUBLIC_API_URL` to your local service connection strings and origins, then install and verify:

```bash
npm ci
npm run typecheck
npm test
npm run build
```

Run the API and web apps separately:

```bash
npm run dev --workspace @calso-con/api
npm run dev --workspace @calso-con/web
```

Both development servers bind to `127.0.0.1`.
