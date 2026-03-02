import Story from "../models/Story.js";
import StoryReport from "../models/StoryReport.js";
import User from "../models/User.js";
import Post from "../models/Post.js";
import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import { uploadToS3 } from "../utils/s3Upload.js";
import { sanitizeInput } from "../utils/validators.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { vimeoPrivacyMap } from "../services/const.js";
import { uploadFile } from "../utils/uploadService.js";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import { vimeoClient } from "../utils/videoUpload.js";
import { getVimeoHlsUrl, hydrateVimeoReel } from "../services/helper.js";
import Reel from "../models/Reel.js";

export const uploadStory = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError("No file provided", 400));
  }

  const { caption = "", visibility = "public" } = req.body;
  const isVideo = req?.file?.mimetype?.startsWith("video");

  let storyPayload = {
    author: req?.userId,
    caption: sanitizeInput(caption),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  };

  // =========================
  // 🖼 IMAGE STORY
  // =========================
  if (!isVideo) {
    const uploadResult = await uploadFile({
      file: req?.file,
      userId: req?.userId,
      type: "stories",
    });

    storyPayload.mediaType = "image";
    storyPayload.image = {
      url: uploadResult?.url || uploadResult,
      thumbnail: uploadResult?.thumbnail || null,
    };
  }

  // =========================
  // 🎥 VIDEO STORY (Reel-style)
  // =========================
  else {
    let filePath;
    let shouldDeleteTemp = false;

    // memoryStorage
    if (req.file.buffer) {
      const tempDir = path?.join(process.cwd(), "temp_uploads");
      if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

      const fileName = `${uuidv4()}-${req?.file?.originalname}`;
      filePath = path.join(tempDir, fileName);
      fs.writeFileSync(filePath, req?.file?.buffer);

      shouldDeleteTemp = true;
    }
    // diskStorage
    else if (req?.file?.path) {
      filePath = req?.file?.path;
      shouldDeleteTemp = true;
    } else {
      return next(new AppError("Invalid video upload", 400));
    }

    const vimeoPrivacy = vimeoPrivacyMap[visibility];

    await new Promise((resolve, reject) => {
      vimeoClient.upload(
        filePath,
        {
          name: caption || "Story Video",
          privacy: { view: vimeoPrivacy },
        },
        (uri) => {
          if (shouldDeleteTemp && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }

          const videoId = uri.split("/")[2];

          storyPayload.mediaType = "video";
          storyPayload.video = {
            provider: "vimeo",
            videoId,
            embedUrl: `https://player.vimeo.com/video/${videoId}`,
            // future fields
            // thumbnail,
            // duration,
            // resolution,
          };

          resolve();
        },
        null,
        (error) => {
          if (shouldDeleteTemp && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
          reject(error);
        },
      );
    });
  }

  // =========================
  // 💾 SAVE STORY
  // =========================
  const story = await Story.create(storyPayload);

  const populatedStory = await story.populate(
    "author",
    "username avatar firstName lastName",
  );

  res.status(201).json({
    success: true,
    message: "Story uploaded successfully",
    data: {
      story: populatedStory,
      mediaType: storyPayload.mediaType,
    },
  });
});

// export const getStories = asyncHandler(async (req, res, next) => {
//   const stories = await Story.find({
//     expiresAt: { $gt: new Date() },
//   })
//     .sort({ createdAt: -1 })
//     .populate("author", "username avatar firstName lastName");

//   const groupedStories = {};

//   // ✅ IMPORTANT: for...of (await supported)
//   for (const story of stories) {
//     const authorId = story.author._id.toString();

//     console.log("STOYYRYRY ::", story);

//     if (!groupedStories[authorId]) {
//       groupedStories[authorId] = {
//         author: {
//           _id: story.author._id,
//           username: story.author.username,
//           avatar: story.author.avatar,
//           firstName: story.author.firstName,
//           lastName: story.author.lastName,
//         },
//         stories: [],
//       };
//     }

