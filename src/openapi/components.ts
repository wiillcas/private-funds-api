import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { FundStatusSchema, InvestorTypeSchema } from '../schemas/enums';
import { createFundSchema, updateFundSchema } from '../schemas/fund.schema';
import { createInvestorSchema } from '../schemas/investor.schema';
import { createInvestmentSchema } from '../schemas/investment.schema';

extendZodWithOpenApi(z);

export const ErrorResponse = z
  .object({
    error: z.string().openapi({ example: 'Fund not found' }),
  })
  .openapi('ErrorResponse');

export const HealthOk = z
  .object({
    status: z.literal('ok').openapi({ example: 'ok' }),
  })
  .openapi('HealthOk');

export const HealthDegraded = z
  .object({
    status: z.literal('degraded').openapi({ example: 'degraded' }),
    error: z.string().openapi({ example: 'Database unavailable' }),
  })
  .openapi('HealthDegraded');

export const Fund = z
  .object({
    id: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
    name: z.string().openapi({ example: 'Titanbay Growth Fund I' }),
    vintage_year: z.number().int().openapi({ example: 2024 }),
    target_size_usd: z.number().openapi({ example: 250000000 }),
    status: FundStatusSchema.openapi({ example: 'Fundraising' }),
    created_at: z.string().datetime().openapi({ example: '2024-01-15T10:30:00.000Z' }),
  })
  .openapi('Fund');

export const Investor = z
  .object({
    id: z.string().uuid().openapi({ example: '770e8400-e29b-41d4-a716-446655440002' }),
    name: z.string().openapi({ example: 'Goldman Sachs Asset Management' }),
    investor_type: InvestorTypeSchema.openapi({ example: 'Institution' }),
    email: z.string().email().openapi({ example: 'investments@gsam.com' }),
    created_at: z.string().datetime().openapi({ example: '2024-02-10T09:15:00Z' }),
  })
  .openapi('Investor');

export const Investment = z
  .object({
    id: z.string().uuid().openapi({ example: '990e8400-e29b-41d4-a716-446655440004' }),
    investor_id: z.string().uuid().openapi({ example: '770e8400-e29b-41d4-a716-446655440002' }),
    fund_id: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
    amount_usd: z.number().openapi({ example: 50000000 }),
    investment_date: z.string().openapi({ example: '2024-03-15' }),
  })
  .openapi('Investment');

export const FundListSpec = z.array(Fund).openapi('FundListSpec');
export const InvestorListSpec = z.array(Investor).openapi('InvestorListSpec');
export const InvestmentListSpec = z.array(Investment).openapi('InvestmentListSpec');

export const PaginatedFunds = z
  .object({
    data: z.array(Fund),
    next_cursor: z.string().nullable().openapi({
      example: 'eyJjcmVhdGVkX2F0IjoiLi4uIiwiaWQiOiIuLi4ifQ',
      description: 'Opaque cursor for the next page, or null if no more results.',
    }),
  })
  .openapi('PaginatedFunds');

export const PaginatedInvestors = z
  .object({
    data: z.array(Investor),
    next_cursor: z.string().nullable(),
  })
  .openapi('PaginatedInvestors');

export const PaginatedInvestments = z
  .object({
    data: z.array(Investment),
    next_cursor: z.string().nullable(),
  })
  .openapi('PaginatedInvestments');

export const CreateFundBody = createFundSchema.openapi('CreateFundBody', {
  example: {
    name: 'Titanbay Growth Fund II',
    vintage_year: 2025,
    target_size_usd: 500000000,
    status: 'Fundraising',
  },
});

export const UpdateFundBody = updateFundSchema.openapi('UpdateFundBody', {
  example: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Titanbay Growth Fund I',
    vintage_year: 2024,
    target_size_usd: 300000000,
    status: 'Investing',
  },
});

export const CreateInvestorBody = createInvestorSchema.openapi('CreateInvestorBody', {
  example: {
    name: 'CalPERS',
    investor_type: 'Institution',
    email: 'privateequity@calpers.ca.gov',
  },
});

export const CreateInvestmentBody = createInvestmentSchema.openapi('CreateInvestmentBody', {
  example: {
    investor_id: '880e8400-e29b-41d4-a716-446655440003',
    amount_usd: 75000000,
    investment_date: '2024-09-22',
  },
});

export const paginationQueryParams = [
  {
    name: 'limit',
    in: 'query' as const,
    required: false,
    schema: { type: 'integer' as const, minimum: 1, maximum: 100, default: 20 },
    description:
      '**Extension.** Page size (1–100). When provided, the response uses `{ data, next_cursor }` instead of a bare array.',
  },
  {
    name: 'cursor',
    in: 'query' as const,
    required: false,
    schema: { type: 'string' as const },
    description: '**Extension.** Opaque cursor from a previous paginated response.',
  },
];

export const idempotencyHeader = {
  name: 'Idempotency-Key',
  in: 'header' as const,
  required: false,
  schema: { type: 'string' as const, maxLength: 64 },
  description:
    '**Extension.** Optional idempotency key for POST requests. Replays the same 2xx response within 24 hours. Returns **409** if the key is reused with a different body.',
};

export const fundIdParam = {
  name: 'id',
  in: 'path' as const,
  required: true,
  schema: { type: 'string' as const, format: 'uuid' },
};

export const fundIdPathParam = {
  name: 'fund_id',
  in: 'path' as const,
  required: true,
  schema: { type: 'string' as const, format: 'uuid' },
};
