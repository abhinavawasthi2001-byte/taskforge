import { isAxiosError } from 'axios';

import type { ApiErrorResponse } from '@/types/api.types';

/**
 * Extracts a human-readable message from any thrown value, preferring the
 * backend's `message` field when the error came from an Axios request.
 */
export function getErrorMessage(error: unknown): string {
  if (isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.message ?? error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'An unexpected error occurred';
}
