import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { createInvestorSchema } from '../schemas/investor.schema';
import { zodToAppError } from '../lib/zod-error';
import * as investorService from '../services/investor.service';
import { methodNotAllowed, conflict, isPrismaUniqueViolation } from '../lib/errors';
import { Messages } from '../lib/messages';

export const investorsRouter = Router();

investorsRouter
  .route('/')
  .get(
    asyncHandler(async (_req, res) => {
      const investors = await investorService.listInvestors();
      res.status(200).json(investors);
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
