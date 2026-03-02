import rateLimit from "express-rate-limit";
import config from "../config/config.js";

export const globalLimiter = rateLimit({
  windowMs: config.rateLimiting.windowMs,
  max: config.rateLimiting.maxRequests,
  message: "Too many requests from this IP, please try again later.",
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 5 requests per window
  message: "Too many login attempts, please try again later.",
  skipSuccessfulRequests: true,
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50, // 50 uploads per hour
  message: "Too many uploads, please try again later.",
});

export const postLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30, // 30 posts per hour
  message: "Too many posts, please try again later.",
});

export const commentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 100, // 100 comments per hour
  message: "Too many comments, please try again later.",
});

export default {
  globalLimiter,
  authLimiter,
  uploadLimiter,
  postLimiter,
  commentLimiter,
};
