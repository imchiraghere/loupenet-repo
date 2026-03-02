import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import logger from "../utils/logger.js";
import {
  uploadToS3,
  generateThumbnail,
  deleteFromS3,
} from "../utils/s3Upload.js";
import {
  sanitizeInput,
  validateEmail,
  validatePhoneNumber,
} from "../utils/validators.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { uploadFile } from "../utils/uploadService.js";

export const getCurrentUser = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.userId)
    .populate("followers", "username avatar")
    .populate("following", "username avatar")
    .populate("mainGroup", "name groupAvatar");

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(200).json({
    success: true,
    data: { user: user.getPublicProfile() },
  });
});

export const updateProfileSetup = asyncHandler(async (req, res, next) => {
  // console.log("REQQ BODYY ::", req?.body);
  // console.log("REQQ BODYY FILEE ::", req?.file);
  // console.log("REQQ BODYY FILESS ::", req?.files);
  const { creativePersona, designMilestone, purpose, bio } = req.body;

  const user = await User.findById(req.userId);
  if (!user) return next(new AppError("User not found", 404));

  if (creativePersona) user.profileSetup.creativePersona = creativePersona;
  if (designMilestone) user.profileSetup.designMilestone = designMilestone;
  if (purpose) user.profileSetup.purpose = purpose;
  if (bio) user.bio = sanitizeInput(bio); // Add bio handling

  // Handle optional file upload
  if (req.file) {
    const avatarUrl = await uploadFile({
      file: req.file,
      userId: req.userId,
      type: "avatar",
    });

    // user.avatar = avatarUrl; // set relative path

    user.avatar = {
      url: avatarUrl?.url,
      thumbnail: avatarUrl?.thumbnail,
      mediaType: req.file.mimetype.startsWith("video") ? "video" : "image",
      duration: avatarUrl?.duration,
      size: req.file.size,
      mimeType: req.file.mimetype,
    };

    user.profileSetup.isCompleted = true;
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile setup updated",
    data: user.profileSetup,
  });
});

