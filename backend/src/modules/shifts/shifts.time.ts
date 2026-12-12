export function toDbDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function fromDbDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function toDbTime(value: string): Date {
  return new Date(`1970-01-01T${value}:00.000Z`);
}

export function fromDbTime(value: Date): string {
  return value.toISOString().slice(11, 16);
}
