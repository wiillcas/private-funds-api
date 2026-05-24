import { Fund, FundStatus as PrismaFundStatus } from '@prisma/client';
import { decimalToJsonNumber } from '../lib/money';

const STATUS_TO_API: Record<PrismaFundStatus, string> = {
  Fundraising: 'Fundraising',
  Investing: 'Investing',
  Closed: 'Closed',
};

export function mapFundToApi(fund: Fund) {
  return {
    id: fund.id,
    name: fund.name,
    vintage_year: fund.vintageYear,
    target_size_usd: decimalToJsonNumber(fund.targetSizeUsd),
    status: STATUS_TO_API[fund.status],
    created_at: fund.createdAt.toISOString(),
  };
}
