import { FundStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { parseUsd, sumUsd } from '../lib/money';
import { Messages } from '../lib/messages';
import { notFound, badRequest } from '../lib/errors';
import { CreateFundInput, UpdateFundInput } from '../schemas/fund.schema';
import { mapFundToApi } from '../mappers/fund.mapper';
import { decodeCursor, encodeCursor } from '../lib/pagination';

function toPrismaStatus(status: string): FundStatus {
  return status as FundStatus;
}

// Allowed transitions. A fund moves forward through fundraising → investing → closed.
// Same-status updates are always allowed (PUT is a full replace).
const ALLOWED_TRANSITIONS: Record<FundStatus, ReadonlySet<FundStatus>> = {
  Fundraising: new Set<FundStatus>(['Fundraising', 'Investing', 'Closed']),
  Investing: new Set<FundStatus>(['Investing', 'Closed']),
  Closed: new Set<FundStatus>(['Closed']),
};

export function isValidStatusTransition(from: FundStatus, to: FundStatus): boolean {
  return ALLOWED_TRANSITIONS[from].has(to);
}

export async function listFunds(paginated: boolean, limit: number, cursor?: string) {
  const where: Prisma.FundWhereInput = {};
  let cursorClause: Prisma.FundWhereInput | undefined;

  if (cursor) {
    const decoded = decodeCursor(cursor);
    cursorClause = {
      OR: [
        { createdAt: { lt: new Date(decoded.created_at) } },
        {
          createdAt: new Date(decoded.created_at),
          id: { lt: decoded.id },
        },
      ],
    };
    Object.assign(where, cursorClause);
  }

  const funds = await prisma.fund.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: paginated ? limit + 1 : undefined,
  });

  const items = paginated && funds.length > limit ? funds.slice(0, limit) : funds;
  const mapped = items.map(mapFundToApi);

  if (!paginated) {
    return { mode: 'array' as const, data: mapped };
  }

  let next_cursor: string | null = null;
  if (funds.length > limit) {
    const last = items[items.length - 1];
    next_cursor = encodeCursor(last.createdAt, last.id);
  }

  return { mode: 'paginated' as const, data: mapped, next_cursor };
}

export async function getFundById(id: string) {
  const fund = await prisma.fund.findUnique({ where: { id } });
  if (!fund) throw notFound(Messages.FUND_NOT_FOUND);
  return mapFundToApi(fund);
}

export async function createFund(input: CreateFundInput) {
  const fund = await prisma.fund.create({
    data: {
      name: input.name,
      vintageYear: input.vintage_year,
      targetSizeUsd: parseUsd(input.target_size_usd),
      status: toPrismaStatus(input.status),
    },
  });
  return mapFundToApi(fund);
}

export async function updateFund(input: UpdateFundInput) {
  const existing = await prisma.fund.findUnique({
    where: { id: input.id },
    include: { investments: true },
  });
  if (!existing) throw notFound(Messages.FUND_NOT_FOUND);

  const nextStatus = toPrismaStatus(input.status);
  if (!isValidStatusTransition(existing.status, nextStatus)) {
    throw badRequest(Messages.INVALID_STATUS_TRANSITION);
  }

  const committed = sumUsd(existing.investments.map((i) => i.amountUsd));
  const newTarget = parseUsd(input.target_size_usd);
  if (newTarget.lt(committed)) {
    throw badRequest(Messages.TARGET_SIZE_BELOW_COMMITMENTS);
  }

  const fund = await prisma.fund.update({
    where: { id: input.id },
    data: {
      name: input.name,
      vintageYear: input.vintage_year,
      targetSizeUsd: newTarget,
      status: nextStatus,
    },
  });
  return mapFundToApi(fund);
}
