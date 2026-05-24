import { FundStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { parseUsd, wouldExceedCap } from '../lib/money';
import { Messages } from '../lib/messages';
import { notFound, badRequest, conflict, isPrismaUniqueViolation } from '../lib/errors';
import { CreateInvestmentInput } from '../schemas/investment.schema';
import { mapInvestmentToApi } from '../mappers/investment.mapper';
import { isBeforeVintageYear, isFutureDate, parseDateOnly } from '../lib/dates';
import { decodeCursor, encodeCursor } from '../lib/pagination';

export async function listInvestmentsForFund(
  fundId: string,
  paginated: boolean,
  limit: number,
  cursor?: string,
) {
  const fund = await prisma.fund.findUnique({ where: { id: fundId } });
  if (!fund) throw notFound(Messages.FUND_NOT_FOUND);

  const where: Prisma.InvestmentWhereInput = { fundId };

  if (cursor) {
    const decoded = decodeCursor(cursor);
    where.OR = [
      { investmentDate: { lt: parseDateOnly(decoded.created_at.slice(0, 10)) } },
      {
        investmentDate: parseDateOnly(decoded.created_at.slice(0, 10)),
        id: { lt: decoded.id },
      },
    ];
  }

  const investments = await prisma.investment.findMany({
    where,
    orderBy: [{ investmentDate: 'desc' }, { id: 'desc' }],
    take: paginated ? limit + 1 : undefined,
  });

  const items = paginated && investments.length > limit ? investments.slice(0, limit) : investments;
  const mapped = items.map(mapInvestmentToApi);

  if (!paginated) {
    return { mode: 'array' as const, data: mapped };
  }

  let next_cursor: string | null = null;
  if (investments.length > limit) {
    const last = items[items.length - 1];
    next_cursor = encodeCursor(last.investmentDate, last.id);
  }

  return { mode: 'paginated' as const, data: mapped, next_cursor };
}

export async function createInvestment(fundId: string, input: CreateInvestmentInput) {
  if (isFutureDate(input.investment_date)) {
    throw badRequest(Messages.INVALID_INVESTMENT_DATE);
  }

  const amount = parseUsd(input.amount_usd);

  try {
    return await prisma.$transaction(async (tx) => {
      const fund = await tx.$queryRaw<
        { id: string; status: FundStatus; target_size_usd: Prisma.Decimal; vintage_year: number }[]
      >`
        SELECT id, status, target_size_usd, vintage_year
        FROM funds
        WHERE id = ${fundId}::uuid
        FOR UPDATE
      `;

      if (!fund.length) throw notFound(Messages.FUND_NOT_FOUND);

      const row = fund[0];
      if (row.status === 'Closed') {
        throw badRequest(Messages.FUND_CLOSED);
      }

      if (isBeforeVintageYear(input.investment_date, row.vintage_year)) {
        throw badRequest(Messages.INVESTMENT_BEFORE_VINTAGE);
      }

      const investor = await tx.investor.findUnique({ where: { id: input.investor_id } });
      if (!investor) throw notFound(Messages.INVESTOR_NOT_FOUND);

      const agg = await tx.investment.aggregate({
        where: { fundId },
        _sum: { amountUsd: true },
      });
      const committed = agg._sum.amountUsd ?? new Prisma.Decimal(0);

      if (wouldExceedCap(committed, amount, row.target_size_usd)) {
        throw badRequest(Messages.INVESTMENT_EXCEEDS_TARGET);
      }

      const investment = await tx.investment.create({
        data: {
          fundId,
          investorId: input.investor_id,
          amountUsd: amount,
          investmentDate: parseDateOnly(input.investment_date),
        },
      });

      return mapInvestmentToApi(investment);
    });
  } catch (error) {
    if (isPrismaUniqueViolation(error)) {
      throw conflict(Messages.DUPLICATE_INVESTMENT_PAIR);
    }
    throw error;
  }
}
