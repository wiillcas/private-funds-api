# Design decisions

## Spec compatibility

- All three list endpoints return a **plain JSON array** as shown in the spec — no pagination, no wrapper. An earlier draft offered an opt-in `?limit=`/`?cursor=` pagination extension; it was removed because the spec doesn't define one and supporting two response shapes from a single endpoint was more confusion than value.
- `PUT /funds` takes the `id` in the body (per the spec), not as a path parameter.
- `GET /funds/{fund_id}/investments` returns **404** when the fund does not exist instead of an empty array. The spec is silent on the missing-fund case; returning 404 keeps the contract honest about what `fund_id` refers to and matches the behaviour of `GET /funds/{id}`. Both views ("the fund's investments" and "an empty list") are defensible; we documented the choice rather than hiding it.

## Domain model

### One investment per (investor, fund)

Modeled as a unique constraint on `(investor_id, fund_id)`. In real private equity an LP typically has multiple closings into the same fund and you'd model each commitment as a separate row. For a take-home this trade was made deliberately:

- It exercises the constraint/uniqueness story and gives a clear **409 Conflict** path to test.
- It keeps the data model small (no separate "closing" entity, no closing date logic).
- The fund-cap check still works correctly because the sum is over all investments for the fund.

If we needed to lift this restriction we'd drop the unique index, treat each row as a closing, and (optionally) add a `closing_number` column for ordering.

### Fund cap

Total `amount_usd` across investments cannot exceed the fund's `target_size_usd`. Enforced inside a `$transaction` using `SELECT ... FOR UPDATE` on the fund row so concurrent writers serialize correctly. Covered by `concurrency.integration.test.ts`.

### Closed funds

No new investments may be created against a `Closed` fund. Existing investments remain readable. The status transition itself is _not_ policed — `PUT /funds` accepts any valid status (see below).

### `investment_date` rules

- Cannot be in the future.
- Cannot be before the fund's `vintage_year` (a vintage 2024 fund cannot record a 2020 commitment).

Neither rule is in the spec; both are business invariants we chose to enforce. They're easy to relax (delete the two `isFutureDate` / `isBeforeVintageYear` checks in `investment.service.ts`) if the requirement changes.

### PUT fund

Full replace. `target_size_usd` cannot be set below the sum of existing investments — otherwise we'd silently violate the fund-cap invariant. Returns **400** if attempted.

### Fund status state machine

Status may only move forward: `Fundraising → Investing → Closed`. Same-status updates are allowed (PUT is a full replace and must accept no-op writes). Backwards transitions (e.g. reopening a `Closed` fund) return **400 Invalid fund status transition**. The rules live in `ALLOWED_TRANSITIONS` in `src/services/fund.service.ts` and are covered by both unit tests (the pure helper) and integration tests (the PUT endpoint).

## Money

- Stored as `Decimal(18,2)`; arithmetic uses Prisma's `Decimal`.
- Serialized as a JSON `number`. All amounts we care about (≤ ~$1T) fit safely inside `Number.MAX_SAFE_INTEGER` (2^53 ≈ 9×10^15). If we ever needed >$10T or sub-cent precision, we'd switch the wire format to strings and add a currency code.
- Minimum amount is **1 cent** (`0.01`). Sub-cent values are rejected at validation (and would otherwise have slipped through because `String(1e-7)` switches to scientific notation).

## Idempotency

- Optional `Idempotency-Key` header on POST endpoints.
- Only **2xx** responses are stored; failed validation can be retried with a corrected payload.
- The response is sent first and the record is persisted asynchronously, so a DB hiccup can never hang the client. The trade-off is a narrow race window where two near-simultaneous duplicate requests can both execute; for production this would be tightened with a DB-level lock on the key.
- Keys expire after 24 hours; expired rows are deleted on startup.

## Out of scope (intentional)

- Authentication / RBAC
- Webhooks
- Redis caching
- DELETE / PATCH on any resource (not in the spec)
- Multi-currency support
- Audit log of status changes (just enforce transitions for now)
