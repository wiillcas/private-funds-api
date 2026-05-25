import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { parseUuid } from '../lib/uuid';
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
      const investments = await investmentService.listInvestmentsForFund(fundId);
      res.status(200).json(investments);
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
