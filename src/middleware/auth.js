import AppError from "../utils/AppError.js";
import { verifyAccessToken } from "../utils/tokenUtils.js";
import User from "../models/User.js";
import logger from "../utils/logger.js";
import Admin from "../models/Admin.js";

// Simple in-memory cache to avoid DB query on every request
// TTL: 60 seconds - balances freshness with performance
const userCache = new Map();
const USER_CACHE_TTL = 60000; // 1 minute

const getCachedUser = async (userId) => {
  const cached = userCache.get(userId.toString());
  if (cached && Date.now() - cached.timestamp < USER_CACHE_TTL) {
    return cached.user;
  }

  // Fetch from DB with lean() for faster query
  const user = await User.findById(userId)
    .select('_id username isBlocked')
    .lean();

  if (user) {
    userCache.set(userId.toString(), { user, timestamp: Date.now() });
    // Cleanup old entries periodically (every 100 cache sets)
    if (userCache.size > 1000) {
      const now = Date.now();
      for (const [key, value] of userCache) {
        if (now - value.timestamp > USER_CACHE_TTL) {
          userCache.delete(key);
        }
      }
    }
  }

  return user;
};

// Clear user from cache (call when user is updated/blocked)
export const invalidateUserCache = (userId) => {
  userCache.delete(userId.toString());
};

export const protect = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return next(new AppError("No token provided", 401));
    }

    const decoded = verifyAccessToken(token);
    const user = await getCachedUser(decoded.userId);

    if (!user) {
      return next(new AppError("User not found", 401));
    }

    if (user.isBlocked) {
      return next(new AppError("User is blocked", 403));
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    logger.error("Auth Middleware Error:", error.message);
    next(new AppError(error.message, 401));
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (token) {
      const decoded = verifyAccessToken(token);
      const user = await getCachedUser(decoded.userId);
      if (user && !user.isBlocked) {
        req.user = user;
        req.userId = user._id;
      }
    }
    next();
  } catch (error) {
    // Silent fail for optional auth
    next();
  }
};

export const verifyAdmin = async (req, res, next) => {
  try {
    // Use access token from Authorization header (consistent with user auth)
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return next(new AppError("No token provided", 401));
    }

    const decoded = verifyAccessToken(token);
    const admin = await Admin.findById(decoded.userId);

    if (!admin) {
      return next(new AppError("Admin not found", 401));
    }

    if (admin.isBlocked) {
      return next(new AppError("Admin is blocked", 403));
    }

    req.user = admin;
    req.userId = admin._id;
    next();
  } catch (error) {
    logger.error("Auth Middleware Error:", error.message);
    next(new AppError(error.message, 401));
  }
};

export default { protect, optionalAuth, verifyAdmin };
