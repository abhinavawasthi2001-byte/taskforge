import { httpClient } from '@/services/api/httpClient';
import type { ApiSuccessResponse } from '@/types/api.types';
import type { HealthCheckResult } from '@/types/health.types';

/**
 * Calls the backend's GET /api/health endpoint to confirm connectivity.
 */
export async function fetchHealthStatus(): Promise<ApiSuccessResponse<HealthCheckResult>> {
  const { data } = await httpClient.get<ApiSuccessResponse<HealthCheckResult>>('/health');
  return data;
}