//     const storyResponse = {
//       _id: story._id,
//       mediaType: story.mediaType,
//       caption: story.caption,
//       createdAt: story.createdAt,
//       expiresAt: story.expiresAt,
//       stats: story.stats,
//     };

//     // 🖼 IMAGE STORY
//     if (story.mediaType === "image") {
//       storyResponse.image = {
//         url: story.image?.url,
//         thumbnail: story.image?.thumbnail || null,
//       };
//     }

//     // 🎥 VIDEO STORY (Vimeo HLS handling)
//     if (story?.mediaType === "video") {
//       // 🔥 Fetch only if not cached
//       if (
//         story?.video?.provider === "vimeo" &&
//         story?.video?.videoId &&
//         !story?.video?.url
//       ) {
//         const hlsData = await getVimeoHlsUrl(story?.video?.videoId);

//         if (hlsData?.url) {
//           story.video.url = hlsData.url;
//           story.video.thumbnail = hlsData.thumbnail || null;
//           story.video.duration = hlsData.duration || null;
//           story.video.resolution = hlsData.resolution || null;

//           await story.save(); // ✅ cache once
//         }
//       }

//       storyResponse.video = {
//         provider: story.video?.provider,
//         videoId: story.video?.videoId,
//         embedUrl: story.video?.embedUrl,
//         url: story.video?.url || null,
//         thumbnail: story.video?.thumbnail || null,
//         duration: story.video?.duration || null,
//         resolution: story.video?.resolution || null,
//       };
//     }

//     groupedStories[authorId].stories.push(storyResponse);
//   }

//   console.log("GROUPPP ::", Object.values(groupedStories));

//   res.status(200).json({
//     success: true,
//     stories: Object.values(groupedStories),
//   });
// });

// export const getStories = asyncHandler(async (req, res) => {
//   const stories = await Story.find({
//     expiresAt: { $gt: new Date() },
//     isDeleted: false, // 🔒 EXCLUDE SOFT DELETED STORIES
//   })
//     .sort({ createdAt: -1 })
//     .populate("author", "username avatar firstName lastName");

//   // Filter blocked/muted users if authenticated
//   let filteredStories = stories;
//   if (req?.userId) {
//     const user = await User.findById(req?.userId).select("blockList muteList").lean();
//     if (user) {
//       const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

//       // Get users who have blocked the current user
//       const usersWhoBlockedMe = await User.find({
//         blockList: req?.userId,
//       }).select("_id").lean();
//       const allHiddenUsers = [...hiddenUsers, ...usersWhoBlockedMe.map((u) => u._id)];

//       const hiddenSet = new Set(allHiddenUsers.map((id) => id?.toString()));

//       filteredStories = stories?.filter(
//         (story) => !hiddenSet.has(story?.author?._id?.toString())
//       );
//     }
//   }

//   const groupedStories = {};

//   for (const story of filteredStories) {
//     const authorId = story?.author?._id?.toString();

//     if (!groupedStories[authorId]) {
//       groupedStories[authorId] = {
//         author: {
//           _id: story?.author?._id,
//           username: story?.author?.username,
//           avatar: story?.author?.avatar,
//           firstName: story?.author?.firstName,
//           lastName: story?.author?.lastName,
//         },
//         stories: [],
//       };
//     }

//     const storyResponse = {
//       _id: story?._id,
//       mediaType: story?.mediaType,
//       caption: story?.caption,
//       createdAt: story?.createdAt,
//       expiresAt: story?.expiresAt,
//       stats: story?.stats,
//     };

//     // IMAGE
//     if (story?.mediaType === "image") {
//       storyResponse.image = {
//         url: story?.image?.url,
//         thumbnail: story?.image?.thumbnail || null,
//       };
//     }

