import { prisma } from '../lib/prisma';
import { CreateInvestorInput } from '../schemas/investor.schema';
import { mapInvestorToApi, mapInvestorTypeToPrisma } from '../mappers/investor.mapper';

export async function listInvestors() {
  const investors = await prisma.investor.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
  return investors.map(mapInvestorToApi);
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
