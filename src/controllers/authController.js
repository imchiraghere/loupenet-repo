import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";
import {
  generateAccessToken,
  generateRefreshToken,
  generateEmailVerificationToken,
  generatePasswordResetToken,
  verifyEmailToken,
  verifyPasswordResetToken,
} from "../utils/tokenUtils.js";
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
  sendOTPEmail,
} from "../utils/emailService.js";
import {
  validateEmail,
  validateUsername,
  validatePasswordSimple,
  sanitizeInput,
} from "../utils/validators.js";
import { asyncHandler } from "../middleware/errorHandler.js";

export const signup = asyncHandler(async (req, res, next) => {
  
  const {
    firstName,
    lastName,
    email,
    nickName,
    dob,
    countryCode,
    callingCode,
    phoneNumber,
    location,
    password,
    confirmPassword,
  } = req.body;

  // Validation: required fields from screen
  if (
    !firstName ||
    !email ||
    !password
    // ||
    // !confirmPassword
  ) {
    return next(new AppError("Please provide all required fields", 400));
  }

  if (!validateEmail(email)) {
    return next(new AppError("Invalid email format", 400));
  }

  // compute username from nickName
//   const username = String(nickName).trim().toLowerCase();

//   if (!validateUsername(username)) {
//     return next(
//       new AppError(
//         "Nickname must be 3-30 characters (letters, numbers, _, -)",
//         400
//       )
//     );
//   }

  if (!validatePasswordSimple(password)) {
    return next(new AppError("Password must be at least 6 characters", 400));
  }

  // if (password !== confirmPassword) {
  //   return next(new AppError("Passwords do not match", 400));
  // }

  // Validate DOB (age >= 13)
//   const parsedDob = new Date(dob);
//   if (isNaN(parsedDob.getTime())) {
//     return next(new AppError("Invalid date of birth", 400));
//   }
//   const ageDifMs = Date.now() - parsedDob.getTime();
//   const ageDate = new Date(ageDifMs);
//   const age = Math.abs(ageDate.getUTCFullYear() - 1970);
//   if (age < 13) {
//     return next(
//       new AppError("You must be at least 13 years old to sign up", 400)
//     );
//   }

//   // Normalize phone: remove non-digits and prefix with calling code
//   const sanitizedPhone = String(phoneNumber).replace(/\D/g, "");
//   if (sanitizedPhone.length < 7) {
//     return next(new AppError("Enter valid phone number", 400));
//   }
//   // const phone = `${callingCode.startsWith("+") ? callingCode : `+${callingCode}`}${sanitizedPhone}`;
//   const phone = sanitizedPhone;

  // Check if user already exists (email or username)
  const existingUser = await User.findOne({
    $or: [{ email: email.toLowerCase() }],
  });

  if (existingUser) {
    return next(new AppError("Email already exists", 409));
  }

  // Create user
  const user = await User.create({
    firstName: sanitizeInput(firstName),
    lastName: sanitizeInput(lastName),
    // displayName: sanitizeInput(nickName),
    dob,
    // countryCode: countryCode ? String(countryCode).toUpperCase() : null,
    // callingCode: callingCode ? String(callingCode) : null,
    // phone,
    // location: sanitizeInput(location),
    email: email.toLowerCase(),
    // username,
    password,
  });

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  // const emailVerificationToken = generateEmailVerificationToken(
  //   user._id,
  //   user.email
  // );

  // Save refresh token
  user.refreshTokens.push({ token: refreshToken });
  await user.save();

  // Send verification email
  // try {
  //   // await sendVerificationEmail(user.email, emailVerificationToken);
  //   await sendWelcomeEmail(user?.email, user?.firstName);
  // } catch (error) {
  //   logger.warn("Email sending failed:", error.message);
  // }

  // Set secure cookie
  // res.cookie("refreshToken", refreshToken, {
  //   httpOnly: true,
  //   secure: process.env.NODE_ENV === "production",
  //   sameSite: "strict",
  //   maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  // });

  res.status(201).json({
    success: true,
    message: "User created successfully. Please verify your email.",
    data: {
      user: user?.getPublicProfile(),
      accessToken,
      refreshToken,
    },
  });
});

