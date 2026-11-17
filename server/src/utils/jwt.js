import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'commitmate_token';

export function signAuthToken(payload, env) {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

export function verifyAuthToken(token, env) {
  return jwt.verify(token, env.JWT_SECRET);
}

export function getAuthCookieOptions(env) {
  const isProd = env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 24 * 60 * 60 * 1000, // 1 day
  };
}

export function getClearCookieOptions(env) {
  const isProd = env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
}
