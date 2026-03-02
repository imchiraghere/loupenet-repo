import Post from "../models/Post.js";
import Reel from "../models/Reel.js";
import Comment from "../models/Comment.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import { uploadToS3, generateThumbnail } from "../utils/s3Upload.js";
import { sanitizeInput } from "../utils/validators.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  getCursorPaginationQuery2,
  formatCursorPaginationResponse,
} from "../utils/pagination.js";
import { uploadFile } from "../utils/uploadService.js";
import mongoose from "mongoose";
import { attachFullMediaUrl } from "../services/helper.js";
import { getIO } from "../socket/io.js";

export const createPost = asyncHandler(async (req, res, next) => {
  // console.log("REQQ BODYY :;", req?.body);
  // console.log("REQQ FILE :;", req?.file);
  // console.log("REQQ FILES :;", req?.files);

  const {
    caption,
    location,
    tags,
    type = "posts",
    visibility = "public",
  } = req.body;

  if (!req.files || req.files.length === 0) {
    return next(new AppError("At least one media file is required", 400));
  }

  const media = [];

  for (const file of req.files) {
    // let url = '';
    // let thumbnail = null;

    // if (file.mimetype.startsWith('image/')) {
    //   url = await uploadToS3(file, 'posts/images');
    //   thumbnail = await generateThumbnail(file.buffer, 300, 300);
    //   const thumbFile = {
    //     buffer: thumbnail,
    //     originalname: `thumb-${Date.now()}.png`,
    //     mimetype: 'image/png',
    //   };
    //   thumbnail = await uploadToS3(thumbFile, 'posts/thumbnails');
    // } else if (file.mimetype.startsWith('video/')) {
    //   url = await uploadToS3(file, 'posts/videos');
    //   // For video thumbnail, use first frame (would need FFmpeg in production)
    // }

    const uploadResult = await uploadFile({
      file,
      userId: req.userId,
      type: type, // ðŸ‘ˆ change to reels / stories / videos
    });

    media.push({
      url: uploadResult.url || uploadResult,
      type: file.mimetype.startsWith("image") ? "image" : "video",
      thumbnail: uploadResult.thumbnail || null,
      duration: uploadResult.duration || null,
      altText: caption?.slice(0, 100) || "",
    });

    // media.push({
    //   url,
    //   type: file.mimetype.startsWith("image/") ? "image" : "video",
    //   thumbnail,
    // });
  }

  const post = await Post.create({
    author: req.userId,
    caption: sanitizeInput(caption || ""),
    media,
    location: location ? { name: location } : undefined,
    visibility,
    tags: {
      hashtags: tags ? tags.split(" ").filter((t) => t.startsWith("#")) : [],
    },
  });

  const user = await User.findById(req.userId);
  user.stats.postsCount += 1;
  await user.save();

  const populatedPost = await Post.findById(post._id)
    .populate("author", "username avatar firstName lastName")
    .populate("likes.userId", "username avatar")
    .populate({
      path: "comments",
      populate: { path: "author", select: "username avatar" },
    });

  res.status(201).json({
    success: true,
    message: "Post created successfully",
    data: { post: populatedPost },
  });
});

export const getPost = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;

  const post = await Post.findById(postId)
    .populate("author", "username avatar firstName lastName")
    .populate("likes.userId", "username avatar")
    .populate({
      path: "comments",
      populate: { path: "author", select: "username avatar" },
    });

  if (!post || post.isDeleted) {
    return next(new AppError("Post not found", 404));
  }

  // Increment view count
  post.stats.viewsCount += 1;
  await post.save();

  res.status(200).json({
    success: true,
    data: { post },
  });
});

export const updatePost = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;
  const { caption } = req.body;

  const post = await Post.findById(postId);

  if (!post || post.isDeleted) {
    return next(new AppError("Post not found", 404));
  }

  if (!post.author.equals(req.userId)) {
    return next(new AppError("Not authorized to update this post", 403));
  }

  if (caption !== undefined) {
    post.caption = sanitizeInput(caption);
  }

  await post.save();

  res.status(200).json({
    success: true,
    message: "Post updated successfully",
    data: { post },
  });
});

