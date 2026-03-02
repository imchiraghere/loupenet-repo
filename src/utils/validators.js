import xss from "xss";
import config from "../config/config.js";

export const sanitizeInput = (input) => {
  if (typeof input !== "string") return input;
  return xss(input.trim(), {
    whiteList: {},
    stripIgnoredTag: true,
  });
};

export const sanitizeObject = (obj) => {
  const sanitized = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      sanitized[key] = sanitizeInput(obj[key]);
    }
  }
  return sanitized;
};

export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validateUsername = (username) => {
  const usernameRegex = /^[a-zA-Z0-9_-]{3,30}$/;
  return usernameRegex.test(username);
};

/**
 * Validate password with complexity requirements
 * @param {string} password - The password to validate
 * @returns {{ valid: boolean, errors: string[] }} Validation result with specific errors
 */
export const validatePassword = (password) => {
  const errors = [];

  if (!password) {
    return { valid: false, errors: ["Password is required"] };
  }

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters long");
  }

  if (password.length > 128) {
    errors.push("Password must be less than 128 characters");
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Simple password validation (legacy - for backward compatibility)
 * @param {string} password
 * @returns {boolean}
 */
export const validatePasswordSimple = (password) => {
  return password && password.length >= 6;
};

export const validatePhoneNumber = (phone) => {
  const phoneRegex = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;
  return phoneRegex.test(phone);
};

/**
 * Validate and sanitize pagination parameters
 * Prevents DOS attacks by limiting page size and ensuring valid integers
 * @param {object} query - Request query object with page and limit
 * @returns {{ page: number, limit: number, skip: number }} Validated pagination params
 */
export const validatePagination = (query) => {
  const defaultPageSize = config.pagination?.defaultPageSize || 20;
  const maxPageSize = config.pagination?.maxPageSize || 100;

  // Parse and validate page number
  let page = parseInt(query.page, 10);
  if (isNaN(page) || page < 1) {
    page = 1;
  }

  // Parse and validate limit with maximum cap to prevent DOS
  let limit = parseInt(query.limit, 10);
  if (isNaN(limit) || limit < 1) {
    limit = defaultPageSize;
  }
  if (limit > maxPageSize) {
    limit = maxPageSize;
  }

  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * Validate content length to prevent excessively large payloads
 * @param {string} content - The content to validate
 * @param {number} maxLength - Maximum allowed length (default: 10000)
 * @returns {{ valid: boolean, error?: string }}
 */
export const validateContentLength = (content, maxLength = 10000) => {
  if (!content) {
    return { valid: true };
  }

  if (typeof content !== "string") {
    return { valid: false, error: "Content must be a string" };
  }

  if (content.length > maxLength) {
    return {
      valid: false,
      error: `Content exceeds maximum length of ${maxLength} characters`,
    };
  }

  return { valid: true };
};

export default {
  sanitizeInput,
  sanitizeObject,
  validateEmail,
  validateUsername,
  validatePassword,
  validatePasswordSimple,
  validatePhoneNumber,
  validatePagination,
  validateContentLength,
};
