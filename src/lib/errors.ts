import { Messages } from './messages';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function notFound(message: string = Messages.NOT_FOUND): AppError {
  return new AppError(404, message);
}

export function badRequest(message: string): AppError {
  return new AppError(400, message);
}

export function conflict(message: string): AppError {
  return new AppError(409, message);
}

export function methodNotAllowed(): AppError {
  return new AppError(405, Messages.METHOD_NOT_ALLOWED);
}

export function isPrismaUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: string }).code === 'P2002'
  );
}
