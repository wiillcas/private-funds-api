export function utcTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function parseDateOnly(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error('invalid date format');
  }
  return new Date(`${value}T00:00:00.000Z`);
}

export function isFutureDate(dateStr: string): boolean {
  return dateStr > utcTodayDateString();
}

export function isBeforeVintageYear(dateStr: string, vintageYear: number): boolean {
  const year = Number(dateStr.slice(0, 4));
  return year < vintageYear;
}
