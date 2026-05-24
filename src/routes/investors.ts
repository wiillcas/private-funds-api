import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { getEnv } from '../lib/env';
import { isPaginatedRequest, parseLimit } from '../lib/pagination';
import { createInvestorSchema } from '../schemas/investor.schema';
import { zodToAppError } from '../lib/zod-error';
import * as investorService from '../services/investor.service';
import { methodNotAllowed, conflict, isPrismaUniqueViolation } from '../lib/errors';
import { Messages } from '../lib/messages';

export const investorsRouter = Router();

investorsRouter
  .route('/')
  .get(
    asyncHandler(async (req, res) => {
      const env = getEnv();
      const paginated = isPaginatedRequest(
        req.query.limit as string | undefined,
        req.query.cursor as string | undefined,
      );
      const limit = paginated
        ? parseLimit(req.query.limit as string | undefined, 20, env.PAGINATION_MAX_LIMIT)
        : 0;
      const result = await investorService.listInvestors(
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
      const parsed = createInvestorSchema.safeParse(req.body);
      if (!parsed.success) zodToAppError(parsed.error, 'investor');
      try {
        const investor = await investorService.createInvestor(parsed.data);
        res.status(201).json(investor);
      } catch (error) {
        if (isPrismaUniqueViolation(error)) {
          throw conflict(Messages.EMAIL_ALREADY_REGISTERED);
        }
        throw error;
      }
    }),
  )
  .all((_req, _res, next) => next(methodNotAllowed()));