export const uploadProfilePhoto = asyncHandler(async (req, res, next) => {
  if (!req.file) return next(new AppError("No file uploaded", 400));

  const user = await User.findById(req.userId);
  if (!user) return next(new AppError("User not found", 404));

  const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.path
    .replace(process.cwd() + "/src/uploads/", "")
    .replace(/\\/g, "/")}`;

  user.avatar = fileUrl;
  user.profileSetup.isCompleted = true;

  await user.save();

  res.json({
    success: true,
    message: "Avatar uploaded successfully",
    avatar: fileUrl,
  });
});

export const setSkills = asyncHandler(async (req, res) => {
  try {
    const userId = req?.userId;
    const { skills } = req.body; // array of strings

    if (!Array.isArray(skills))
      return res.status(400).json({ message: "Skills must be an array" });

    const user = await User.findById(userId);
    user.skills = skills.map((name) => ({ name: sanitizeInput(name) }));
    await user.save();

    res.status(200).json({
      success: true,
      message: "Skills updated successfully",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export const setWorkExperiences = asyncHandler(async (req, res) => {
  try {
    const userId = req?.userId;
    const { workExperiences } = req.body; // array of objects

    if (!Array.isArray(workExperiences))
      return res
        .status(400)
        .json({ message: "Work experiences must be an array" });

    const user = await User.findById(userId);
    user.workExperience = workExperiences.map((we) => ({
      title: sanitizeInput(we.title),
      company: sanitizeInput(we.company),
      description: sanitizeInput(we.description || ""),
      startYear: we.startYear,
      endYear: we.endYear,
    }));
    await user.save();

    res.status(200).json({
      success: true,
      message: "Work experiences updated successfully",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export const updateProfile = asyncHandler(async (req, res, next) => {
  // console.log("REQQ BODYY :;", req?.body);
  // console.log("REQQ BODYY FILEE ::", req?.file);
  // console.log("REQQ BODYY FILESS ::", req?.files);

  const {
    firstName,
    lastName,
    email,
    bio,
    displayName,
    dob,
    location,
    countryCode,
    callingCode,
    phone,
  } = req.body;

  const user = await User.findById(req.userId);
  if (!user) {
    return next(new AppError("User not found", 404));
  }

  if (firstName) user.firstName = sanitizeInput(firstName);
  if (lastName) user.lastName = sanitizeInput(lastName);
  if (email) user.email = sanitizeInput(email);
  if (bio) user.bio = sanitizeInput(bio);
  if (displayName) user.displayName = sanitizeInput(displayName);
  if (dob) user.dob = sanitizeInput(dob);
  if (countryCode) user.countryCode = sanitizeInput(countryCode);
  if (callingCode) user.callingCode = sanitizeInput(callingCode);
  if (location) user.location = sanitizeInput(location);
  if (phone) {
    if (!validatePhoneNumber(phone)) {
      return next(new AppError("Invalid phone number", 400));
    }
    user.phone = phone;
  }

  if (req?.file) {
    const avatarUrl = await uploadFile({
      file: req?.file,
      userId: req?.userId,
      type: "avatar",
    });

    // user.avatar = avatarUrl; // set relative path

    user.avatar = {
      url: avatarUrl?.url,
      thumbnail: avatarUrl?.thumbnail,
      mediaType: req.file.mimetype.startsWith("video") ? "video" : "image",
      duration: avatarUrl?.duration,
      size: req?.file?.size,
      mimeType: req?.file?.mimetype,
    };
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: { user: user.getPublicProfile() },
  });
});

export const uploadAvatar = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError("No file provided", 400));
  }

  const user = await User.findById(req.userId);
  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Delete old avatar if exists
  if (user.avatar) {
    try {
      await deleteFromS3(user.avatar);
    } catch (error) {
      logger.warn("Failed to delete old avatar:", error.message);
    }
  }

  // Generate thumbnail
  const thumbnail = await generateThumbnail(req.file.buffer, 200, 200);

  // Create new file object
  const avatarFile = {
    buffer: thumbnail,
    originalname: `avatar-${req.userId}-${Date.now()}.png`,
    mimetype: "image/png",
  };

  // Upload to S3
  const avatarUrl = await uploadToS3(avatarFile, "avatars");

  user.avatar = avatarUrl;
  await user.save();

  res.status(200).json({
    success: true,
    message: "Avatar uploaded successfully",
    data: { avatar: avatarUrl },
  });
});

export const getProfile = asyncHandler(async (req, res, next) => {
  const { username } = req.params;

  const user = await User.findOne({ username: username.toLowerCase() })
    .populate("followers", "username avatar")
    .populate("following", "username avatar");

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Check if either user has blocked the other
  if (req.userId) {
    const currentUser = await User.findById(req.userId).select("blockList").lean();

    const isBlocked =
      user?.blockList?.some((id) => id.equals(req.userId)) ||
      currentUser?.blockList?.some((id) => id.equals(user._id));

    if (isBlocked) {
      return res.status(200).json({
        success: true,
        data: {
          unavailable: true,
          message: "User unavailable",
        },
      });
    }
  }

  // Check if current user follows this user
  let isFollowing = false;
  if (req.userId) {
    isFollowing = user.followers.some((follower) =>
      follower._id.equals(req.userId)
    );
  }

  res.status(200).json({
    success: true,
    data: {
      user: user.getPublicProfile(),
      isFollowing,
      followersCount: user.followers.length,
      followingCount: user.following.length,
    },
  });
});

export const getProfileById = asyncHandler(async (req, res, next) => {
  console.log("REQQ BODYYY ::", req?.body);
  console.log("REQQ PARAMSS ::", req?.params);
  const { userId } = req?.params;

  const user = await User.findById(userId)
    .populate("followers", "username avatar")
    .populate("following", "username avatar")
    .populate("mainGroup", "name groupAvatar");

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Check if either user has blocked the other
  if (req.userId) {
    const currentUser = await User.findById(req.userId).select("blockList").lean();

    const isBlocked =
      user?.blockList?.some((id) => id.equals(req.userId)) ||
      currentUser?.blockList?.some((id) => id.equals(userId));

    if (isBlocked) {
      return res.status(200).json({
        success: true,
        data: {
          unavailable: true,
          message: "User unavailable",
        },
      });
    }
  }

  let isFollowing = false;
  if (req.userId) {
    isFollowing = user.followers.some((follower) =>
      follower._id.equals(req.userId)
    );
  }

  res.status(200).json({
    success: true,
    data: {
      user: user.getPublicProfile(),
      isFollowing,
      followersCount: user?.followers?.length,
      followingCount: user?.following?.length,
      followers: user?.followers,
      following: user?.following,
    },
  });
});

export const updatePrivacy = asyncHandler(async (req, res, next) => {
  const { isPrivate, preferences } = req.body;

  const user = await User.findById(req.userId);
  if (!user) {
    return next(new AppError("User not found", 404));
  }

  if (isPrivate !== undefined) {
    user.isPrivate = isPrivate;
  }

  if (preferences) {
    user.preferences = { ...user.preferences, ...preferences };
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Privacy settings updated successfully",
    data: { user: user.getPublicProfile() },
  });
});

// export const searchUsers = asyncHandler(async (req, res, next) => {
//   const { query, limit = 10, openToWork } = req.query;

//   if (!query || query.length < 1) {
//     return next(new AppError("Search query is required", 400));
//   }

//   // Fetch current user's blockList to exclude blocked users
//   let blockedUsers = [];
//   if (req.userId) {
//     const user = await User.findById(req.userId).select("blockList").lean();
//     blockedUsers = user?.blockList || [];
//   }

//   // Escape regex special characters to prevent ReDoS attacks
//   const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

//   // Build the search query
//   const searchQuery = {
//     $or: [
//       { username: { $regex: escapedQuery, $options: "i" } },
//       { firstName: { $regex: escapedQuery, $options: "i" } },
//       { lastName: { $regex: escapedQuery, $options: "i" } },
//       { email: { $regex: escapedQuery, $options: "i" } },
//     ],
//   };

//   // Exclude blocked users from search results
//   if (blockedUsers.length > 0) {
//     searchQuery._id = { $nin: blockedUsers };
//   }

//   // Add openToWork filter if specified
//   if (openToWork === "true") {
//     searchQuery.isOpenforWork = true;
//   }

//   const users = await User.find(searchQuery)
//     .select("username firstName lastName avatar email isOpenforWork mainGroup")
//     .populate("mainGroup", "name groupAvatar")
//     .limit(parseInt(limit));

//   res.status(200).json({
//     success: true,
//     data: {
//       users: users?.map((u) => u.getPublicProfile()),
//     },
//   });
// });

export const searchUsers = asyncHandler(async (req, res, next) => {
  const {
    query = "",
    limit = 5,
    openToWork,
    excludeOpenToWork,
  } = req.query;

  let blockedUsers = [];

  if (req.userId) {
    const user = await User.findById(req.userId)
      .select("blockList")
      .lean();

    blockedUsers = user?.blockList || [];
  }

  const searchQuery = {
    isDeleted: false, // ✅ IMPORTANT
    _id: { $nin: blockedUsers },
  };

  // search text filter
  if (query.trim().length > 0) {
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    searchQuery.$or = [
      { username: { $regex: escapedQuery, $options: "i" } },
      { firstName: { $regex: escapedQuery, $options: "i" } },
      { lastName: { $regex: escapedQuery, $options: "i" } },
      { email: { $regex: escapedQuery, $options: "i" } },
    ];
  }

 
  // Add openToWork filter if specified
  if (openToWork === "true") {
    searchQuery.isAvailable = true;
  }
  
    // exclude open to work filter (for new users list)
  if (excludeOpenToWork === "true") {
     searchQuery.isAvailable = false;
  }

  const users = await User.find(searchQuery)
    .select("username firstName lastName avatar email isAvailable mainGroup")
    .populate("mainGroup", "name groupAvatar")
    .limit(parseInt(limit));

  res.json({
    success: true,
    data: {
      users: users.map((u) => u.getPublicProfile()),
    },
  });
});


export const updateSubscription = asyncHandler(async (req, res, next) => {
  const { isActive, productId, entitlementId, expiresAt, revenuecatId } = req.body;

  const user = await User.findById(req.userId);
  if (!user) return next(new AppError("User not found", 404));

  user.subscription = {
    isActive: isActive || false,
    productId: productId || null,
    entitlementId: entitlementId || null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    revenuecatId: revenuecatId || null,
  };

  await user.save();

  res.status(200).json({
    success: true,
    message: "Subscription updated successfully",
    data: { subscription: user.subscription },
  });
});


export const deleteAccount = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.userId);
  if (!user) {
    return next(new AppError("User not found", 404));
  }

  user.isDeleted = true;
  user.deletedAt = new Date();
  await user.save();

  res.status(200).json({
    success: true,
    message:
      "Account scheduled for deletion. Your data will be permanently removed within 30 days.",
  });
});

export default {
  updateProfile,
  uploadAvatar,
  getProfile,
  getProfileById,
  updatePrivacy,
  searchUsers,
  getCurrentUser,
  updateSubscription,
  deleteAccount
};
