import Admin from "../models/Admin.js";
import User from "../models/User.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/tokenUtils.js";
import AppError from "../utils/AppError.js";
import config from "../config/config.js";

export const adminlogin = asyncHandler(async (req, res, next) => {
  const { email, password } = req?.body;

  //   await Admin.create({
  //     name: "Admin",
  //     email: "admin@admin.com",
  //     password: "admin@123",
  //     role: "admin",
  //     permissions: {
  //       manageUsers: true,
  //       manageReports: true,
  //       manageTickets: true,
  //       manageMedia: true,
  //       manageAdmins: true,
  //     },
  //   });

  if (!email || !password) {
    return next(new AppError("Please provide email and password", 400));
  }

  const admin = await Admin.findOne({ email: email.toLowerCase() }).select(
    "+password"
  );

  if (!admin) {
    return next(new AppError("Admin not found!", 401));
  }

  const isPasswordMatch = await admin.comparePassword(password);

  if (!isPasswordMatch) {
    return next(new AppError("Invalid email or password", 401));
  }

  admin.lastLogin = new Date();

  // Generate tokens
  const accessToken = generateAccessToken(admin._id);
  const refreshToken = generateRefreshToken(admin._id);

  await admin.save();

  // Set secure cookie with proper security settings
  const isProduction = !config.app.isDev;
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProduction, // Only send over HTTPS in production
    sameSite: isProduction ? "strict" : "lax", // CSRF protection
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    data: {
      admin: admin.getPublicProfile(),
      //   refreshToken,
      accessToken,
    },
  });
});

export const adminlogOut = asyncHandler(async (req, res, next) => {
  const isProduction = !config.app.isDev;
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "strict" : "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "Logout in successfully.",
  });
});

// GET USERS WITH PAGINATION + SEARCH + FILTER
export const getAllUsers = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    search = "",
    status,
    sort = "newest",
  } = req.query;

  let query = { isDeleted: false };

  if (status) query.status = status;

  if (search) {
    query.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
  }

  let sortOption = { createdAt: -1 };
  if (sort === "oldest") sortOption = { createdAt: 1 };

  const users = await User.find(query)
    .select("-password -refreshTokens -__v -website")
    .skip((page - 1) * limit)
    .limit(Number(limit))
    .sort(sortOption);

  const count = await User.countDocuments(query);

  res.json({
    success: true,
    page: Number(page),
    limit: Number(limit),
    total: count,
    users,
  });
});

// GET SINGLE USER WITH ID
export const getSingleUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }
  res.status(200).json({
    success: true,
    user,
  });
});

// BLOCK / UNBLOCK USER
export const updateUserBlockStatus = asyncHandler(async (req, res) => {
  const { isBlocked } = req.body;

  // Must be explicitly true or false
  if (typeof isBlocked !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "isBlocked must be a boolean (true or false)",
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked },
    { new: true }
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  res.status(200).json({
    success: true,
    message: isBlocked
      ? "User blocked successfully"
      : "User unblocked successfully",
    data: {
      id: user._id,
      isBlocked: user.isBlocked,
    },
  });
});

// ACTIVATE / DEACTIVATE USER
export const toggleActiveUser = asyncHandler(async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) return res.status(404).json({ message: "User not found" });

    user.status = user.status === "inactive" ? "active" : "inactive";
    await user.save();

    res.json({
      success: true,
      message: `User ${user.status}`,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// SOFT DELETE USER
export const updateUserDeleteStatus = asyncHandler(async (req, res) => {
  const { isDeleted } = req.body;

  // validation
  if (typeof isDeleted !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "isDeleted must be a boolean (true or false)",
    });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isDeleted },
    { new: true }
  );

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found",
    });
  }

  res.status(200).json({
    success: true,
    message: isDeleted
      ? "User deleted successfully"
      : "User restored successfully",
    data: {
      id: user._id,
      isDeleted: user.isDeleted,
    },
  });
});

// USER DETAILS
export const getUserDetails = asyncHandler(async (req, res) => {
  try {
    const user = await Admin.findById(req.userId);

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ success: true, user: user?.getPublicProfile() });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// USER STATS
export const userStats = asyncHandler(async (_req, res) => {
  try {
    const active = await User.countDocuments({ status: "active" });
    const inactive = await User.countDocuments({ status: "inactive" });
    const blocked = await User.countDocuments({ status: "blocked" });

    res.json({
      success: true,
      stats: { active, inactive, blocked },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});