//     // VIDEO (Vimeo cache)
//     if (story?.mediaType === "video") {
//       if (story?.video?.provider === "vimeo" && story?.video?.videoId) {
//         const hls = await getVimeoHlsUrl(story?.video?.videoId);
//         if (hls?.url) {
//           story.video.url = hls.url;
//           story.video.thumbnail = hls.thumbnail || null;
//           story.video.duration = hls.duration || null;
//           story.video.resolution = hls.resolution || null;
//           await story.save();
//         }
//       }

//       storyResponse.video = {
//         provider: story.video?.provider,
//         videoId: story.video?.videoId,
//         embedUrl: story.video?.embedUrl,
//         url: story.video?.url || null,
//         thumbnail: story.video?.thumbnail || null,
//         duration: story.video?.duration || null,
//         resolution: story.video?.resolution || null,
//       };
//     }

//     // SHARED POST
//     if (story?.sharedPost?.postId) {
//       storyResponse.sharedPost = {
//         postId: story?.sharedPost?.postId,
//         preview: story?.sharedPost?.preview,
//       };
//     }

//     groupedStories[authorId].stories.push(storyResponse);
//   }

//   res.status(200).json({
//     success: true,
//     stories: Object.values(groupedStories),
//   });
// });

// export const getStories = asyncHandler(async (req, res) => {
//   const stories = await Story.find({
//     expiresAt: { $gt: new Date() },
//     isDeleted: false,
//   })
//     .sort({ createdAt: -1 })
//     .populate("author", "username avatar firstName lastName");

//   /* -----------------------------
//      FILTER DELETED USERS (author = null)
//   ----------------------------- */
//   let filteredStories = stories?.filter(story => story?.author); // 🔥 MAIN FIX

//   /* -----------------------------
//      FILTER BLOCKED / MUTED USERS
//   ----------------------------- */
//   if (req.userId) {
//     const user = await User.findById(req?.userId)
//       .select("blockList muteList")
//       .lean();

//     if (user) {
//       const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

//       const usersWhoBlockedMe = await User.find({
//         blockList: req?.userId,
//       })
//         .select("_id")
//         .lean();

//       const allHiddenUsers = [
//         ...hiddenUsers,
//         ...usersWhoBlockedMe.map((u) => u?._id),
//       ];

//       const hiddenSet = new Set(allHiddenUsers.map((id) => id?.toString()));

//       filteredStories = filteredStories?.filter(
//         (story) => !hiddenSet.has(story?.author?._id?.toString())
//       );
//     }
//   }

//   /* -----------------------------
//      GROUP STORIES BY AUTHOR
//   ----------------------------- */
//   const groupedStories = {};

//   for (const story of filteredStories) {
//     const authorId = story?.author?._id?.toString();

//     if (!groupedStories[authorId]) {
//       groupedStories[authorId] = {
//         author: {
//           _id: story?.author?._id,
//           username: story?.author?.username,
//           avatar: story?.author?.avatar,
//           firstName: story?.author?.firstName,
//           lastName: story?.author?.lastName,
//         },
//         stories: [],
//       };
//     }

//     const storyResponse = {
//       _id: story?._id,
//       mediaType: story?.mediaType,
//       caption: story?.caption,
//       createdAt: story?.createdAt,
//       expiresAt: story?.expiresAt,
//       stats: story?.stats,
//     };

//     // IMAGE
//     if (story.mediaType === "image") {
//       storyResponse.image = {
//         url: story?.image?.url,
//         thumbnail: story?.image?.thumbnail || null,
//       };
//     }

//     // VIDEO (Vimeo cache)
//     if (story.mediaType === "video") {
//       if (story?.video?.provider === "vimeo" && story?.video?.videoId) {
//         const hls = await getVimeoHlsUrl(story?.video?.videoId);
//         if (hls?.url) {
//           story.video.url = hls?.url;
//           story.video.thumbnail = hls?.thumbnail || null;
//           story.video.duration = hls?.duration || null;
//           story.video.resolution = hls?.resolution || null;
//           await story.save();
//         }
//       }

