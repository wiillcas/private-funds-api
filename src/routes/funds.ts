import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { parseUuid } from '../lib/uuid';
import { getEnv } from '../lib/env';
import { isPaginatedRequest, parseLimit } from '../lib/pagination';
import { createFundSchema, updateFundSchema } from '../schemas/fund.schema';
import { zodToAppError } from '../lib/zod-error';
import * as fundService from '../services/fund.service';
import { methodNotAllowed } from '../lib/errors';

export const fundsRouter = Router();

fundsRouter
  .route('/')
  .get(
    asyncHandler(async (req, res) => {
      const env = getEnv();
      const paginated = isPaginatedRequest(
        req.query.limit as string | undefined,
        req.query.cursor as string | undefined,
      );
      const limit = paginated
        ? parseLimit(
            req.query.limit as string | undefined,
            req.query.cursor ? 20 : 20,
            env.PAGINATION_MAX_LIMIT,
          )
        : 0;
      const result = await fundService.listFunds(
        paginated,
        limit || 20,
        req.query.cursor as string | undefined,
      );
      if (result.mode === 'array') {
        res.status(200).json(result.data);
      } else {
        res.status(200).json({ data: result.data, next_cursor: result.next_cursor });
      }
    }),
  )
  .post(
    asyncHandler(async (req, res) => {
      const parsed = createFundSchema.safeParse(req.body);
      if (!parsed.success) zodToAppError(parsed.error, 'fund');
      const fund = await fundService.createFund(parsed.data);
      res.status(201).json(fund);
    }),
  )
  .put(
    asyncHandler(async (req, res) => {
      const parsed = updateFundSchema.safeParse(req.body);
      if (!parsed.success) zodToAppError(parsed.error, 'fund');
      const fund = await fundService.updateFund(parsed.data);
      res.status(200).json(fund);
    }),
  )
  .all((_req, _res, next) => next(methodNotAllowed()));

fundsRouter
  .route('/:id')
  .get(
    asyncHandler(async (req, res) => {
      const id = parseUuid(String(req.params.id));
      const fund = await fundService.getFundById(id);
      res.status(200).json(fund);
    }),
  )
  .all((_req, _res, next) => next(methodNotAllowed()));
