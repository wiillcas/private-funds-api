import { PrismaClient, FundStatus, InvestorType } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

const prisma = new PrismaClient();

// Idempotent seed: runs once on a fresh DB and is a no-op on every restart.
// Re-seeding can be forced with SEED_RESET=true (wipes existing rows first).
async function main() {
  const reset = process.env.SEED_RESET === 'true';

  if (reset) {
    await prisma.idempotencyRecord.deleteMany();
    await prisma.investment.deleteMany();
    await prisma.investor.deleteMany();
    await prisma.fund.deleteMany();
  } else {
    const existingFunds = await prisma.fund.count();
    if (existingFunds > 0) {
      console.log('Seed skipped: funds table already populated.');
      return;
    }
  }

  const openFund = await prisma.fund.create({
    data: {
      name: 'Titanbay Growth Fund I',
      vintageYear: 2024,
      targetSizeUsd: new Decimal('100000000'),
      status: FundStatus.Fundraising,
    },
  });

  const closedFund = await prisma.fund.create({
    data: {
      name: 'Titanbay Legacy Fund',
      vintageYear: 2020,
      targetSizeUsd: new Decimal('50000000'),
      status: FundStatus.Closed,
    },
  });

  const gsam = await prisma.investor.create({
    data: {
      name: 'Goldman Sachs Asset Management',
      investorType: InvestorType.Institution,
      email: 'investments@gsam.com',
    },
  });

  const calpers = await prisma.investor.create({
    data: {
      name: 'CalPERS',
      investorType: InvestorType.Institution,
      email: 'privateequity@calpers.ca.gov',
    },
  });

  await prisma.investment.create({
    data: {
      fundId: openFund.id,
      investorId: gsam.id,
      amountUsd: new Decimal('90000000'),
      investmentDate: new Date('2024-03-15'),
    },
  });

  console.log('Seed complete:', {
    openFundId: openFund.id,
    closedFundId: closedFund.id,
    gsamId: gsam.id,
    calpersId: calpers.id,
    note: 'Second 15M investment on open fund should fail cap; POST to closed fund should fail',
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
