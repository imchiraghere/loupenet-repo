import Query from "../models/Query.js";
import AppError from "../utils/AppError.js";
import { sanitizeInput } from "../utils/validators.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { sendWaitlistThankYouEmail } from "../utils/emailService.js";
import logger from "../utils/logger.js";

// Submit Query API
export const submitQuery = asyncHandler(async (req, res, next) => {
  const { name, email, phone, foundUs, message } = req.body;

  // if (!name || !phone) {
  //   return next(new AppError("Name & phone number are required!", 400));
  // }

  if (email) {
    const existingActive = await Query.findOne({
      email,
      isDeleted: false,
    });

    if (existingActive) {
      return next(
        new AppError(
          "This email has already submitted a query! Please wait for our response.",
          400
        )
      );
    }
  }

  if (email) {
    const lastQuery = await Query.findOne({ email }).sort({ createdAt: -1 });

    if (lastQuery) {
      const FIVE_MIN = 5 * 60 * 1000;
      const timeGap = Date.now() - new Date(lastQuery.createdAt).getTime();

      if (timeGap < FIVE_MIN) {
        return next(
          new AppError(
            "You are submitting too frequently. Please try again after 5 minutes.",
            429
          )
        );
      }
    }
  }

  const savedQuery = await Query.create({
    name: sanitizeInput(name),
    email: sanitizeInput(email || ""),
    phone: sanitizeInput(phone),
    foundUs: sanitizeInput(foundUs || ""),
    message: sanitizeInput(message || ""),
  });

  try {
    await sendWaitlistThankYouEmail(email, name);
  } catch (error) {
    logger.warn("Email sending failed:", error.message);
  }

  res.status(201).json({
    success: true,
    message: "Query submitted successfully!",
    data: savedQuery,
  });
});

// Get All Queries API
export const getAllQueries = asyncHandler(async (req, res, next) => {
  const queries = await Query.find({ isDeleted: false }).sort({
    createdAt: -1,
  });

  res.status(200).json({
    success: true,
    total: queries.length,
    data: queries,
  });
});

export const deleteQuery = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const query = await Query.findById(id);
  if (!query) {
    return next(new AppError("Query not found", 404));
  }

  if (query.isDeleted) {
    return next(new AppError("Query already deleted", 400));
  }

  query.isDeleted = true;
  await query.save();

  res.status(200).json({
    success: true,
    message: "Query deleted successfully",
  });
});

export default {
  submitQuery,
  getAllQueries,
  deleteQuery,
};