//       storyResponse.video = {
//         provider: story?.video?.provider,
//         videoId: story?.video?.videoId,
//         embedUrl: story?.video?.embedUrl,
//         url: story?.video?.url || null,
//         thumbnail: story?.video?.thumbnail || null,
//         duration: story?.video?.duration || null,
//         resolution: story?.video?.resolution || null,
//       };
//     }

//     // SHARED POST
//     if (story.sharedPost?.postId) {
//       storyResponse.sharedPost = {
//         postId: story?.sharedPost?.postId,
//         preview: story?.sharedPost?.preview,
//       };
//     }

//     groupedStories[authorId].stories.push(storyResponse);
//   }
  
  
//   Object.values(groupedStories).forEach((group) => {
//     group?.stories?.sort(
//       (a, b) => new Date(b?.createdAt) - new Date(a?.createdAt),
//     );
//   });

//   const finalStories = Object.values(groupedStories)?.sort((a, b) => {
//     const aLatest = new Date(a?.stories[0]?.createdAt);
//     const bLatest = new Date(b?.stories[0]?.createdAt);
//     return bLatest - aLatest;
//   });
  

//   res.status(200).json({
//     success: true,
//     // stories: Object.values(groupedStories),
//     stories: finalStories,
//   });
// });

// export const getStories = asyncHandler(async (req, res) => {
//   /* -----------------------------
//      1️⃣ FETCH STORIES (NEWEST FIRST)
//      → Author order decide karne ke liye
//   ----------------------------- */
//   const stories = await Story.find({
//     expiresAt: { $gt: new Date() },
//     isDeleted: false,
//   })
//     .populate("author", "username avatar firstName lastName")
//     .sort({ createdAt: -1 }); // 🔥 latest first

//   /* -----------------------------
//      2️⃣ REMOVE DELETED USERS
//   ----------------------------- */
//   let filteredStories = stories?.filter((s) => s?.author);

//   /* -----------------------------
//      3️⃣ BLOCK / MUTE FILTER
//   ----------------------------- */
//   if (req.userId) {
//     const user = await User.findById(req?.userId)
//       .select("blockList muteList")
//       .lean();

//     if (user) {
//       const hiddenUsers = [
//         ...(user.blockList || []),
//         ...(user.muteList || []),
//       ];

//       const usersWhoBlockedMe = await User.find({
//         blockList: req.userId,
//       })
//         .select("_id")
//         .lean();

//       const hiddenSet = new Set(
//         [...hiddenUsers, ...usersWhoBlockedMe.map((u) => u._id)].map((id) =>
//           id.toString(),
//         ),
//       );

//       filteredStories = filteredStories?.filter(
//         (story) => !hiddenSet.has(story?.author?._id?.toString()),
//       );
//     }
//   }

//   /* -----------------------------
//      4️⃣ GROUP BY AUTHOR
//   ----------------------------- */
//   const grouped = {};

//   for (const story of filteredStories) {
//     const authorId = story?.author?._id?.toString();

//     if (!grouped[authorId]) {
//       grouped[authorId] = {
//         author: {
//           _id: story?.author?._id,
//           username: story?.author?.username,
//           avatar: story?.author?.avatar,
//           firstName: story?.author?.firstName,
//           lastName: story?.author?.lastName,
//         },
//         stories: [],
//         latestStoryAt: story?.createdAt, // 🔥 FIRST STORY IS LATEST
//       };
//     }

//     const responseStory = {
//       _id: story._id,
//       mediaType: story?.mediaType,
//       caption: story?.caption,
//       createdAt: story?.createdAt,
//       expiresAt: story?.expiresAt,
//       stats: story?.stats,
//     };

//     if (story.mediaType === "image") {
//       responseStory.image = {
//         url: story?.image?.url,
//         thumbnail: story?.image?.thumbnail || null,
//       };
//     }

