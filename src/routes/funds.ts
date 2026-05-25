import { Router } from 'express';
import { asyncHandler } from '../lib/async-handler';
import { parseUuid } from '../lib/uuid';
import { createFundSchema, updateFundSchema } from '../schemas/fund.schema';
import { zodToAppError } from '../lib/zod-error';
import * as fundService from '../services/fund.service';
import { methodNotAllowed } from '../lib/errors';

export const fundsRouter = Router();

fundsRouter
  .route('/')
  .get(
    asyncHandler(async (_req, res) => {
      const funds = await fundService.listFunds();
      res.status(200).json(funds);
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