export const deletePost = asyncHandler(async (req, res, next) => {
  // console.log("REQQ PARSMS ::", req?.params);

  const { postId } = req?.params;

  let post = await Post.findById(postId);

  // Check Reels if post not found in Post
  let isReel = false;
  if (!post) {
    post = await Reel.findById(postId);
    isReel = true;
  }

  if (!post || post.isDeleted) {
    return next(new AppError("Post not found", 404));
  }

  if (!post.author.equals(req.userId)) {
    return next(new AppError("Not authorized to delete this post", 403));
  }

  // Soft delete: mark as deleted instead of removing
  post.isDeleted = true;
  await post.save();

  const user = await User.findById(req.userId);
  if (!isReel) {
    user.stats.postsCount -= 1;
  }
  await user.save();

  res.status(200).json({
    success: true,
    message: "Post deleted successfully",
  });
});

// export const likePost = asyncHandler(async (req, res, next) => {
//   const { postId } = req.params;

//   let post = await Post.findById(postId);

//   // Check Reels if post not found in Post
//   let isReel = false;
//   if (!post) {
//     post = await Reel.findById(postId);
//     isReel = true;
//   }

//   if (!post || post.isDeleted) {
//     return next(new AppError("Post not found", 404));
//   }

//   const existingLike = post.likes.find((like) =>
//     like.userId.equals(req.userId),
//   );

//   if (existingLike) {
//     return next(new AppError("You have already liked this post", 400));
//   }

//   post.likes.push({ userId: req.userId });
//   post.stats.likesCount += 1;
//   await post.save();

//   // Create notification
//   if (!post.author.equals(req.userId)) {
//     const author = await User.findById(post.author);
//     await Notification.create({
//       recipient: post.author,
//       actor: req.userId,
//       type: "like",
//       relatedModel: isReel ? "Reel" : "Post",
//       relatedId: postId,
//       message: `${author.username} liked your ${isReel ? "reel" : "post"}`,
//     });
//   }

//   // âš¡ SOCKET EMIT
//   const io = getIO();
//   if (io) {
//     io.to(post.author._id.toString()).emit("notification:received", {
//       type: "comment_like",
//       actor: {
//         _id: actor._id,
//         username: actor.username,
//         avatar: actor.avatar,
//         firstName: actor.firstName,
//         lastName: actor.lastName,
//       },
//       message: `${author.username} liked your ${isReel ? "reel" : "post"}`,
//       // notificationId: notification._id,
//       // commentId: comment._id,
//       // createdAt: notification.createdAt,
//     });
//   }

//   res.status(200).json({
//     success: true,
//     message: "Post liked successfully",
//   });
// });

export const likePost = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;

  let post = await Post.findById(postId);
  let author;

  // Check Reels if post not found in Post
  let isReel = false;
  if (!post) {
    post = await Reel.findById(postId);
    isReel = true;
  }

  if (!post || post.isDeleted) {
    return next(new AppError("Post not found", 404));
  }

  const existingLike = post.likes.find((like) =>
    like.userId.equals(req.userId),
  );

  if (existingLike) {
    return next(new AppError("You have already liked this post", 400));
  }

  post.likes.push({ userId: req.userId });
  post.stats.likesCount += 1;
  await post.save();

  // Create notification
  if (!post.author.equals(req.userId)) {
    const author = await User.findById(post.author);
    await Notification.create({
      recipient: post.author,
      actor: req.userId,
      type: "like",
      relatedModel: isReel ? "Reel" : "Post",
      relatedId: postId,
      message: `${author?.firstName} liked your ${isReel ? "reel" : "post"}`,
    });


  // ⚡ SOCKET EMIT
  const io = getIO();
  if (io) {
    io.to(post?.author?._id.toString()).emit("notification:received", {
      type: "comment_like",
      actor: {
        _id: author?._id,
        username: author?.username,
        avatar: author?.avatar,
        firstName: author?.firstName,
        lastName: author?.lastName,
      },
      message: `${author?.firstName} liked your ${isReel ? "reel" : "post"}`,
      // notificationId: notification._id,
      // commentId: comment._id,
      // createdAt: notification.createdAt,
    });
  }
}

  res.status(200).json({
    success: true,
    message: "Post liked successfully",
  });
});

