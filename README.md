# Titanbay Private Funds API

REST API for managing private market funds, investors, and investments.

**Official spec:** [Titanbay Private Markets API](https://storage.googleapis.com/interview-api-doc-funds.wearebusy.engineering/index.html)

## Quick start (spec)

```bash
docker compose up --build
```

API: `http://localhost:3000`  
Swagger UI (dev only): `http://localhost:3000/docs` — full schemas, examples, business rules, and extension docs  
OpenAPI JSON: `http://localhost:3000/openapi.json`

### Example (matches spec)

```bash
# List funds (JSON array)
curl http://localhost:3000/funds

# Create fund
curl -X POST http://localhost:3000/funds \
  -H "Content-Type: application/json" \
  -d '{"name":"Titanbay Growth Fund II","vintage_year":2025,"target_size_usd":500000000,"status":"Fundraising"}'
```

## Extensions

| Feature             | Usage                                                                    |
| ------------------- | ------------------------------------------------------------------------ |
| **Pagination**      | `GET /funds?limit=20&cursor=...` → `{ "data": [], "next_cursor": null }` |
| **Idempotency**     | `Idempotency-Key` header on POST (24h replay of 2xx only)                |
| **Fund cap**        | Total investments cannot exceed `target_size_usd`                        |
| **One LP per fund** | Unique `(investor_id, fund_id)`                                          |
| **Closed funds**    | No new investments when `status` is `Closed`                             |

See [docs/DECISIONS.md](docs/DECISIONS.md) for full business rules.

## Native development

Requires Node 20+, Postgres 16.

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

## Postman

Import [postman/collection.json](postman/collection.json).

## Design & assumptions

- No authentication (use API gateway + JWT in production).
- USD only; amounts use `Decimal(18,2)` internally; JSON returns plain `number` (≤ ~$1T fits safely in a JS `number`).
- Default list endpoints return **spec arrays**; pagination is opt-in.
- Errors: `{ "error": "message" }`.
- One investment per `(investor, fund)` — single commitment per LP per fund.
- `GET /funds/{fund_id}/investments` returns **404** if the fund doesn't exist (not an empty array).
- `investment_date` cannot be in the future or before the fund's `vintage_year` (business rule, not in the spec).
- Seed runs once on a fresh DB and is a no-op on restart. Force a reset with `SEED_RESET=true`.

See [docs/DECISIONS.md](docs/DECISIONS.md) for the full rationale.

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
