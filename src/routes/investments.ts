import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { parseUuid } from '../lib/uuid';
import { getEnv } from '../lib/env';
import { isPaginatedRequest, parseLimit } from '../lib/pagination';
import { createInvestmentSchema } from '../schemas/investment.schema';
import { zodToAppError } from '../lib/zod-error';
import * as investmentService from '../services/investment.service';
import { methodNotAllowed } from '../lib/errors';

export const investmentsRouter = Router({ mergeParams: true });

investmentsRouter
  .route('/')
  .get(
    asyncHandler(async (req, res) => {
      const fundId = parseUuid(String(req.params.fund_id));
      const env = getEnv();
      const paginated = isPaginatedRequest(
        req.query.limit as string | undefined,
        req.query.cursor as string | undefined,
      );
      const limit = paginated
        ? parseLimit(req.query.limit as string | undefined, 20, env.PAGINATION_MAX_LIMIT)
        : 0;
      const result = await investmentService.listInvestmentsForFund(
        fundId,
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
      const fundId = parseUuid(String(req.params.fund_id));
      const parsed = createInvestmentSchema.safeParse(req.body);
      if (!parsed.success) zodToAppError(parsed.error, 'investment');
      const investment = await investmentService.createInvestment(fundId, parsed.data);
      res.status(201).json(investment);
    }),
  )
  .all((_req, _res, next) => next(methodNotAllowed()));
