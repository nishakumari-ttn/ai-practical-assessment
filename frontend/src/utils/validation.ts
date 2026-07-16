export interface FieldValidationResult {
  valid: boolean;
  message?: string;
}

export function validateRequiredText(value: string, label: string): FieldValidationResult {
  if (value.trim().length === 0) {
    return { valid: false, message: `${label} is required` };
  }

  return { valid: true };
}

export function validateRequiredSelection(value: string, label: string): FieldValidationResult {
  if (value.trim().length === 0) {
    return { valid: false, message: `${label} is required` };
  }

  return { valid: true };
}
