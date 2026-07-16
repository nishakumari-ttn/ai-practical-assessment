import type { ApiErrorBody, ErrorDetail } from './types.js';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ErrorDetail[];

  constructor(status: number, code: string, message: string, details: ErrorDetail[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    let body: ApiErrorBody | null = null;

    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      return new ApiError(response.status, 'UNKNOWN_ERROR', response.statusText || 'Request failed');
    }

    if (body?.error) {
      return new ApiError(
        response.status,
        body.error.code,
        body.error.message,
        body.error.details ?? [],
      );
    }

    return new ApiError(response.status, 'UNKNOWN_ERROR', response.statusText || 'Request failed');
  }

  getFieldErrors(): Record<string, string> {
    return this.details.reduce<Record<string, string>>((acc, detail) => {
      acc[detail.field] = detail.message;
      return acc;
    }, {});
  }
}
