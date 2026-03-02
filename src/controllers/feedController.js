import Post from "../models/Post.js";
import Reel from "../models/Reel.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import {
  attachFullMediaUrl,
  getBaseUrl,
  hydrateVimeoReel,
} from "../services/helper.js";

export const getFollowingFeed = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query;

  const user = await User.findById(req.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Compute hidden users (blocked + muted)
  const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

  // Get users who have blocked the current user
  const usersWhoBlockedMe = await User.find({
    blockList: req.userId,
  })
    .select("_id")
    .lean();
  const blockedByIds = usersWhoBlockedMe.map((u) => u._id);

  // Combine all users to exclude
  const allHiddenUsers = [...hiddenUsers, ...blockedByIds];

  const skip = (page - 1) * limit;

  const posts = await Post.find({
    author: { $in: user.following, $nin: allHiddenUsers },
    visibility: "public",
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate("author", "username avatar firstName lastName")
    .populate("likes.userId", "username")
    .populate({
      path: "comments",
      populate: { path: "author", select: "username avatar" },
    });

  const total = await Post.countDocuments({
    author: { $in: user.following, $nin: allHiddenUsers },
    visibility: "public",
  });

  res.status(200).json({
    success: true,
    data: {
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

// export const getRecommendedFeed = asyncHandler(async (req, res, next) => {
//   const { page = 1, limit = 20 } = req.query;
//   const skip = (page - 1) * limit;

//   const user = await User.findById(req.userId).lean();

//   if (!user) {
//     return next(new AppError("User not found", 404));
//   }

//   const excludedAuthors = [...user.following, req.userId];

//   // ---------- STEP 1: User's own posts ----------
//   let userOwnPosts = [];
//   if (page == 1) {
//     const posts = await Post.find({
//       author: req.userId,
//       visibility: "public",
//     })
//       .sort({ createdAt: -1 })
//       .limit(5)
//       .populate("author", "username avatar firstName lastName");

//     userOwnPosts = posts.map((post) =>
//       attachFullMediaUrl(req, post.toObject())
//     );
//   }

//   // ---------- STEP 2: Recommended posts ----------
//   const recommendedRaw = await Post.find({
//     author: { $nin: excludedAuthors },
//     visibility: "public",
//   })
//     .sort({ createdAt: -1 })
//     .skip(skip)
//     .limit(parseInt(limit))
//     .populate("author", "username avatar firstName lastName");

//   const recommendedPosts = recommendedRaw.map((post) =>
//     attachFullMediaUrl(req, post.toObject())
//   );

//   const total = await Post.countDocuments({
//     author: { $nin: excludedAuthors },
//     visibility: "public",
//   });

//   // ---------- STEP 3: Merge ----------
//   const finalPosts =
//     page == 1 ? [...userOwnPosts, ...recommendedPosts] : recommendedPosts;

//   // ---------- STEP 4: Send Response ----------
//   res.status(200).json({
//     success: true,
//     data: {
//       posts: finalPosts,
//       pagination: {
//         page: parseInt(page),
//         limit: parseInt(limit),
//         total,
//         totalPages: Math.ceil(total / limit),
//       },
//     },
//   });
// });

// export const getRecommendedFeed = asyncHandler(async (req, res, next) => {
//   const page = Number(req.query.page) || 1;
//   const limit = Number(req.query.limit) || 20;
//   const skip = (page - 1) * limit;

//   /* -----------------------------
//      FETCH USER
//   ----------------------------- */
//   const user = await User.findById(req.userId).lean();
//   if (!user) return next(new AppError("User not found", 404));

//   // Compute hidden users (blocked + muted)
//   const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

//   // Get users who have blocked the current user
//   const usersWhoBlockedMe = await User.find({
//     blockList: req.userId,
//   })
//     .select("_id")
//     .lean();
//   const blockedByIds = usersWhoBlockedMe.map((u) => u._id);

//   // Combine: following + self + blocked/muted + users who blocked me
//   const excludedAuthors = [
//     ...user.following,
//     req.userId,
//     ...hiddenUsers,
//     ...blockedByIds,
//   ];

//   /* -----------------------------
//      STEP 1: OWN POSTS + REELS
//      (ONLY ON PAGE 1)
//   ----------------------------- */
//   let ownPosts = [];
//   let ownReels = [];

//   if (page === 1) {
//     // ----- OWN POSTS -----
//     const posts = await Post.find({
//       author: req.userId,
//       visibility: "public",
//       isRestricted: false,
//       isDeleted: false,
//     })
//       .sort({ createdAt: -1 })
//       .limit(5)
//       .populate("author", "username avatar firstName lastName")
//       .populate("likes.userId", "username avatar firstName lastName avatar")
//       .lean();

//     ownPosts = posts.map((post) => ({
//       ...attachFullMediaUrl(req, post),
//       likes: post.likes.map((l) => ({
//         _id: l._id,
//         createdAt: l.createdAt,
//         user: l.userId,
//       })),
//       type: "post",
//     }));

//     // ----- OWN REELS -----
//     const reels = await Reel.find({
//       author: req.userId,
//       visibility: "public",
//       isRestricted: false,
//       isDeleted: false,
//     })
//       .sort({ createdAt: -1 })
//       .limit(5)
//       .populate("author", "username avatar firstName lastName")
//       .populate("likes.userId", "username avatar firstName lastName avatar");

//     // PARALLEL Vimeo hydration instead of sequential (10-20x faster)
//     await Promise.all(reels.map((reel) => hydrateVimeoReel(reel)));

//     ownReels = reels.map((reel) => ({
//       _id: reel?._id,
//       author: reel?.author,
//       caption: reel?.caption,
//       createdAt: reel?.createdAt,
//       avatar: reel?.author?.avatar || null,
//       video: {
//         provider: reel?.video?.provider || "local",
//         url: reel?.video?.url || null,
//         thumbnail: reel?.video?.thumbnail || null,
//       },
//       likes: reel?.likes.map((l) => ({
//         _id: l?._id,
//         createdAt: l?.createdAt,
//         user: l?.userId,
//       })),
//       type: "reel",
//     }));
//   }

//   /* -----------------------------
//      STEP 2: RECOMMENDED POSTS
//   ----------------------------- */
//   let recommendedPosts = await Post.find({
//     author: { $nin: excludedAuthors },
//     visibility: "public",
//     isRestricted: false,
//     isDeleted: false,
//   })
//     .sort({ createdAt: -1 })
//     .skip(skip)
//     .limit(limit)
//     .populate("author", "username avatar firstName lastName")
//     .populate("likes.userId", "username avatar firstName lastName avatar")
//     .lean();

//   recommendedPosts = recommendedPosts.map((post) => ({
//     ...attachFullMediaUrl(req, post),
//     likes: post.likes.map((l) => ({
//       _id: l?._id,
//       createdAt: l?.createdAt,
//       user: l?.userId,
//     })),
//     type: "post",
//   }));

//   /* -----------------------------
//      STEP 3: RECOMMENDED REELS
//   ----------------------------- */
//   const reels = await Reel.find({
//     author: { $nin: excludedAuthors },
//     visibility: "public",
//     isRestricted: false,
//     isDeleted: false,
//   })
//     .sort({ createdAt: -1})
//     .skip(skip)
//     .limit(limit)
//     .populate("author", "username avatar firstName lastName")
//     .populate("likes.userId", "username avatar firstName lastName avatar");

//   // PARALLEL Vimeo hydration instead of sequential (10-20x faster)
//   await Promise.all(reels.map((reel) => hydrateVimeoReel(reel)));

//   const recommendedReels = reels.map((reel) => ({
//     _id: reel?._id,
//     author: reel?.author,
//     caption: reel?.caption,
//     createdAt: reel?.createdAt,
//     avatar: reel?.author?.avatar || null,
//     video: {
//       provider: reel?.video?.provider || "local",
//       url: reel?.video?.url || null,
//       thumbnail: reel?.video?.thumbnail || null,
//     },
//     likes: reel?.likes.map((l) => ({
//       _id: l?._id,
//       createdAt: l?.createdAt,
//       user: l?.userId,
//     })),
//     type: "reel",
//   }));

//   /* -----------------------------
//      STEP 4: MERGE + SORT
//   ----------------------------- */
//   let merged = [...recommendedPosts, ...recommendedReels];

//   merged.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

//   const finalFeed = page === 1 ? [...ownPosts, ...ownReels, ...merged] : merged;

//   /* -----------------------------
//      RESPONSE
//   ----------------------------- */
//   res.status(200).json({
//     success: true,
//     data: {
//       posts: finalFeed,
//       page,
//       limit,
//       totalFetched: finalFeed.length,
//     },
//   });
// });

// export const getRecommendedFeed = asyncHandler(async (req, res, next) => {
//   const page = Number(req.query.page) || 1;
//   const limit = Number(req.query.limit) || 20;
//   const skip = (page - 1) * limit;

//   /* -----------------------------
//      FETCH USER
//   ----------------------------- */
//   const user = await User.findById(req.userId).lean();
//   if (!user) return next(new AppError("User not found", 404));

//   /* -----------------------------
//      EXCLUSIONS
//   ----------------------------- */
//   const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

//   const usersWhoBlockedMe = await User.find({ blockList: req.userId })
//     .select("_id")
//     .lean();

//   const blockedByIds = usersWhoBlockedMe.map((u) => u._id);

//   const excludedAuthors = [
//     ...user.following,
//     req.userId,
//     ...hiddenUsers,
//     ...blockedByIds,
//   ];

//   /* -----------------------------
//      STEP 1: OWN POSTS & REELS (PAGE 1 ONLY)
//   ----------------------------- */
//   let ownPosts = [];
//   let ownReels = [];

//   if (page === 1) {
//     const posts = await Post.find({
//       author: req.userId,
//       visibility: "public",
//       isRestricted: false,
//       isDeleted: false,
//     })
//       .sort({ createdAt: -1 })
//       .limit(5)
//       .populate("author", "username avatar firstName lastName")
//       .populate("likes.userId", "username avatar firstName lastName avatar")
//       .lean();

//     ownPosts = posts.map((post) => ({
//       ...attachFullMediaUrl(req, post),
//       likes: post.likes.map((l) => ({
//         _id: l._id,
//         createdAt: l.createdAt,
//         user: l.userId,
//       })),
//       type: "post",
//     }));

//     const reels = await Reel.find({
//       author: req.userId,
//       visibility: "public",
//       isRestricted: false,
//       isDeleted: false,
//     })
//       .sort({ createdAt: -1 })
//       .limit(5)
//       .populate("author", "username avatar firstName lastName")
//       .populate("likes.userId", "username avatar firstName lastName avatar");

//     await Promise.all(reels.map((reel) => hydrateVimeoReel(reel)));

//     ownReels = reels.map((reel) => ({
//       _id: reel._id,
//       author: reel.author,
//       caption: reel.caption,
//       createdAt: reel.createdAt,
//       avatar: reel.author?.avatar || null,
//       video: {
//         provider: reel.video?.provider || "local",
//         url: reel.video?.url || null,
//         thumbnail: reel.video?.thumbnail || null,
//       },
//       likes: reel.likes.map((l) => ({
//         _id: l._id,
//         createdAt: l.createdAt,
//         user: l.userId,
//       })),
//       stats:reel?.stats,
//       type: "reel",
//     }));
//   }

//   /* -----------------------------
//      STEP 2: RECOMMENDED POSTS
//   ----------------------------- */
//   let recommendedPosts = await Post.find({
//     author: { $nin: excludedAuthors },
//     visibility: "public",
//     isRestricted: false,
//     isDeleted: false,
//   })
//     .sort({ createdAt: -1 })
//     .skip(skip)
//     .limit(limit)
//     .populate("author", "username avatar firstName lastName")
//     .populate("likes.userId", "username avatar firstName lastName avatar")
//     .lean();

//   recommendedPosts = recommendedPosts.map((post) => ({
//     ...attachFullMediaUrl(req, post),
//     likes: post.likes.map((l) => ({
//       _id: l._id,
//       createdAt: l.createdAt,
//       user: l.userId,
//     })),
//     type: "post",
//   }));

//   /* -----------------------------
//      STEP 3: RECOMMENDED REELS
//   ----------------------------- */
//   const reels = await Reel.find({
//     author: { $nin: excludedAuthors },
//     visibility: "public",
//     isRestricted: false,
//     isDeleted: false,
//   })
//     .sort({ createdAt: -1 })
//     .skip(skip)
//     .limit(limit)
//     .populate("author", "username avatar firstName lastName")
//     .populate("likes.userId", "username avatar firstName lastName avatar");

//   await Promise.all(reels.map((reel) => hydrateVimeoReel(reel)));

//   const recommendedReels = reels.map((reel) => ({
//     _id: reel._id,
//     author: reel.author,
//     caption: reel.caption,
//     createdAt: reel.createdAt,
//     avatar: reel.author?.avatar || null,
//     video: {
//       provider: reel.video?.provider || "local",
//       url: reel.video?.url || null,
//       thumbnail: reel.video?.thumbnail || null,
//     },
//     likes: reel.likes.map((l) => ({
//       _id: l._id,
//       createdAt: l.createdAt,
//       user: l.userId,
//     })),
//     stats:reel?.stats,
//     type: "reel",
//   }));

//   /* -----------------------------
//      STEP 4: MERGE ALL + SORT (LATEST FIRST)
//   ----------------------------- */
//   const finalFeed =
//     page === 1
//       ? [...ownPosts, ...ownReels, ...recommendedPosts, ...recommendedReels]
//       : [...recommendedPosts, ...recommendedReels];

//   finalFeed.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

//   /* -----------------------------
//      RESPONSE
//   ----------------------------- */
//   res.status(200).json({
//     success: true,
//     data: {
//       posts: finalFeed,
//       page,
//       limit,
//       totalFetched: finalFeed.length,
//     },
//   });
// });


export const getRecommendedFeed = asyncHandler(async (req, res, next) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  /* -----------------------------
     FETCH USER
  ----------------------------- */
  const user = await User.findById(req.userId).lean();
  if (!user) return next(new AppError("User not found", 404));

  /* -----------------------------
     EXCLUSIONS
  ----------------------------- */
  const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

  const usersWhoBlockedMe = await User.find({ blockList: req.userId })
    .select("_id")
    .lean();

  const blockedByIds = usersWhoBlockedMe.map((u) => u._id);

  const excludedAuthors = [
    ...user.following,
    req.userId,
    ...hiddenUsers,
    ...blockedByIds,
  ];

  /* -----------------------------
     STEP 1: OWN POSTS & REELS (PAGE 1 ONLY)
  ----------------------------- */
  let ownPosts = [];
  let ownReels = [];

  if (page === 1) {
    const posts = await Post.find({
      author: req.userId,
      visibility: "public",
      isRestricted: false,
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("author", "username avatar firstName lastName")
      .populate("likes.userId", "username avatar firstName lastName avatar")
      .lean();

    ownPosts = posts
      .filter(post => post.author) // ðŸ”¥ safety
      .map((post) => ({
        ...attachFullMediaUrl(req, post),
        likes: post.likes.map((l) => ({
          _id: l._id,
          createdAt: l.createdAt,
          user: l.userId,
        })),
        type: "post",
      }));

    const reels = await Reel.find({
      author: req.userId,
      visibility: "public",
      isRestricted: false,
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("author", "username avatar firstName lastName")
      .populate("likes.userId", "username avatar firstName lastName avatar");

    await Promise.all(reels.map((reel) => hydrateVimeoReel(reel)));

    ownReels = reels
      .filter(reel => reel.author) // ðŸ”¥ safety
      .map((reel) => ({
        _id: reel._id,
        author: reel.author,
        caption: reel.caption,
        createdAt: reel.createdAt,
        avatar: reel.author?.avatar || null,
        video: {
          provider: reel.video?.provider || "local",
          url: reel.video?.url || null,
          thumbnail: reel.video?.thumbnail || null,
        },
        likes: reel.likes.map((l) => ({
          _id: l._id,
          createdAt: l.createdAt,
          user: l.userId,
        })),
        stats: reel?.stats,
        type: "reel",
      }));
  }

  /* -----------------------------
     STEP 2: RECOMMENDED POSTS
  ----------------------------- */
  let recommendedPosts = await Post.find({
    author: { $nin: excludedAuthors },
    visibility: "public",
    isRestricted: false,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("author", "username avatar firstName lastName")
    .populate("likes.userId", "username avatar firstName lastName avatar")
    .lean();

  recommendedPosts = recommendedPosts
    .filter(post => post.author) // ðŸ”¥ MAIN FIX
    .map((post) => ({
      ...attachFullMediaUrl(req, post),
      likes: post.likes.map((l) => ({
        _id: l._id,
        createdAt: l.createdAt,
        user: l.userId,
      })),
      type: "post",
    }));

  /* -----------------------------
     STEP 3: RECOMMENDED REELS
  ----------------------------- */
  const reels = await Reel.find({
    author: { $nin: excludedAuthors },
    visibility: "public",
    isRestricted: false,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate("author", "username avatar firstName lastName")
    .populate("likes.userId", "username avatar firstName lastName avatar");

  await Promise.all(reels.map((reel) => hydrateVimeoReel(reel)));

  const recommendedReels = reels
    .filter(reel => reel.author) // ðŸ”¥ MAIN FIX
    .map((reel) => ({
      _id: reel._id,
      author: reel.author,
      caption: reel.caption,
      createdAt: reel.createdAt,
      avatar: reel.author?.avatar || null,
      video: {
        provider: reel.video?.provider || "local",
        url: reel.video?.url || null,
        thumbnail: reel.video?.thumbnail || null,
      },
      likes: reel.likes.map((l) => ({
        _id: l._id,
        createdAt: l.createdAt,
        user: l.userId,
      })),
      stats: reel?.stats,
      type: "reel",
    }));

  /* -----------------------------
     STEP 4: MERGE ALL + SORT
  ----------------------------- */
  const finalFeed =
    page === 1
      ? [...ownPosts, ...ownReels, ...recommendedPosts, ...recommendedReels]
      : [...recommendedPosts, ...recommendedReels];

  finalFeed.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  const latestItem = finalFeed[0];
  
  const latestCreatedAt = latestItem
    ? new Date(latestItem.createdAt).toISOString()
    : null;

  /* -----------------------------
     RESPONSE
  ----------------------------- */
  res.status(200).json({
    success: true,
    data: {
      posts: finalFeed,
      page,
      limit,
      totalFetched: finalFeed.length,
      latestCreatedAt
    },
  });
});


export const getExploreFeed = asyncHandler(async (req, res, next) => {
  const { cursor } = req.query;

  // Fetch current user for block/mute filtering (if authenticated)
  let hiddenUsers = [];
  if (req.userId) {
    const user = await User.findById(req.userId)
      .select("blockList muteList")
      .lean();
    if (user) {
      hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

      // Get users who have blocked the current user
      const usersWhoBlockedMe = await User.find({
        blockList: req.userId,
      })
        .select("_id")
        .lean();
      hiddenUsers = [...hiddenUsers, ...usersWhoBlockedMe.map((u) => u._id)];
    }
  }

  const query = { visibility: "public" };
  if (cursor) {
    query._id = { $lt: cursor };
  }
  if (hiddenUsers.length > 0) {
    query.author = { $nin: hiddenUsers };
  }

  const posts = await Post.find(query)
    .sort({ _id: -1 })
    .limit(21)
    .populate("author", "username avatar firstName lastName");

  const hasMore = posts.length > 20;
  const data = hasMore ? posts.slice(0, -1) : posts;
  const nextCursor = hasMore ? data[data.length - 1]?._id : null;

  res.status(200).json({
    success: true,
    data: { posts: data, hasMore, nextCursor },
  });
});

export const getTrendingHashtags = asyncHandler(async (req, res, next) => {
  const { limit = 10 } = req.query;

  const hashtags = await Post.aggregate([
    {
      $match: { "tags.hashtags": { $exists: true, $ne: [] } },
    },
    {
      $unwind: "$tags.hashtags",
    },
    {
      $group: {
        _id: "$tags.hashtags",
        count: { $sum: 1 },
      },
    },
    {
      $sort: { count: -1 },
    },
    {
      $limit: parseInt(limit),
    },
  ]);

  res.status(200).json({
    success: true,
    data: { hashtags },
  });
});

export const searchHashtag = asyncHandler(async (req, res, next) => {
  const { hashtag, page = 1, limit = 20 } = req.query;

  if (!hashtag) {
    return next(new AppError("Hashtag is required", 400));
  }

  // Fetch current user for block/mute filtering (if authenticated)
  let hiddenUsers = [];
  if (req.userId) {
    const user = await User.findById(req.userId)
      .select("blockList muteList")
      .lean();
    if (user) {
      hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

      // Get users who have blocked the current user
      const usersWhoBlockedMe = await User.find({
        blockList: req.userId,
      })
        .select("_id")
        .lean();
      hiddenUsers = [...hiddenUsers, ...usersWhoBlockedMe.map((u) => u._id)];
    }
  }

  const skip = (page - 1) * limit;

  const postQuery = {
    "tags.hashtags": hashtag,
    visibility: "public",
  };
  if (hiddenUsers.length > 0) {
    postQuery.author = { $nin: hiddenUsers };
  }

  const posts = await Post.find(postQuery)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate("author", "username avatar firstName lastName");

  const total = await Post.countDocuments(postQuery);

  res.status(200).json({
    success: true,
    data: {
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
      },
    },
  });
});


export const getLatestFeedTimestamp = asyncHandler(async (req, res, next) => {
  /* -----------------------------
     FETCH USER
  ----------------------------- */
  const user = await User.findById(req.userId).lean();
  if (!user) return next(new AppError("User not found", 404));

  /* -----------------------------
     EXCLUSIONS (same as feed)
  ----------------------------- */
  const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

  const usersWhoBlockedMe = await User.find({ blockList: req.userId })
    .select("_id")
    .lean();

  const blockedByIds = usersWhoBlockedMe?.map((u) => u?._id);

//   const excludedAuthors = [
//     req.userId,
//     ...user.following,
//     ...hiddenUsers,
//     ...blockedByIds,
//   ];

  const excludedAuthors = [
    ...hiddenUsers,
    ...blockedByIds,
  ];

  /* -----------------------------
     LATEST POST
  ----------------------------- */
  const latestPost = await Post.findOne({
    author: { $nin: excludedAuthors },
    visibility: "public",
    isRestricted: false,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .select("createdAt")
    .lean();

  /* -----------------------------
     LATEST REEL
  ----------------------------- */
  const latestReel = await Reel.findOne({
    author: { $nin: excludedAuthors },
    visibility: "public",
    isRestricted: false,
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .select("createdAt")
    .lean();

  /* -----------------------------
     PICK LATEST OF BOTH
  ----------------------------- */
  let latestCreatedAt = null;

  if (latestPost && latestReel) {
    latestCreatedAt =
      new Date(latestPost?.createdAt) > new Date(latestReel?.createdAt)
        ? latestPost?.createdAt
        : latestReel?.createdAt;
  } else if (latestPost) {
    latestCreatedAt = latestPost?.createdAt;
  } else if (latestReel) {
    latestCreatedAt = latestReel?.createdAt;
  }

  /* -----------------------------
     RESPONSE
  ----------------------------- */
  res.status(200).json({
    success: true,
    data: {
      latestCreatedAt, // 🔥 polling signal
    },
  });
});


export default {
  getFollowingFeed,
  getRecommendedFeed,
  getExploreFeed,
  getTrendingHashtags,
  searchHashtag,
  getLatestFeedTimestamp
};
