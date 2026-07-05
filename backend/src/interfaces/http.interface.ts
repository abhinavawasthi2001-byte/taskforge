/**
 * Contract every API response must satisfy, regardless of route.
 * Frontend services rely on this exact shape.
 */
export interface IApiSuccessResponse<TData = unknown> {
  success: true;
  message: string;
  data?: TData;
}

export interface IApiErrorResponse {
  success: false;
  message: string;
  errors?: unknown;
}