//     if (story.mediaType === "video") {
//       responseStory.video = {
//         provider: story?.video?.provider,
//         videoId: story?.video?.videoId,
//         embedUrl: story?.video?.embedUrl,
//         url: story?.video?.url || null,
//         thumbnail: story?.video?.thumbnail || null,
//         duration: story?.video?.duration || null,
//         resolution: story?.video?.resolution || null,
//       };
//     }

//     if (story.sharedPost?.postId) {
//       responseStory.sharedPost = {
//         postId: story?.sharedPost?.postId,
//         preview: story?.sharedPost?.preview,
//       };
//     }

//     grouped[authorId].stories.push(responseStory);
//   }

//   /* -----------------------------
//      5️⃣ STORY ORDER: OLD → NEW
//      (img1 → img2 → img3)
//   ----------------------------- */
//   Object.values(grouped)?.forEach((group) => {
//     group?.stories?.sort(
//       (a, b) => new Date(a?.createdAt) - new Date(b?.createdAt),
//     );
//   });
  
  
//     /* -----------------------------
//      6️⃣ HYDRATE ONLY VIDEO STORIES
//      Same as: hydrateVimeoReel(stories[0])
//   ----------------------------- */
//   const hydratePromises = [];

//   Object.values(grouped)?.forEach((group) => {
//     group?.stories?.forEach((story, index) => {
//       if (
//         story.mediaType === "video" &&
//         story.video &&
//         story.video.provider === "vimeo" &&
//         story.video.videoId
//       ) {
//         hydratePromises.push(
//           hydrateVimeoReel(story).then((hydratedStory) => {
//             group.stories[index] = hydratedStory;
//           }),
//         );
//       }
//     });
//   });

//   await Promise.all(hydratePromises);

//   /* -----------------------------
//      6️⃣ AUTHOR ORDER: LATEST STORY FIRST
//   ----------------------------- */
//   const finalStories = Object.values(grouped)?.sort(
//     (a, b) => new Date(b?.latestStoryAt) - new Date(a?.latestStoryAt),
//   );

//   /* -----------------------------
//      7️⃣ RESPONSE
//   ----------------------------- */
//   res.status(200).json({
//     success: true,
//     stories: finalStories,
//   });
// });

