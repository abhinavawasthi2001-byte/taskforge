import type { NextFunction, Request, Response } from 'express';

import { ROLE_PERMISSIONS, type Permission, type UserRole } from '@/constants/roles.constants';
import { ApiError } from '@/utils/ApiError.util';

/**
 * Role gate — mount after `authenticate`. 403 (not 401): the caller is
 * known, just not allowed.
 */
export function authorizeRoles(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new ApiError(401, 'Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }

    next();
  };
}

/**
 * Permission gate — preferred over role checks for feature routes, so
 * role→permission mapping changes don't require touching route files.
 */
export function authorizePermissions(...requiredPermissions: Permission[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new ApiError(401, 'Authentication required'));
      return;
    }

    const granted = ROLE_PERMISSIONS[req.auth.role];
    const missing = requiredPermissions.filter((permission) => !granted.includes(permission));

    if (missing.length > 0) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