export const login = asyncHandler(async (req, res, next) => {
    const { email, password } = req?.body;

  // Validation
  if (!email || !password) {
    return next(new AppError("Please provide email and password", 400));
  }
  

  // Find user and select password field
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+password"
  );




  if (!user) {
    return next(new AppError("User not found!", 401));
  }

  if (!user.password) {
    return next(
      new AppError(
        "This account was created using Google/Apple. Please login using social login.",
        400
      )
    );
  }

  // Check password
  const isPasswordMatch = await user.comparePassword(password);

  if (!isPasswordMatch) {
    return next(new AppError("Invalid email or password", 401));
  }
 
    /* 🔴 DELETED ACCOUNT CHECK */
  if (user.isDeleted) {
    return next(
      new AppError(
        "Your account has been deleted. Access is no longer available.",
        403,
      ),
    );
  }

  // Update last login
  user.lastLogin = new Date();

  // Generate tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token
  user.refreshTokens.push({ token: refreshToken });
  await user.save();

  // Set secure cookie
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    data: {
      user: user.getPublicProfile(),
      accessToken,
      refreshToken,
    },
  });
});

export const refreshAccessToken = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return next(new AppError("Refresh token is required", 400));
  }

  const user = await User.findOne({ "refreshTokens.token": refreshToken });

  if (!user) {
    return next(new AppError("Invalid refresh token", 401));
  }

  const accessToken = generateAccessToken(user._id);

  res.status(200).json({
    success: true,
    message: "Token refreshed successfully",
    data: { accessToken },
  });
});

export const verifyEmail = asyncHandler(async (req, res, next) => {
  const { token } = req.body;

  if (!token) {
    return next(new AppError("Email verification token is required", 400));
  }

  const decoded = verifyEmailToken(token);
  const user = await User.findById(decoded.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  user.isVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpiry = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Email verified successfully",
  });
});

export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email || !validateEmail(email)) {
    return next(new AppError("Valid email is required", 400));
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    return next(new AppError("No user found with this email", 404));
  }

  // Generate 4-digit OTP
  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  // Store OTP in user document
  user.passwordResetOTP = otp;
  user.passwordResetOTPExpiry = otpExpiry;
  await user.save();

  try {
    await sendOTPEmail(user.email, otp, user.firstName);
  } catch (error) {
    logger.warn("OTP email sending failed:", error.message);
    return next(new AppError("Failed to send OTP email", 500));
  }

  res.status(200).json({
    success: true,
    message: "OTP sent to your email",
  });
});

export const verifyOTP = asyncHandler(async (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return next(new AppError("Email and OTP are required", 400));
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  if (!user.passwordResetOTP || !user.passwordResetOTPExpiry) {
    return next(
      new AppError("OTP not requested. Please request a new OTP", 400)
    );
  }

  if (user.passwordResetOTPExpiry < new Date()) {
    user.passwordResetOTP = undefined;
    user.passwordResetOTPExpiry = undefined;
    await user.save();
    return next(new AppError("OTP has expired. Request a new one", 400));
  }

  if (user.passwordResetOTP !== String(otp).trim()) {
    return next(new AppError("Invalid OTP", 400));
  }

  // Generate temporary reset token
  const resetToken = generatePasswordResetToken(user._id, user.email);

  // Clear OTP from database
  user.passwordResetOTP = undefined;
  user.passwordResetOTPExpiry = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: "OTP verified successfully",
    data: {
      resetToken, // Use this token for password reset
    },
  });
});

export const resetPassword = asyncHandler(async (req, res, next) => {
  const { token, password, confirmPassword } = req.body;

  if (!token) {
    return next(new AppError("Reset token is required", 400));
  }

  if (!password || !confirmPassword) {
    return next(new AppError("Password and confirmation are required", 400));
  }

  if (!validatePasswordSimple(password)) {
    return next(new AppError("Password must be at least 6 characters", 400));
  }

  if (password !== confirmPassword) {
    return next(new AppError("Passwords do not match", 400));
  }

  const decoded = verifyPasswordResetToken(token);
  const user = await User.findById(decoded.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  user.password = password;
  user.passwordResetOTP = undefined;
  user.passwordResetOTPExpiry = undefined;
  user.refreshTokens = []; // Invalidate all refresh tokens
  await user.save();

  res.status(200).json({
    success: true,
    message: "Password reset successfully",
  });
});

export const logout = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    const user = await User.findById(req.userId);
    user.refreshTokens = user.refreshTokens.filter(
      (rt) => rt.token !== refreshToken
    );
    await user.save();
  }

  res.clearCookie("refreshToken");

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

export const checkUsername = asyncHandler(async (req, res, next) => {
  const { username } = req.body;

  if (!username || !validateUsername(username)) {
    return next(new AppError("Valid username is required", 400));
  }

  const user = await User.findOne({ username: username.toLowerCase() });

  res.status(200).json({
    success: true,
    available: !user,
  });
});

export default {
  signup,
  login,
  refreshAccessToken,
  verifyEmail,
  forgotPassword,
  verifyOTP,
  resetPassword,
  logout,
  checkUsername,
};
