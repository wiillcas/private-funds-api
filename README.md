# Titanbay Private Funds API

REST API for managing private market funds, investors, and investments.

**Official spec:** [Titanbay Private Markets API](https://storage.googleapis.com/interview-api-doc-funds.wearebusy.engineering/index.html)

## Quick start

Requires Docker + Docker Compose.

```bash
docker compose up --build
```

```bash
curl http://localhost:3000/health      # → {"status":"ok"}
```

| URL                                  | Purpose                                            |
| ------------------------------------ | -------------------------------------------------- |
| `http://localhost:3000`              | API                                                |
| `http://localhost:3000/docs`         | Swagger UI — all 8 endpoints, schemas, error paths |
| `http://localhost:3000/openapi.json` | Raw OpenAPI 3 document                             |

Stop and remove the volume:

```bash
docker compose down -v
```

## Endpoints

All 8 spec endpoints plus a health probe:

| Method | Path                           | Purpose                                  |
| ------ | ------------------------------ | ---------------------------------------- |
| GET    | `/health`                      | DB-backed readiness check                |
| GET    | `/funds`                       | List funds (array; or paginated wrapper) |
| POST   | `/funds`                       | Create a fund                            |
| PUT    | `/funds`                       | Full-replace update (`id` in body)       |
| GET    | `/funds/{id}`                  | Get one fund                             |
| GET    | `/investors`                   | List investors                           |
| POST   | `/investors`                   | Create an investor                       |
| GET    | `/funds/{fund_id}/investments` | List investments for a fund              |
| POST   | `/funds/{fund_id}/investments` | Record an investor's commitment          |

Full request/response schemas live at `/docs`.

### Example

```bash
# List funds (JSON array, matches the spec)
curl http://localhost:3000/funds

# Create a fund
curl -X POST http://localhost:3000/funds \
  -H "Content-Type: application/json" \
  -d '{"name":"Titanbay Growth Fund II","vintage_year":2025,"target_size_usd":500000000,"status":"Fundraising"}'
```

## Spec extensions (opt-in)

| Feature         | Usage                                                                    |
| --------------- | ------------------------------------------------------------------------ |
| **Pagination**  | `GET /funds?limit=20&cursor=...` → `{ "data": [], "next_cursor": null }` |
| **Idempotency** | `Idempotency-Key` header on POST (24h replay of 2xx only)                |

## Business rules (enforced)

| Rule                          | Behaviour                                                                           |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| **Fund cap**                  | Total `amount_usd` per fund ≤ `target_size_usd`                                     |
| **One LP per fund**           | Unique `(investor_id, fund_id)`; duplicates → **409**                               |
| **Closed funds**              | No new investments when `status` is `Closed` → **400**                              |
| **Status transitions**        | Forward only: `Fundraising → Investing → Closed`; backwards transitions → **400**   |
| **Investment date sanity**    | Cannot be in the future or before the fund's `vintage_year` → **400**               |
| **PUT target vs commitments** | New `target_size_usd` cannot be less than the sum of existing investments → **400** |

Errors are always `{ "error": "<message>" }`. See [docs/DECISIONS.md](docs/DECISIONS.md) for the full rationale.

## Native development

Requires Node 20+ and Postgres 16.

```bash
cp .env.example .env
npm ci
npx prisma migrate deploy
npx prisma db seed         # idempotent; pass SEED_RESET=true to wipe + reseed
npm run dev
```

## Testing

```bash
createdb private_funds_test  # once
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/private_funds_test?schema=public
npm test                     # unit + integration
npm run test:unit
npm run test:integration
npm run test:coverage
```

Load smoke (optional, [k6](https://k6.io/) required):

```bash
npm run test:load
```

Details: [tests/README.md](tests/README.md)

## Project layout

```
src/
  routes/        Express routers (one per resource)
  services/      Business logic + Prisma calls (fund cap, transitions, transactions)
  schemas/       Zod request schemas + shared enums
  mappers/       DB row ↔ API JSON (snake_case boundary)
  middleware/    Idempotency middleware
  lib/           Money, dates, pagination, errors, env, uuid, logger
  openapi/       zod-to-openapi document + Swagger UI mount
prisma/
  schema.prisma  Models + relations
  migrations/    SQL migrations
  seed.ts        Idempotent dev seed
tests/
  unit/          Pure-function tests (no DB)
  integration/   supertest + testcontainers Postgres
```

## Postman

Import [postman/collection.json](postman/collection.json) — covers health, list, create-fund (idempotent), paginated list, and create-investor. For the full surface use `/docs`.

## AI usage

I used Cursor (Claude + GPT) as a fast pair throughout. AI drafted most of the scaffolding — project layout, Prisma schema, Zod schemas, mappers, OpenAPI registration, happy-path tests, Postman collection, k6 smoke, CI workflow — and I directed it and reviewed the output.

The interesting work was the corrections. A few examples:

- **Fund-cap transaction** — the first draft did a read-then-write without a row lock. I rewrote it to use `SELECT ... FOR UPDATE` inside a Prisma `$transaction` and added a concurrency integration test that proves the losing writer gets 400.
- **Idempotency middleware** — AI's version awaited the DB write _before_ sending the response, so a DB hiccup hung the client. I switched it to respond-then-persist with a logged catch.
- **Decimal validation** — AI used `String(value).split('.')` to count decimal places, which silently passes sub-cent values because JS switches to scientific notation (`String(1e-7) === "1e-7"`). Replaced with `Number(value.toFixed(2)) === value` and added a regression test.
- **Spec contract** — AI defaulted to `{ data, next_cursor }` on list endpoints and modeled fund updates as `PATCH /funds/{id}`. I refit both to the spec (bare array by default, `PUT /funds` with `id` in the body) and added a spec-compliance test to lock it down.

What I verified by hand against the spec: exact JSON keys, status codes, enum casing (`Family Office` with the space), and the 404/400/409 paths.

## Production gaps (future work)

- Authentication / RBAC
- Webhooks for investment lifecycle events
- Redis caching + cached idempotency lookups
- Prometheus metrics + structured trace IDs
- Multi-currency support (amounts as strings, currency code field)
- Multiple closings per LP per fund (real PE)
