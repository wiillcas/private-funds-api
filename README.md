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
npx prisma db seed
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
- USD only; amounts use `Decimal` internally.
- Default list endpoints return **spec arrays**; pagination is opt-in.
- Errors: `{ "error": "message" }`.

## AI usage

This project was built with Cursor AI assistance for scaffolding, Prisma schema, routes, tests, Postman, k6, and README structure. I manually verified fund-cap transactions, idempotency replay/conflict behavior, pagination cursors, Closed-fund rejection, PUT target vs commitments, and spec-compliant list responses.

## Production gaps (future work)

- Authentication / RBAC
- Webhooks
- Redis caching
- Prometheus metrics
