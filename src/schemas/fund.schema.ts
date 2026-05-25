import { z } from 'zod';
import { FundStatusSchema } from './enums';
import { hasValidDecimalPlaces } from '../lib/money';

const targetSizeSchema = z
  .number()
  .refine((v) => v >= 0.01 && v <= 999_999_999_999.99, { message: 'Invalid target size' })
  .refine(hasValidDecimalPlaces, { message: 'Invalid target size' });

export const createFundSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    vintage_year: z.number().int().min(1900).max(2100),
    target_size_usd: targetSizeSchema,
    status: FundStatusSchema,
  })
  .strip();

export const updateFundSchema = createFundSchema
  .extend({
    id: z.string().uuid(),
  })
  .strip();

export type CreateFundInput = z.infer<typeof createFundSchema>;
export type UpdateFundInput = z.infer<typeof updateFundSchema>;
