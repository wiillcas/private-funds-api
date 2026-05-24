# Design decisions

## Spec compatibility

- List endpoints return a **JSON array** when `limit` is omitted (matches the official spec).
- With `?limit=` (and optional `?cursor=`), responses use `{ "data": [...], "next_cursor": "..." | null }`.

## Domain model

- **One investment per (investor, fund)** — models a single commitment per LP per fund (real PE often has multiple closings).
- **Fund cap** — total `amount_usd` per fund cannot exceed `target_size_usd`; enforced in a transaction with row lock.
- **Closed funds** — no new investments; existing investments remain readable.
- **PUT fund** — full replace; `target_size_usd` cannot be set below sum of existing investments.

## Idempotency

- Optional `Idempotency-Key` header on POST endpoints.
- Only **2xx** responses are stored; failed validation can be retried with corrected payloads.
- Keys expire after 24 hours; expired rows are deleted on startup.

## Out of scope (intentional)

- Authentication / RBAC
- Webhooks
- Redis caching
- Fund status state machine (any valid status may be set on PUT)