export const getStories = asyncHandler(async (req, res) => {
  /* -----------------------------
     1️⃣ FETCH STORIES (NEWEST FIRST)
     → Author order decide karne ke liye
  ----------------------------- */
  const stories = await Story.find({
    expiresAt: { $gt: new Date() },
    isDeleted: false,
  })
    .populate("author", "username avatar firstName lastName")
    .sort({ createdAt: -1 }); // 🔥 latest first

  /* -----------------------------
     2️⃣ REMOVE DELETED USERS
  ----------------------------- */
  let filteredStories = stories?.filter((s) => s.author);

  /* -----------------------------
     3️⃣ BLOCK / MUTE FILTER
  ----------------------------- */
  if (req.userId) {
    const user = await User.findById(req.userId)
      .select("blockList muteList")
      .lean();

    if (user) {
      const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

      const usersWhoBlockedMe = await User.find({
        blockList: req.userId,
      })
        .select("_id")
        .lean();

      const hiddenSet = new Set(
        [...hiddenUsers, ...usersWhoBlockedMe.map((u) => u._id)].map((id) =>
          id.toString(),
        ),
      );

      filteredStories = filteredStories.filter(
        (story) => !hiddenSet.has(story.author._id.toString()),
      );
    }
  }

  /* -----------------------------
     4️⃣ GROUP BY AUTHOR
  ----------------------------- */
  const grouped = {};

  for (const story of filteredStories) {
    const authorId = story.author._id.toString();

    if (!grouped[authorId]) {
      grouped[authorId] = {
        author: {
          _id: story?.author?._id,
          username: story?.author?.username,
          avatar: story?.author?.avatar,
          firstName: story?.author?.firstName,
          lastName: story?.author?.lastName,
        },
        stories: [],
        latestStoryAt: story?.createdAt, // 🔥 FIRST STORY IS LATEST
      };
    }

    const responseStory = {
      _id: story._id,
      mediaType: story?.mediaType,
      caption: story?.caption,
      createdAt: story?.createdAt,
      expiresAt: story?.expiresAt,
      stats: story?.stats,
    };

    if (story.mediaType === "image") {
      responseStory.image = {
        url: story.image?.url,
        thumbnail: story.image?.thumbnail || null,
      };
    }

    if (story.mediaType === "video") {
      responseStory.video = {
        provider: story?.video?.provider,
        videoId: story?.video?.videoId,
        embedUrl: story?.video?.embedUrl,
        url: story?.video?.url || null,
        thumbnail: story?.video?.thumbnail || null,
        duration: story?.video?.duration || null,
        resolution: story?.video?.resolution || null,
      };
    }

    if (story.sharedPost?.postId) {
      responseStory.sharedPost = {
        postId: story?.sharedPost?.postId,
        preview: story?.sharedPost?.preview,
      };
    }

    grouped[authorId].stories.push(responseStory);
  }

  /* -----------------------------
     5️⃣ STORY ORDER: OLD → NEW
     (img1 → img2 → img3)
  ----------------------------- */
  Object.values(grouped).forEach((group) => {
    group.stories.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  });

  /* -----------------------------
     6️⃣ HYDRATE ONLY VIDEO STORIES
     Same as: hydrateVimeoReel(stories[0])
  ----------------------------- */
  const hydratePromises = [];

  Object.values(grouped)?.forEach((group) => {
    group?.stories?.forEach((story, index) => {
      if (
        story?.mediaType === "video" &&
        story?.video &&
        story?.video?.provider === "vimeo" &&
        story?.video?.videoId
      ) {
        hydratePromises.push(
          hydrateVimeoReel(story).then((hydratedStory) => {
            group.stories[index] = hydratedStory;
          }),
        );
      }
    });
  });

  await Promise.all(hydratePromises);

  /* -----------------------------
     6️⃣ AUTHOR ORDER: LATEST STORY FIRST
  ----------------------------- */
  const finalStories = Object.values(grouped).sort(
    (a, b) => new Date(b.latestStoryAt) - new Date(a.latestStoryAt),
  );

  /* -----------------------------
     7️⃣ RESPONSE
  ----------------------------- */
  res.status(200).json({
    success: true,
    stories: finalStories,
  });
});



export const getFollowingStories = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  // Compute hidden users (blocked + muted)
  const hiddenUsers = [...(user.blockList || []), ...(user.muteList || [])];

  // Get users who have blocked the current user
  const usersWhoBlockedMe = await User.find({
    blockList: req.userId,
  }).select("_id").lean();
  const allHiddenUsers = [...hiddenUsers, ...usersWhoBlockedMe.map((u) => u._id)];

  const stories = await Story.find({
    author: { $in: user.following, $nin: allHiddenUsers },
    expiresAt: { $gt: new Date() },
    isDeleted: false, // 🔒 EXCLUDE SOFT DELETED STORIES
  })
    .sort({ createdAt: -1 })
    .populate("author", "username avatar firstName lastName");

  // Group stories by author
  const groupedStories = {};
  stories.forEach((story) => {
    const authorId = story.author._id.toString();
    if (!groupedStories[authorId]) {
      groupedStories[authorId] = {
        author: story.author,
        stories: [],
      };
    }
    groupedStories[authorId].stories.push(story);
  });

  res.status(200).json({
    success: true,
    data: { stories: Object.values(groupedStories) },
  });
});

export const getUserStories = asyncHandler(async (req, res, next) => {
  const { userId } = req.params;

  const stories = await Story.find({
    author: userId,
    expiresAt: { $gt: new Date() },
    isDeleted: false, // 🔒 EXCLUDE SOFT DELETED STORIES
  })
    .sort({ createdAt: -1 })
    .populate("author", "username avatar firstName lastName");

  res.status(200).json({
    success: true,
    data: { stories },
  });
});

