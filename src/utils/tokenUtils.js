import jwt from "jsonwebtoken";
import config from "../config/config.js";
import AppError from "./AppError.js";

export const generateAccessToken = (userId) => {
  return jwt.sign({ userId }, config.jwt.accessSecret, {
    expiresIn: config.jwt.accessExpiry,
  });
};

export const generateRefreshToken = (userId) => {
  return jwt.sign({ userId }, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiry,
  });
};

export const generateEmailVerificationToken = (userId, email) => {
  return jwt.sign({ userId, email }, config.jwt.emailVerifySecret, {
    expiresIn: "24h",
  });
};

export const generatePasswordResetToken = (userId, email) => {
  return jwt.sign({ userId, email }, config.jwt.resetPasswordSecret, {
    expiresIn: "1h",
  });
};

export const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.accessSecret);
  } catch (error) {
    throw new AppError("Invalid or expired access token", 401);
  }
};

export const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.refreshSecret);
  } catch (error) {
    throw new AppError("Invalid or expired refresh token", 401);
  }
};

export const verifyEmailToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.emailVerifySecret);
  } catch (error) {
    throw new AppError("Invalid or expired email verification token", 401);
  }
};

export const verifyPasswordResetToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.resetPasswordSecret);
  } catch (error) {
    throw new AppError("Invalid or expired password reset token", 401);
  }
};

export default {
  generateAccessToken,
  generateRefreshToken,
  generateEmailVerificationToken,
  generatePasswordResetToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyEmailToken,
  verifyPasswordResetToken,
};
