import { z } from 'zod';
import { hasValidDecimalPlaces } from '../lib/money';

const amountSchema = z
  .number()
  .refine((v) => v >= 0.01 && v <= 999_999_999_999.99, { message: 'Invalid investment amount' })
  .refine(hasValidDecimalPlaces, { message: 'Invalid investment amount' });

export const createInvestmentSchema = z
  .object({
    investor_id: z.string().uuid(),
    amount_usd: amountSchema,
    investment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strip();

export type CreateInvestmentInput = z.infer<typeof createInvestmentSchema>;
