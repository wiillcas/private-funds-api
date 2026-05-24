import { Investor, InvestorType } from '@prisma/client';

const TYPE_TO_API: Record<InvestorType, string> = {
  Individual: 'Individual',
  Institution: 'Institution',
  Family_Office: 'Family Office',
};

export function mapInvestorToApi(investor: Investor) {
  return {
    id: investor.id,
    name: investor.name,
    investor_type: TYPE_TO_API[investor.investorType],
    email: investor.email,
    created_at: investor.createdAt.toISOString(),
  };
}

export function mapInvestorTypeToPrisma(type: string): InvestorType {
  if (type === 'Family Office') return 'Family_Office';
  return type as InvestorType;
}
