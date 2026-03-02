import mongoose from "mongoose";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import logger from "../utils/logger.js";
import { getIO } from "../socket/io.js";
import { getSocketId } from "../socket/services/onlineUsers.js";

export const followUser = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  console.log("USERR IDD PARMS ::", req?.params, "REQQ USERIDD ::", req.userId);

  if (userId === req.userId.toString()) {
    return next(new AppError("You cannot follow yourself", 400));
  }

  const targetUser = await User.findById(userId);
  const currentUser = await User.findById(req.userId);

  if (!targetUser || !currentUser) {
    return next(new AppError("User not found", 404));
  }

  // Check if already following
  if (currentUser.following.includes(userId)) {
    return next(new AppError("Already following this user", 400));
  }

  // Add to following/followers
  currentUser.following.push(userId);
  targetUser.followers.push(req.userId);

  currentUser.stats.followingCount = currentUser.following.length;
  targetUser.stats.followersCount = targetUser.followers.length;

  await currentUser.save();
  await targetUser.save();

  // Create notification
  const notification = await Notification.create({
    recipient: userId,
    actor: req.userId,
    type: "follow",
    relatedModel: "User",
    relatedId: req.userId,
    message: `${currentUser.username} started following you`,
  });

  // Emit socket event for real-time notification
//   const io = getIO();
//   if (io) {
//     io.to(userId).emit("notification:received", {
//       type: "follow",
//       actor: {
//         _id: currentUser._id,
//         username: currentUser.username,
//         avatar: currentUser.avatar,
//         firstName: currentUser.firstName,
//         lastName: currentUser.lastName,
//       },
//       message: `${currentUser.username} started following you`,
//       notificationId: notification._id,
//       createdAt: notification.createdAt,
//     });

//     io.emit("user:followed", {
//       follower: {
//         _id: currentUser._id,
//         username: currentUser.username,
//         avatar: currentUser.avatar,
//         firstName: currentUser.firstName,
//         lastName: currentUser.lastName,
//         name: `${currentUser.firstName} ${currentUser.lastName}`,
//       },
//       following: userId,
//     });
//   }

 const io = getIO();
  const socketIds = getSocketId(userId);

  if (io && socketIds?.size > 0) {
    const socketId = socketIds.values().next().value; // ✅ get first socket id

    io.to(socketId).emit("user:followed", {
      follower: {
        _id: currentUser?._id,
        username: currentUser?.username,
        avatar: currentUser?.avatar,
        firstName: currentUser?.firstName,
        lastName: currentUser?.lastName,
        name: `${currentUser?.firstName} ${currentUser?.lastName}`,
      },
      following: userId,
    });
  }

  res.status(200).json({
    success: true,
    message: "User followed successfully",
  });
});

export const unfollowUser = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  const targetUser = await User.findById(userId);
  const currentUser = await User.findById(req.userId);

  if (!targetUser || !currentUser) {
    return next(new AppError("User not found", 404));
  }

  // Remove from following/followers
  currentUser.following = currentUser.following.filter(
    (id) => !id.equals(userId),
  );
  targetUser.followers = targetUser.followers.filter(
    (id) => !id.equals(req.userId),
  );

  currentUser.stats.followingCount = currentUser.following.length;
  targetUser.stats.followersCount = targetUser.followers.length;

  await currentUser.save();
  await targetUser.save();
  // Create notification for unfollow
  // const notification = await Notification.create({
  //   recipient: userId,
  //   actor: req.userId,
  //   type: "follow",
  //   relatedModel: "User",
  //   relatedId: req.userId,
  //   message: `${currentUser.username} unfollowed you`,
  // });

  // // Emit socket event for real-time update
  // const io = getIO();
  // if (io) {
  //   io.to(userId).emit("notification:received", {
  //     type: "follow",
  //     actor: {
  //       _id: currentUser._id,
  //       username: currentUser.username,
  //       avatar: currentUser.avatar,
  //       firstName: currentUser.firstName,
  //       lastName: currentUser.lastName,
  //     },
  //     message: `${currentUser.username} unfollowed you`,
  //     notificationId: notification._id,
  //     createdAt: notification.createdAt,
  //   });

  //   io.emit("user:unfollowed", {
  //     follower: {
  //       _id: currentUser._id,
  //       username: currentUser.username,
  //       avatar: currentUser.avatar,
  //     },
  //     unfollowing: userId,
  //   });
  // }
  res.status(200).json({
    success: true,
    message: "User unfollowed successfully",
  });
});

/**
 * Remove a follower (current user removes them from followers list)
 */
