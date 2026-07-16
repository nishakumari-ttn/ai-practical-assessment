import { assertValidObjectId } from './common.js';

/** Validates MongoDB ObjectId route parameters. */
export function validateObjectIdParam(value: string, field: string): void {
  assertValidObjectId(value, field);
}
