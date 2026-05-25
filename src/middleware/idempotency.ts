import { Request, Response, NextFunction } from 'express';
import { Messages } from '../lib/messages';
import { badRequest, conflict } from '../lib/errors';
import { validateIdempotencyKey, hashBody } from '../lib/idempotency';
import { findIdempotencyRecord, saveIdempotencyRecord } from '../services/idempotency.service';
import { logger } from '../lib/logger';

export function idempotencyMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== 'POST') {
    next();
    return;
  }

  const rawKey = req.headers['idempotency-key'];
  const keyHeader = Array.isArray(rawKey) ? rawKey[0] : rawKey;
  const key = validateIdempotencyKey(keyHeader);

  if (key === '__invalid__') {
    next(badRequest(Messages.INVALID_IDEMPOTENCY_KEY));
    return;
  }

  if (!key) {
    next();
    return;
  }

  const path = req.originalUrl.split('?')[0] ?? req.path;
  const requestHash = hashBody(req.body);

  void (async () => {
    try {
      const existing = await findIdempotencyRecord(key);
      if (existing) {
        if (existing.requestHash !== requestHash) {
          next(conflict(Messages.IDEMPOTENCY_CONFLICT));
          return;
        }
        res.status(existing.statusCode).json(existing.responseBody);
        return;
      }

      // Persist 2xx responses for replay, but never let a persistence failure
      // hang the client - the response is the source of truth.
      const originalJson = res.json.bind(res);
      res.json = function json(body: unknown) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          saveIdempotencyRecord({
            key,
            method: req.method,
            path,
            requestHash,
            statusCode: res.statusCode,
            responseBody: body,
          }).catch((err) => {
            logger.error({ err, key }, 'Failed to persist idempotency record');
          });
        }
        return originalJson(body);
      };

      next();
    } catch (err) {
      next(err);
    }
  })();
}