export const viewStory = asyncHandler(async (req, res, next) => {
  const { storyId } = req.params;

  const story = await Story.findById(storyId);

  if (!story) {
    return next(new AppError("Story not found", 404));
  }

  const existingView = story.viewedBy.find((view) =>
    view.userId.equals(req.userId),
  );

  if (!existingView) {
    story.viewedBy.push({ userId: req.userId });
    story.stats.viewsCount += 1;
    await story.save();

    // Create notification
    if (!story.author.equals(req.userId)) {
      const viewer = await User.findById(req.userId);
      await Notification.create({
        recipient: story.author,
        actor: req.userId,
        type: "story_view",
        relatedModel: "Story",
        relatedId: storyId,
        message: `${viewer.username} viewed your story`,
      });
    }
  }

  const populatedStory = await story.populate(
    "author",
    "username avatar firstName lastName",
  );

  res.status(200).json({
    success: true,
    message: "Story viewed successfully",
    data: { story: populatedStory },
  });
});

export const getStoryViewers = asyncHandler(async (req, res, next) => {
  const { storyId } = req.params;

  const story = await Story.findById(storyId).populate(
    "viewedBy.userId",
    "username avatar firstName lastName",
  );

  if (!story) {
    return next(new AppError("Story not found", 404));
  }

  if (!story.author.equals(req.userId)) {
    return next(new AppError("Not authorized to view story viewers", 403));
  }

  res.status(200).json({
    success: true,
    data: { viewers: story.viewedBy },
  });
});

export const deleteStory = asyncHandler(async (req, res, next) => {
  const { storyId } = req.params;

  const story = await Story.findById(storyId);

  if (!story) {
    return next(new AppError("Story not found", 404));
  }

  if (!story.author.equals(req.userId)) {
    return next(new AppError("Not authorized to delete this story", 403));
  }

  // 🔒 SOFT DELETE - Mark as deleted instead of removing from DB
  story.isDeleted = true;
  story.deletedAt = new Date();
  await story.save();

  res.status(200).json({
    success: true,
    message: "Story deleted successfully",
  });
});

// export const createSharedStory = asyncHandler(async (req, res, next) => {
//   const { postId, preview } = req.body;

//   if (!postId) {
//     return next(new AppError("Post ID is required", 400));
//   }

//   // Verify post exists
//   // const post = await Post.findById(postId).populate('author', 'username avatar firstName lastName');
//   // if (!post) {
//   //   return next(new AppError("Post not found", 404));
//   // }

//   let post = await Post.findById(postId).populate(
//     "author",
//     "username avatar firstName lastName",
//   );

//   if (!post) {
//     post = await Reel.findById(postId).populate(
//       "author",
//       "username avatar firstName lastName",
//     );
//   }

//   if (!post) {
//     return next(new AppError("Post or Reel not found", 404));
//   }

//   // Build preview from post if not provided, or use provided preview
//   const storyPreview = preview || {
//     authorName: `${post.author.firstName} ${post.author.lastName}`,
//     authorUsername: post.author.username,
//     authorAvatar: post.author.avatar?.url,
//     caption: post.caption?.substring(0, 100),
//     imageUrl: post.media?.[0]?.url,
//     mediaType: post.media?.[0]?.type,
//   };

//   const storyPayload = {
//     author: req.userId,
//     expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
//     sharedPost: {
//       postId: post._id,
//       preview: storyPreview,
//     },
//   };

//   const story = await Story.create(storyPayload);
//   const populatedStory = await story.populate(
//     "author",
//     "username avatar firstName lastName",
//   );

//   res.status(201).json({
//     success: true,
//     message: "Story created with shared post",
//     data: { story: populatedStory },
//   });
// });

