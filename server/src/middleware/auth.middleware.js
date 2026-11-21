import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/jwt.js';

export function createRequireAuth(env) {
  return async function requireAuth(req, _res, next) {
    try {
      const token = req.cookies?.[AUTH_COOKIE_NAME];

      if (!token) {
        throw new ApiError(401, 'Authentication required');
      }

      const decoded = verifyAuthToken(token, env);
      const user = await User.findById(decoded.sub);

      if (!user || !user.isActive) {
        throw new ApiError(401, 'Authentication session is invalid');
      }

      req.user = user;
      return next();
    } catch (error) {
      if (error instanceof ApiError) {
        return next(error);
      }
      return next(new ApiError(401, 'Authentication session is invalid or expired'));
    }
  };
}

/**
 * CSRF / Origin protection for cookie-authenticated state-changing requests.
 * Rejects mutating requests carrying an Origin or Referer from an untrusted origin.
 */
export function createOriginGuard(env) {
  const allowedOrigin = new URL(env.CLIENT_URL).origin;
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

  return function originGuard(req, _res, next) {
    if (safeMethods.has(req.method)) {
      return next();
    }

    const origin = req.get('origin');
    const referer = req.get('referer');

    if (origin && origin !== allowedOrigin) {
      return next(new ApiError(403, 'Forbidden: untrusted request origin'));
    }

    if (!origin && referer) {
      try {
        const refererOrigin = new URL(referer).origin;
        if (refererOrigin !== allowedOrigin) {
          return next(new ApiError(403, 'Forbidden: untrusted request referer'));
        }
      } catch {
        return next(new ApiError(403, 'Forbidden: invalid referer header'));
      }
    }

    return next();
  };
}
