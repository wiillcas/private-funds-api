import { Investment } from '@prisma/client';
import { decimalToJsonNumber } from '../lib/money';

export function mapInvestmentToApi(investment: Investment) {
  const date =
    investment.investmentDate instanceof Date
      ? investment.investmentDate.toISOString().slice(0, 10)
      : String(investment.investmentDate).slice(0, 10);

  return {
    id: investment.id,
    investor_id: investment.investorId,
    fund_id: investment.fundId,
    amount_usd: decimalToJsonNumber(investment.amountUsd),
    investment_date: date,
  };
}
