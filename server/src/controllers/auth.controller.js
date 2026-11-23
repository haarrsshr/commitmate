import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearCookieOptions,
  signAuthToken,
} from '../utils/jwt.js';

const BCRYPT_ROUNDS = 12;

export function createAuthController(env) {
  async function register(req, res, next) {
    try {
      const { name, email, password, timezone, preferredLanguage } = req.body;
      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({ email: normalizedEmail }).lean();
      if (existingUser) {
        throw new ApiError(409, 'An account with this email already exists');
      }

      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

      const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        ...(timezone ? { timezone } : {}),
        ...(preferredLanguage ? { preferredLanguage } : {}),
      });

      const token = signAuthToken({ sub: user._id.toString() }, env);
      res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(env));

      return res.status(201).json({
        status: 'success',
        data: {
          user: user.toSafeJSON(),
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  async function login(req, res, next) {
    try {
      const { email, password } = req.body;
      const normalizedEmail = email.trim().toLowerCase();

      const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

      if (!user || !user.isActive) {
        throw new ApiError(401, 'Invalid email or password');
      }

      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      if (!isPasswordValid) {
        throw new ApiError(401, 'Invalid email or password');
      }

      const token = signAuthToken({ sub: user._id.toString() }, env);
      res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions(env));

      return res.status(200).json({
        status: 'success',
        data: {
          user: user.toSafeJSON(),
        },
      });
    } catch (error) {
      return next(error);
    }
  }

  function logout(_req, res) {
    res.clearCookie(AUTH_COOKIE_NAME, getClearCookieOptions(env));

    return res.status(200).json({
      status: 'success',
      message: 'Logged out successfully',
    });
  }

  function me(req, res) {
    return res.status(200).json({
      status: 'success',
      data: {
        user: req.user.toSafeJSON(),
      },
    });
  }

  return {
    register,
    login,
    logout,
    me,
  };
}