export const removeFollower = asyncHandler(async (req, res, next) => {
  const { userId } = req.params; // The follower to be removed

  const currentUser = await User.findById(req.userId);
  const followerUser = await User.findById(userId);

  if (!currentUser || !followerUser) {
    return next(new AppError("User not found", 404));
  }

  if (userId === req.userId.toString()) {
    return next(new AppError("You cannot remove yourself", 400));
  }

  // Remove from followers/following
  currentUser.followers = currentUser.followers.filter(
    (id) => !id.equals(userId),
  );
  followerUser.following = followerUser.following.filter(
    (id) => !id.equals(req.userId),
  );

  currentUser.stats.followersCount = currentUser.followers.length;
  followerUser.stats.followingCount = followerUser.following.length;

  await currentUser.save();
  await followerUser.save();

  // Create notification for removed follower
  // const notification = await Notification.create({
  //   recipient: userId,
  //   actor: req.userId,
  //   type: "follow",
  //   relatedModel: "User",
  //   relatedId: req.userId,
  //   message: `${currentUser.username} removed you from their followers`,
  // });

  // Emit socket events
  // const io = getIO();
  // if (io) {
  //   io.to(userId).emit("notification:received", {
  //     type: "follow",
  //     actor: {
  //       _id: currentUser._id,
  //       username: currentUser.username,
  //       avatar: currentUser.avatar,
  //       firstName: currentUser.firstName,
  //       lastName: currentUser.lastName,
  //     },
  //     message: `${currentUser.username} removed you from their followers`,
  //     notificationId: notification._id,
  //     createdAt: notification.createdAt,
  //   });

  //   io.emit("follower:removed", {
  //     removedBy: currentUser._id,
  //     removed: userId,
  //     username: followerUser.username,
  //   });
  // }

  res.status(200).json({
    success: true,
    message: "Follower removed successfully",
  });
});

export const getFollowers = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const user = await User.findById(userId).populate(
    "followers",
    "username avatar firstName lastName",
  );

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Filter out blocked users if authenticated
  let filteredFollowers = user.followers;
  if (req.userId) {
    const currentUser = await User.findById(req.userId)
      .select("blockList")
      .lean();
    const blockedUsers =
      currentUser?.blockList?.map((id) => id.toString()) || [];

    filteredFollowers = user.followers.filter(
      (follower) => !blockedUsers.includes(follower._id.toString()),
    );
  }

  const skip = (page - 1) * limit;
  const followers = filteredFollowers.slice(skip, skip + parseInt(limit));

  res.status(200).json({
    success: true,
    data: {
      followers: followers?.map((u) => u.getPublicProfile()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: filteredFollowers.length,
      },
    },
  });
});

export const getFollowing = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const user = await User.findById(userId).populate(
    "following",
    "username avatar firstName lastName",
  );

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Filter out blocked users if authenticated
  let filteredFollowing = user.following;
  if (req.userId) {
    const currentUser = await User.findById(req.userId)
      .select("blockList")
      .lean();
    const blockedUsers =
      currentUser?.blockList?.map((id) => id.toString()) || [];

    filteredFollowing = user.following.filter(
      (followedUser) => !blockedUsers.includes(followedUser._id.toString()),
    );
  }

  const skip = (page - 1) * limit;
  const following = filteredFollowing.slice(skip, skip + parseInt(limit));

  res.status(200).json({
    success: true,
    data: {
      following: following?.map((u) => u.getPublicProfile()),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: filteredFollowing.length,
      },
    },
  });
});

// export const blockUser = asyncHandler(async (req, res, next) => {
//   console.log("REQQ PARAMSS ::", req?.params);
//   console.log("REQQ USER IDD ::", req?.userId);

//   const { userId } = req?.params;
//   const targetId = new mongoose.Types.ObjectId(userId);
//   const currentUserId = new mongoose.Types.ObjectId(req.userId);

//   if (userId === req.userId.toString()) {
//     return next(new AppError("You cannot block yourself", 400));
//   }

//   const currentUser = await User.findById(req.userId);
//   const targetUser = await User.findById(userId);

//   if (!currentUser) {
//     return next(new AppError("User not found", 404));
//   }

//   if (!targetUser) {
//     return next(new AppError("Target user not found", 404));
//   }

//   if (currentUser.blockList.some((id) => id.equals(targetId))) {
//     return next(new AppError("User already blocked", 400));
//   }

//   // Add target to block list
//   currentUser.blockList.push(targetId);

//   // Mutual unfollow - remove target from currentUser's following/followers
//   currentUser.following = currentUser.following.filter(
//     (id) => !id.equals(targetId),
//   );
//   currentUser.followers = currentUser.followers.filter(
//     (id) => !id.equals(targetId),
//   );

//   // Mutual unfollow - remove currentUser from target's following/followers
//   targetUser.following = targetUser.following.filter(
//     (id) => !id.equals(currentUserId),
//   );
//   targetUser.followers = targetUser.followers.filter(
//     (id) => !id.equals(currentUserId),
//   );

