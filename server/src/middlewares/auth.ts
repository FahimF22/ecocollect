import type { RequestHandler } from 'express';
import { createRemoteJWKSet, errors as joseErrors, jwtVerify } from 'jose';
import { isValidObjectId, type Types } from 'mongoose';
import { env } from '../config/env.js';
import type { Role } from '../constants/index.js';
import { User } from '../modules/user/user.model.js';
import { ApiError } from '../utils/ApiError.js';

/** The signed-in user, attached to `req.user` by `authenticate`. */
export interface AuthUser {
  id: string;
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: Role;
  phone?: string | null;
  image?: string | null;
  area?: Types.ObjectId | null;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/**
 * Better Auth (in the Next.js app) signs short-lived JWTs and publishes its public
 * keys at /api/auth/jwks. jose fetches and caches that key set.
 */
const jwks = createRemoteJWKSet(new URL(`${env.AUTH_URL}/api/auth/jwks`), {
  timeoutDuration: 5_000,
  cooldownDuration: 30_000,
});

async function verifyToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: env.AUTH_URL,
      audience: env.AUTH_URL,
    });
    return payload;
  } catch (error) {
    if (error instanceof joseErrors.JWTExpired) {
      throw ApiError.unauthorized('Your session has expired. Please sign in again.');
    }
    if (error instanceof joseErrors.JOSEError && !(error instanceof joseErrors.JWKSTimeout)) {
      throw ApiError.unauthorized('Invalid authentication token');
    }
    // The key set could not be fetched (auth server down or unreachable)
    console.error('JWT verification failed:', error);
    throw new ApiError(503, 'Authentication service is unavailable. Please try again shortly.');
  }
}

/** Read the bearer token, verify it, and load the user it belongs to. */
async function resolveUser(header: string | undefined): Promise<AuthUser> {
  if (!header?.startsWith('Bearer ')) throw ApiError.unauthorized();

  const token = header.slice('Bearer '.length).trim();
  if (!token) throw ApiError.unauthorized();

  const payload = await verifyToken(token);
  if (!payload.sub || !isValidObjectId(payload.sub)) {
    throw ApiError.unauthorized('Invalid authentication token');
  }

  const user = await User.findById(payload.sub)
    .select('name email role phone image area isActive')
    .lean();

  if (!user) throw ApiError.unauthorized('Account not found. Please sign in again.');
  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated. Please contact support.');
  }

  return {
    id: user._id.toString(),
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    image: user.image,
    area: user.area,
  };
}

/**
 * Require a valid `Authorization: Bearer <jwt>` header. The user is re-read from the
 * database on every request so role changes and deactivation apply immediately.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  req.user = await resolveUser(req.headers.authorization);
  next();
};

/**
 * For endpoints open to everyone that can do a little more for a signed-in user:
 * attach the user when the token is valid, and carry on as a guest otherwise.
 */
export const optionalAuthenticate: RequestHandler = async (req, _res, next) => {
  if (req.headers.authorization) {
    try {
      req.user = await resolveUser(req.headers.authorization);
    } catch {
      req.user = undefined;
    }
  }
  next();
};

/** Allow only the given roles. Use after `authenticate`. */
export const authorize =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden('You do not have access to this resource');
    }
    next();
  };
