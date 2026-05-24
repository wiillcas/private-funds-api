import { z } from 'zod';
import { InvestorTypeSchema } from './enums';

export const createInvestorSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    investor_type: InvestorTypeSchema,
    email: z.string().trim().email().max(255),
  })
  .strip();

export type CreateInvestorInput = z.infer<typeof createInvestorSchema>;
