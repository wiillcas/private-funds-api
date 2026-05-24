import { ZodError } from 'zod';
import { Messages } from './messages';
import { badRequest } from './errors';

const FIELD_MESSAGES: Record<string, string> = {
  name: Messages.INVALID_FUND_NAME,
  vintage_year: Messages.INVALID_VINTAGE_YEAR,
  target_size_usd: Messages.INVALID_TARGET_SIZE,
  status: Messages.INVALID_FUND_STATUS,
  investor_type: Messages.INVALID_INVESTOR_TYPE,
  email: Messages.INVALID_EMAIL,
  investor_id: Messages.INVALID_INVESTOR_ID,
  amount_usd: Messages.INVALID_INVESTMENT_AMOUNT,
  investment_date: Messages.INVALID_INVESTMENT_DATE,
};

export function zodToAppError(
  error: ZodError,
  entity: 'fund' | 'investor' | 'investment' = 'fund',
): never {
  const first = error.errors[0];
  const field = first?.path[0];
  if (field === 'name') {
    throw badRequest(
      entity === 'investor' ? Messages.INVALID_INVESTOR_NAME : Messages.INVALID_FUND_NAME,
    );
  }
  if (typeof field === 'string' && FIELD_MESSAGES[field]) {
    throw badRequest(FIELD_MESSAGES[field]);
  }
  throw badRequest(first?.message ?? Messages.INVALID_JSON);
}
