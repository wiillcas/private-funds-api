import { Messages } from './messages';
import { badRequest } from './errors';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseUuid(value: string): string {
  if (!UUID_REGEX.test(value)) {
    throw badRequest(Messages.INVALID_ID);
  }
  return value;
}
