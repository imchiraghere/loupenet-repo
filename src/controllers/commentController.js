import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import Reel from "../models/Reel.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import { sanitizeInput } from "../utils/validators.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { getIO } from "../socket/io.js";


export const addComment = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;
  const { content, parentCommentId } = req.body;

  if (!content || !sanitizeInput(content).trim()) {
    return next(new AppError("Comment content is required", 400));
  }

  let post = await Post.findById(postId);

  // Check Reels if post not found in Post
  if (!post) {
    post = await Reel.findById(postId);
  }

  if (!post) {
    return next(new AppError("Post not found", 404));
  }

  // if (!post.allowComments) {
  //   return next(new AppError("Comments are disabled on this post", 403));
  // }

  const comment = await Comment.create({
    postId,
    author: req.userId,
    content: sanitizeInput(content),
    parentComment: parentCommentId || null,
  });

  if (parentCommentId) {
    const parentComment = await Comment.findById(parentCommentId);
    if (parentComment) {
      parentComment.replies.push(comment._id);
      parentComment.stats.repliesCount += 1;
      await parentComment.save();
    }
  }

  post.comments.push(comment._id);
  post.stats.commentsCount += 1;
  await post.save();

  // Create notification
  const author = await User.findById(req.userId);
  if (!post.author.equals(req.userId)) {
    await Notification.create({
      recipient: post.author,
      actor: req.userId,
      type: "comment",
      relatedModel: "Post",
      relatedId: postId,
      message: `${author.username} commented on your post`,
    });
  }

  const io = getIO();
  if (io) {
    io.to(post.author.toString()).emit("notification:received", {
      type: "comment",
      actor: {
        _id: author._id,
        username: author.username,
        avatar: author.avatar,
        firstName: author.firstName,
        lastName: author.lastName,
      },
      message: `${author.username} commented on your post`,
      // notificationId: notification._id,
      postId,
      commentId: comment._id,
      // createdAt: notification.createdAt,
    });
  }

  const populatedComment = await comment.populate([
    {
      path: "author",
      select: "username avatar firstName lastName",
    },
    {
      path: "replies",
    },
  ]);

  res.status(201).json({
    success: true,
    message: "Comment added successfully",
    data: { comment: populatedComment },
  });
});

export const getComments = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;
  const { page = 1, limit = 10 } = req.query;

  const skip = (page - 1) * limit;

  const comments = await Comment.find({
    postId,
    parentComment: null,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate("author", "username avatar firstName lastName")
    .populate({
      path: "replies",
      match: { isDeleted: false },
      populate: {
        path: "author",
        select: "username avatar firstName lastName",
      },
    });

  const total = await Comment.countDocuments({
    postId,
    parentComment: null,
    isDeleted: false,
  });

  res.status(200).json({
    success: true,
    data: {
      comments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
      },
    },
  });
});

export const updateComment = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;
  const { content } = req.body;

  if (!content || !sanitizeInput(content).trim()) {
    return next(new AppError("Comment content is required", 400));
  }

  const comment = await Comment.findById(commentId);

  if (!comment || comment.isDeleted) {
    return next(new AppError("Comment not found", 404));
  }

  if (!comment.author.equals(req.userId)) {
    return next(new AppError("Not authorized to update this comment", 403));
  }

  comment.content = sanitizeInput(content);
  await comment.save();

  res.status(200).json({
    success: true,
    message: "Comment updated successfully",
    data: { comment },
  });
});

export const deleteComment = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;

  const comment = await Comment.findById(commentId);

  if (!comment || comment.isDeleted) {
    return next(new AppError("Comment not found", 404));
  }

  if (!comment.author.equals(req.userId)) {
    return next(new AppError("Not authorized to delete this comment", 403));
  }

  // Soft delete: mark as deleted instead of removing
  comment.isDeleted = true;
  await comment.save();

  let post = await Post.findById(comment.postId);

  // Check Reels if post not found in Post
  if (!post) {
    post = await Reel.findById(comment.postId);
  }

  if (post) {
    post.comments = post.comments.filter((id) => !id.equals(commentId));
    post.stats.commentsCount = Math.max(0, post.stats.commentsCount - 1);
    await post.save();
  }

  if (comment.parentComment) {
    const parentComment = await Comment.findById(comment.parentComment);
    if (parentComment) {
      parentComment.replies = parentComment.replies.filter(
        (id) => !id.equals(commentId),
      );
      parentComment.stats.repliesCount = Math.max(
        0,
        parentComment.stats.repliesCount - 1,
      );
      await parentComment.save();
    }
  }

  res.status(200).json({
    success: true,
    message: "Comment deleted successfully",
  });
});

// export const likeComment = asyncHandler(async (req, res, next) => {
//   const { commentId } = req.params;

//   const comment = await Comment.findById(commentId);

//   if (!comment || comment.isDeleted) {
//     return next(new AppError("Comment not found", 404));
//   }

//   const existingLike = comment.likes.find((like) =>
//     like.userId.equals(req.userId),
//   );

//   if (existingLike) {
//     return next(new AppError("You have already liked this comment", 400));
//   }

//   comment.likes.push({ userId: req.userId });
//   comment.stats.likesCount += 1;
//   await comment.save();

//   res.status(200).json({
//     success: true,
//     message: "Comment liked successfully",
//   });
// });

export const likeComment = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;

  const comment = await Comment.findById(commentId).populate(
    "author",
    "username avatar firstName lastName",
  );

  if (!comment || comment.isDeleted) {
    return next(new AppError("Comment not found", 404));
  }

  const existingLike = comment.likes.find((like) =>
    like.userId.equals(req.userId),
  );

  if (existingLike) {
    return next(new AppError("You have already liked this comment", 400));
  }

  // 👍 Add like
  comment.likes.push({ userId: req.userId });
  comment.stats.likesCount += 1;
  await comment.save();

  // 🔔 Notification (avoid self-like)
  if (!comment.author._id.equals(req.userId)) {
    const actor = await User.findById(req.userId);

    const notification = await Notification.create({
      recipient: comment.author._id,
      actor: req.userId,
      type: "comment_like",
      relatedModel: "Comment",
      relatedId: comment._id,
      message: `${actor.username} liked your comment`,
    });

    // ⚡ SOCKET EMIT
    const io = getIO();
    if (io) {
      io.to(comment.author._id.toString()).emit("notification:received", {
        type: "comment_like",
        actor: {
          _id: actor._id,
          username: actor.username,
          avatar: actor.avatar,
          firstName: actor.firstName,
          lastName: actor.lastName,
        },
        message: `${actor.username} liked your comment`,
        // notificationId: notification._id,
        commentId: comment._id,
        // createdAt: notification.createdAt,
      });
    }
  }

  res.status(200).json({
    success: true,
    message: "Comment liked successfully",
  });
});

export const unlikeComment = asyncHandler(async (req, res, next) => {
  const { commentId } = req.params;

  const comment = await Comment.findById(commentId);

  if (!comment || comment.isDeleted) {
    return next(new AppError("Comment not found", 404));
  }

  comment.likes = comment.likes.filter(
    (like) => !like.userId.equals(req.userId),
  );
  comment.stats.likesCount = Math.max(0, comment.stats.likesCount - 1);
  await comment.save();

  res.status(200).json({
    success: true,
    message: "Comment unliked successfully",
  });
});

export default {
  addComment,
  getComments,
  updateComment,
  deleteComment,
  likeComment,
  unlikeComment,
};