export const unlikePost = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;

  let post = await Post.findById(postId);

  // Check Reels if post not found in Post
  if (!post) {
    post = await Reel.findById(postId);
  }

  if (!post || post.isDeleted) {
    return next(new AppError("Post not found", 404));
  }

  post.likes = post.likes.filter((like) => !like.userId.equals(req.userId));
  post.stats.likesCount = Math.max(0, post.stats.likesCount - 1);
  await post.save();

  res.status(200).json({
    success: true,
    message: "Post unliked successfully",
  });
});

export const savePost = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;

  const post = await Post.findById(postId);

  if (!post || post.isDeleted) {
    return next(new AppError("Post not found", 404));
  }

  const existingSave = post.savedBy.find((save) =>
    save.userId.equals(req.userId),
  );

  if (existingSave) {
    return next(new AppError("Post already saved", 400));
  }

  post.savedBy.push({ userId: req.userId });
  post.stats.savesCount += 1;
  await post.save();

  res.status(200).json({
    success: true,
    message: "Post saved successfully",
  });
});

export const unsavePost = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;

  const post = await Post.findById(postId);

  if (!post || post.isDeleted) {
    return next(new AppError("Post not found", 404));
  }

  post.savedBy = post.savedBy.filter((save) => !save.userId.equals(req.userId));
  post.stats.savesCount = Math.max(0, post.stats.savesCount - 1);
  await post.save();

  res.status(200).json({
    success: true,
    message: "Post unsaved successfully",
  });
});

export const getSavedPosts = asyncHandler(async (req, res, next) => {
  const { cursor } = req.query;

  const cursorQuery = cursor
    ? { _id: { $lt: new mongoose.Types.ObjectId(cursor) } }
    : {};

  const posts = await Post.find({
    "savedBy.userId": req.userId,
    isDeleted: false,
    ...cursorQuery,
  })
    .sort({ _id: -1 })
    .limit(21)
    .populate("likes.userId", "username avatar")
    .populate("author", "username avatar firstName lastName");

  const { items, hasMore, nextCursor } = formatCursorPaginationResponse(
    posts,
    20,
  );

  res.status(200).json({
    success: true,
    data: { posts: items, hasMore, nextCursor },
  });
});

export const getUserPosts = asyncHandler(async (req, res, next) => {
  const { userId } = req?.params;
  const { cursor } = req?.query;

  // console.log("USERR IDD :", req?.params, "||", "CURSORR ::", req?.query);

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid userId",
    });
  }

  const query = { author: userId, isDeleted: false };

  if (cursor) {
    query._id = { $lt: new mongoose.Types.ObjectId(cursor) };
  }

  // const query = { author: userId };
  // if (cursor) {
  //   query._id = { $lt: cursor };
  // }

  const posts = await Post.find(query)
    .sort({ _id: -1 })
    .limit(20)
    .populate("author", "username avatar firstName lastName");

  const normalizedPosts = posts?.map((post) =>
    attachFullMediaUrl(req, post.toObject()),
  );

  const { items, hasMore, nextCursor } = formatCursorPaginationResponse(
    normalizedPosts,
    20,
  );

  res.status(200).json({
    success: true,
    data: { posts: items, hasMore, nextCursor },
  });
});

export const restrictPost = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;
  const { reason } = req?.body;
  // console.log("REQQ BODYY ::", req?.body, "REQQ PARAMS :", req?.params);

  const post = await Post.findById(postId);

  if (!post) {
    return next(new AppError("Post not found", 404));
  }

  if (post.isRestricted) {
    return next(new AppError("Post is already restricted", 400));
  }

  // Mark post as restricted - any user can report/restrict a post
  post.isRestricted = true;
  post.restrictReson = reason;
  await post.save();

  res.status(200).json({
    success: true,
    message: "Post has been reported and restricted successfully",
  });
});

export default {
  createPost,
  getPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  savePost,
  unsavePost,
  getSavedPosts,
  getUserPosts,
  restrictPost,
};
