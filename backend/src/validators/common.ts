import type { ErrorDetail } from '../errors/types.js';
import { ValidationError } from '../errors/AppError.js';
import { isValidObjectId } from '../utils/objectId.js';

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isValidEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

export function assertValidObjectId(value: string, field: string): void {
  if (!isValidObjectId(value)) {
    throw new ValidationError('Request validation failed', [
      { field, message: `Invalid ObjectId format for ${field}` },
    ]);
  }
}

export function collectValidationErrors(
  checks: Array<ErrorDetail | null | undefined>,
): ErrorDetail[] {
  return checks.filter((item): item is ErrorDetail => item !== null && item !== undefined);
}

export function throwIfValidationErrors(details: ErrorDetail[]): void {
  if (details.length > 0) {
    throw new ValidationError('Request validation failed', details);
  }
}
