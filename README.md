# CalsoCon
An extensible, multi-convention registration and management platform for attendee identity, event operations, access control, badges, vendors, transactions, and integrations

## Current stack
- Next.js, React, TypeScript, and Tailwind CSS for the web app
- Node.js and Fastify for the API
- PostgreSQL for transactional data
- MySQL reserved for reporting or legacy integrations
- Docker Compose for local infrastructure

## Project structure
- `apps/api`: Fastify API and PostgreSQL schema
- `apps/web`: Next.js registration interface
- `infra`: local Docker Compose services
- `.github/workflows`: CI checks

## Getting started
Set `POSTGRES_PASSWORD` and `MYSQL_ROOT_PASSWORD`, then start the local databases:

```bash
docker compose -f infra/docker-compose.yml up -d
```

Set `DATABASE_URL` to your local PostgreSQL connection string and `NEXT_PUBLIC_API_URL` to the API origin, then install and verify:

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