//   // Update stats for both users
//   currentUser.stats.followingCount = currentUser.following.length;
//   currentUser.stats.followersCount = currentUser.followers.length;
//   targetUser.stats.followingCount = targetUser.following.length;
//   targetUser.stats.followersCount = targetUser.followers.length;

//   // Use transaction for atomic updates
//   const session = await mongoose.startSession();
//   session.startTransaction();
//   try {
//     await currentUser.save({ session });
//     await targetUser.save({ session });
//     await session.commitTransaction();
//   } catch (error) {
//     await session.abortTransaction();
//     throw error;
//   } finally {
//     session.endSession();
//   }

//   res.status(200).json({
//     success: true,
//     message: "User blocked successfully",
//   });
// });

export const blockUser = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;
  const currentUserId = req.userId;

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return next(new AppError("Invalid user id", 400));
  }

  if (userId === currentUserId.toString()) {
    return next(new AppError("You cannot block yourself", 400));
  }

  const targetId = new mongoose.Types.ObjectId(userId);

  // ðŸ”¹ Update current user
  const currentUser = await User.findByIdAndUpdate(
    currentUserId,
    {
      $addToSet: { blockList: targetId },
      $pull: {
        following: targetId,
        followers: targetId,
      },
    },
    { new: true },
  );

  if (!currentUser) {
    return next(new AppError("User not found", 404));
  }

  // ðŸ”¹ Update target user
  const targetUser = await User.findByIdAndUpdate(
    targetId,
    {
      $pull: {
        following: currentUserId,
        followers: currentUserId,
      },
    },
    { new: true },
  );

  if (!targetUser) {
    return next(new AppError("Target user not found", 404));
  }

  // ðŸ”¹ Update stats explicitly (NO pipeline)
  await User.findByIdAndUpdate(currentUserId, {
    $set: {
      "stats.followingCount": currentUser.following.length,
      "stats.followersCount": currentUser.followers.length,
    },
  });

  await User.findByIdAndUpdate(targetId, {
    $set: {
      "stats.followingCount": targetUser.following.length,
      "stats.followersCount": targetUser.followers.length,
    },
  });

  return res.status(200).json({
    success: true,
    message: "User blocked successfully",
  });
});

export const unblockUser = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  const user = await User.findById(req.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  user.blockList = user.blockList?.filter(
    (id) => !id.equals(userId)
  );

  await user.save();

  res.status(200).json({
    success: true,
    message: "User unblocked successfully",
  });
});

export const getBlockList = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.userId).populate(
    "blockList",
    "username avatar firstName lastName",
  );

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(200).json({
    success: true,
    data: { blockList: user.blockList },
  });
});

export const muteUser = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  if (userId === req.userId.toString()) {
    return next(new AppError("You cannot mute yourself", 400));
  }

  const user = await User.findById(req.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  if (user.muteList.some((id) => id.equals(userId))) {
    return next(new AppError("User already muted", 400));
  }

  user.muteList.push(userId);
  await user.save();

  // // Create notification for mute/restrict action
  // const notification = await Notification.create({
  //   recipient: userId,
  //   actor: req.userId,
  //   type: "follow",
  //   relatedModel: "User",
  //   relatedId: req.userId,
  //   message: `${user.username} restricted you`,
  // });

  // const io = getIO();
  // if (io) {
  //   io.to(userId).emit("notification:received", {
  //     type: "follow",
  //     actor: {
  //       _id: user._id,
  //       username: user.username,
  //       avatar: user.avatar,
  //       firstName: user.firstName,
  //       lastName: user.lastName,
  //     },
  //     message: `${user.username} restricted you`,
  //     notificationId: notification._id,
  //     createdAt: notification.createdAt,
  //   });

  //   io.emit("user:muted", {
  //     muter: {
  //       _id: user._id,
  //       username: user.username,
  //     },
  //     muted: userId,
  //   });
  // }

  res.status(200).json({
    success: true,
    message: "User muted successfully",
  });
});

export const unmuteUser = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  const user = await User.findById(req.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  user.muteList = user.muteList.filter((id) => !id.equals(userId));
  await user.save();

  res.status(200).json({
    success: true,
    message: "User unmuted successfully",
  });
});

export const getMuteList = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.userId).populate(
    "muteList",
    "username avatar firstName lastName",
  );

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(200).json({
    success: true,
    data: { muteList: user.muteList },
  });
});

export default {
  followUser,
  unfollowUser,
  removeFollower,
  getFollowers,
  getFollowing,
  blockUser,
  unblockUser,
  getBlockList,
  muteUser,
  unmuteUser,
  getMuteList,
};
