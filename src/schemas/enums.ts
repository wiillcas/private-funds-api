import { z } from 'zod';

export const FundStatusSchema = z.enum(['Fundraising', 'Investing', 'Closed']);
export const InvestorTypeSchema = z.enum(['Individual', 'Institution', 'Family Office']);

export type FundStatus = z.infer<typeof FundStatusSchema>;
export type InvestorType = z.infer<typeof InvestorTypeSchema>;
