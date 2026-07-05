/**
 * Thrown by controllers/services to signal an expected, client-facing
 * failure (validation, not found, unauthorized, etc). The centralized
 * error-handling middleware inspects `statusCode` to shape the response;
 * anything else is treated as an unexpected 500.
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errors?: unknown;

  constructor(statusCode: number, message: string, errors?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}
