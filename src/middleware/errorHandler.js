import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";

export const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.message = err.message || "Internal Server Error";

  // Wrong MongoDB ID error
  if (err.name === "CastError") {
    const message = `Resource not found. Invalid: ${err.path}`;
    err = new AppError(message, 400);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const key = Object.keys(err.keyValue)[0];
    const message = `${key.charAt(0).toUpperCase() + key.slice(1)} already exists`;
    err = new AppError(message, 400);
  }

  // Wrong JWT error
  if (err.name === "JsonWebTokenError") {
    const message = "Invalid token";
    err = new AppError(message, 401);
  }

  // JWT expire error
  if (err.name === "TokenExpiredError") {
    const message = "Token expired";
    err = new AppError(message, 401);
  }

  logger.error(`[${err.statusCode}] ${err.message}`, err.details || "");

  res.status(err.statusCode).json({
    success: false,
    message: err.message,
    ...(process.env.NODE_ENV === "development" && { error: err }),
  });
};

// export const asyncHandler = (fn) => (req, res, next) => {
//   console.log("Next :", next);
//   Promise.resolve(fn(req, res, next)).catch((err) => next(err));
// };

export const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
