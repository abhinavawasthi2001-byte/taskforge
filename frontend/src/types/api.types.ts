/**
 * Mirrors the backend's centralized response helper shape so the frontend
 * and backend agree on a single API envelope contract.
 */
export interface ApiSuccessResponse<TData = unknown> {
  success: true;
  message: string;
  data?: TData;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: unknown;
}

export type ApiResponse<TData = unknown> = ApiSuccessResponse<TData> | ApiErrorResponse;