export const createSharedStory = asyncHandler(async (req, res, next) => {
  const { postId, preview } = req.body;

  if (!postId) {
    return next(new AppError("Post ID is required", 400));
  }

  // 1️⃣ Find Post or Reel
  let post = await Post.findById(postId).populate(
    "author",
    "username avatar firstName lastName",
  );

  if (!post) {
    post = await Reel.findById(postId).populate(
      "author",
      "username avatar firstName lastName",
    );
  }

  if (!post) {
    return next(new AppError("Post or Reel not found", 404));
  }

  // 2️⃣ Detect media
  let mediaType = null;
  let image = null;
  let video = null;

  // IMAGE POST
  if (post.media?.[0]?.type === "image") {
    mediaType = "image";
    image = {
      url: post.media[0].url,
      thumbnail: post.media[0].thumbnail || null,
    };
  }

  // VIDEO / REEL (Vimeo)
  if (post.video || post.media?.[0]?.type === "video") {
    mediaType = "video";

    video = {
      provider: post.video?.provider || "vimeo",
      videoId: post.video?.videoId || null,
      embedUrl: post.video?.embedUrl || null,
      url: post.video?.url || null, // HLS may be filled later
      thumbnail: post.video?.thumbnail || null,
      duration: post.video?.duration || null,
      resolution: post.video?.resolution || null,
    };
  }

  if (!mediaType) {
    return next(new AppError("Unsupported post media type", 400));
  }

  // 3️⃣ Build shared post preview
  const storyPreview = preview || {
    authorName: `${post.author.firstName} ${post.author.lastName}`,
    authorUsername: post.author.username,
    authorAvatar: post.author.avatar?.url,
    caption: post.caption?.substring(0, 100) || "",
    imageUrl:
      image?.url || video?.thumbnail || post.media?.[0]?.thumbnail || null,
    mediaType,
  };

  // 4️⃣ Create story payload (ALIGNED WITH getStories)
  const storyPayload = {
    author: req.userId,
    mediaType,
    image,
    video,
    sharedPost: {
      postId: post._id,
      preview: storyPreview,
    },
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  };

  const story = await Story.create(storyPayload);

  const populatedStory = await story.populate(
    "author",
    "username avatar firstName lastName",
  );

  res.status(201).json({
    success: true,
    message: "Story created with shared post",
    data: { story: populatedStory },
  });
});

export const reportStory = asyncHandler(async (req, res, next) => {
  const { storyId } = req.params;
  const { reason, comment = "" } = req.body;

  // Validate reason
  const validReasons = [
    "inappropriate",
    "spam",
    "harassment",
    "hate",
    "copyright",
    "other",
  ];
  if (!reason || !validReasons.includes(reason)) {
    return next(
      new AppError("Invalid report reason provided", 400)
    );
  }

  // Check story exists
  const story = await Story.findById(storyId);
  if (!story) {
    return next(new AppError("Story not found", 404));
  }

  // Check if user already reported this story
  const existingReport = await StoryReport.findOne({
    storyId,
    reportedBy: req.userId,
  });

  if (existingReport) {
    return next(
      new AppError("You have already reported this story", 400)
    );
  }

  // Prevent self-reporting
  if (story.author.equals(req.userId)) {
    return next(new AppError("You cannot report your own story", 400));
  }

  // Create report
  const report = await StoryReport.create({
    storyId,
    reportedBy: req.userId,
    storyAuthorId: story.author,
    reason: sanitizeInput(reason),
    comment: sanitizeInput(comment),
  });

  // 🔒 SOFT DELETE - Remove story from public view after report (optional)
  // This can be toggled based on your moderation strategy
  // story.isDeleted = true;
  // await story.save();

  res.status(201).json({
    success: true,
    message: "Story reported successfully. Thank you for helping keep our community safe.",
    data: { report },
  });
});

export default {
  uploadStory,
  getStories,
  getFollowingStories,
  getUserStories,
  viewStory,
  getStoryViewers,
  deleteStory,
  reportStory,
  createSharedStory,
};
