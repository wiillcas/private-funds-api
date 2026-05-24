# Tests

## Unit (`npm run test:unit`)

Fast tests with no database — money, pagination, mappers, Zod schemas, idempotency hashing.

## Integration (`npm run test:integration`)

Requires Postgres. Default URL:

`postgresql://postgres:postgres@localhost:5432/private_funds_test?schema=public`

Create the database:

```bash
createdb private_funds_test
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/private_funds_test?schema=public
npm run test:integration
```

## All tests

```bash
npm test
```

## Load smoke (optional, requires k6 + running API)

```bash
docker compose up -d
npm run test:load
```
