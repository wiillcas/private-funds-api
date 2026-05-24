import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { CreateInvestorInput } from '../schemas/investor.schema';
import { mapInvestorToApi, mapInvestorTypeToPrisma } from '../mappers/investor.mapper';
import { decodeCursor, encodeCursor } from '../lib/pagination';

export async function listInvestors(paginated: boolean, limit: number, cursor?: string) {
  const where: Prisma.InvestorWhereInput = {};

  if (cursor) {
    const decoded = decodeCursor(cursor);
    where.OR = [
      { createdAt: { lt: new Date(decoded.created_at) } },
      {
        createdAt: new Date(decoded.created_at),
        id: { lt: decoded.id },
      },
    ];
  }

  const investors = await prisma.investor.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: paginated ? limit + 1 : undefined,
  });

  const items = paginated && investors.length > limit ? investors.slice(0, limit) : investors;
  const mapped = items.map(mapInvestorToApi);

  if (!paginated) {
    return { mode: 'array' as const, data: mapped };
  }

  let next_cursor: string | null = null;
  if (investors.length > limit) {
    const last = items[items.length - 1];
    next_cursor = encodeCursor(last.createdAt, last.id);
  }

  return { mode: 'paginated' as const, data: mapped, next_cursor };
}

export async function createInvestor(input: CreateInvestorInput) {
  const email = input.email.trim().toLowerCase();
  const investor = await prisma.investor.create({
    data: {
      name: input.name,
      investorType: mapInvestorTypeToPrisma(input.investor_type),
      email,
    },
  });
  return mapInvestorToApi(investor);
}
