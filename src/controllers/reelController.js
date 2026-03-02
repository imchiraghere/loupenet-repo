import Reel from "../models/Reel.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { buildPath, uploadFile, uploadLocal } from "../utils/uploadService.js";
import { vimeoClient } from "../utils/videoUpload.js";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { vimeoPrivacyMap } from "../services/const.js";
import { getVimeoHlsUrl } from "../services/helper.js";

// export const uploadReel = async (req, res, next) => {
//   console.log("RESS BIDYY :", req?.body);
//   console.log("RESS FILEEE :", req?.file);
//   console.log("RESS FILEEESSS :", req?.files);

//   if (!req.file) {
//     return next(new AppError("No video file provided", 400));
//   }

//   const {
//     caption,
//     music,
//     type,
//     effects = [],
//     visibility = "anybody",
//   } = req.body;

//   // STEP 1: Save buffer to a temp file
//   const tempDir = path.join(process.cwd(), "temp_uploads");
//   if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

//   const fileName = `${uuidv4()}-${req?.file?.originalname}`;
//   const filePath = path.join(tempDir, fileName);

//   // Write buffer to disk
//   fs.writeFileSync(filePath, req?.file?.buffer);

//   console.log("TEMP FILE CREATED :", filePath);

//   let responded = false;

//   vimeoClient.upload(
//     filePath,
//     {
//       name: caption || "Reel Upload",
//       description: "Uploaded from mobile app",
//       privacy: { view: visibility },
//     },
//     function (uri) {
//       if (responded) return;
//       responded = true;

//       const videoId = uri.split("/")[2];
//       fs.unlinkSync(filePath);
//       console.log("VIDEOEO IDD :", videoId);

//       return res.status(201).json({
//         success: true,
//         video_id: videoId,
//         message: "Reel uploaded successfully",
//       });
//     },
//     function (bytesUploaded, bytesTotal) {
//       console.log(`Upload ${((bytesUploaded / bytesTotal) * 100).toFixed(2)}%`);
//     },
//     function (error) {
//       if (responded) return;
//       responded = true;

//       fs.existsSync(filePath) && fs.unlinkSync(filePath);

//       return res.status(500).json({
//         success: false,
//         message: "Upload failed",
//         error: error?.developer_message || error,
//       });
//     }
//   );

//   // const uploadResult = await uploadFile({
//   //   file: req?.file,
//   //   userId: req.userId,
//   //   type: type, // 👈 change to reels / stories / videos
//   // });

//   // const videoUrl = await uploadToS3(req.file, 'reels');

//   const reel = await Reel.create({
//     author: req.userId,
//     video: {
//       url: uploadResult?.url || uploadResult,
//       duration: uploadResult?.duration || 0,
//     },
//     caption: sanitizeInput(caption || ""),
//     music: music ? JSON.parse(music) : undefined,
//     effects: effects || [],
//     visibility,
//   });

//   const populatedReel = await reel.populate(
//     "author",
//     "username avatar firstName lastName"
//   );

//   res.status(201).json({
//     success: true,
//     message: "Reel uploaded successfully",
//     // data: { reel: populatedReel },
//   });
// };

export const uploadReel = async (req, res, next) => {
   console.log("RESS BIDYY :", req?.body);
   console.log("RESS FILEEE :", req?.file);

  if (!req.file) {
    return next(new AppError("No video file provided", 400));
  }

  const { caption, type, visibility = "public" } = req.body;

  const folder = buildPath({ userId: req?.userId, type });

  const vimeoPrivacy = vimeoPrivacyMap[visibility];

  const tempDir = path.join(process.cwd(), "temp_uploads");
  if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

  const fileName = `${uuidv4()}-${req.file.originalname}`;
  const filePath = path.join(tempDir, fileName);

  fs.writeFileSync(filePath, req.file.buffer);

  // const duration = await getVideoDuration(filePath);

  // const thumbPath = await generateVideoThumbnail(tempVideoPath);

  // const thumbBuffer = fs.readFileSync(thumbPath);

  // const thumbnail = uploadLocal(
  //   thumbBuffer,
  //   `${folder}/thumbnails`,
  //   `thumb-${Date.now()}-${fileName}.jpg`
  // );

  vimeoClient.upload(
    filePath,
    {
      name: caption || "Reel Upload",
      privacy: { view: vimeoPrivacy },
    },
    async (uri) => {
      try {
        fs.unlinkSync(filePath);

        const videoId = uri.split("/")[2];

        // const url = await getVimeoHlsUrl(videoId);
        // console.log("VIDEO URL ::", url);

        const reel = await Reel.create({
          author: req.userId,
          video: {
            provider: "vimeo",
            videoId,
            embedUrl: `https://player.vimeo.com/video/${videoId}`,
            // url,
          },
          caption,
          visibility,
          // duration,
          // thumbnail,
        });

        return res.status(201).json({
          success: true,
          video_id: videoId,
          reel,
        });
      } catch (err) {
        next(err);
      }
    },
    null,
    (error) => {
      fs.existsSync(filePath) && fs.unlinkSync(filePath);
      return next(error);
    }
  );
};

export const getReels = asyncHandler(async (req, res, next) => {
  const { cursor } = req?.query;
  const userId = req?.query?.userId || req?.user?._id;

  console.log("REQ USER ID :", userId);

  const query = {
    author: userId,
    isDeleted: false,
  };

  if (cursor) {
    query._id = { $lt: cursor };
  }

  const reels = await Reel.find(query)
    .sort({ _id: -1 })
    .limit(21)
    .populate("author", "username avatar firstName lastName")
    .populate("likes.userId", "username avatar");

  // STEP 1: Attach / Update Vimeo HLS URL (Only once per reel)
  const updatedReels = await Promise.all(
    reels?.map(async (reel) => {
      if (reel.video?.provider === "vimeo" && reel.video?.videoId) {
        // Fetch HLS link from Vimeo
        const hlsUrl = await getVimeoHlsUrl(reel?.video?.videoId);

        console.log("HLSURL :", hlsUrl);

        if (hlsUrl) {
          reel.video.url = hlsUrl.url;
          reel.video.thumbnail = hlsUrl.thumbnail;
          await reel.save(); // store in DB
        }
      }
      return reel;
    })
  );

  // STEP 2: Pagination (hasMore)
  const hasMore = updatedReels.length > 20;
  const data = hasMore ? updatedReels.slice(0, -1) : updatedReels;
  const nextCursor = hasMore ? data[data.length - 1]._id : null;

  res.status(200).json({
    success: true,
    data: { reels: data, hasMore, nextCursor },
  });
});

export const getFollowingReels = asyncHandler(async (req, res, next) => {
  const { cursor } = req.query;

  const user = await User.findById(req.userId);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  const query = {
    author: { $in: user.following },
    visibility: "public",
    isDeleted: false,
  };
  if (cursor) {
    query._id = { $lt: cursor };
  }

  const reels = await Reel.find(query)
    .sort({ _id: -1 })
    .limit(21)
    .populate("author", "username avatar firstName lastName");

  const hasMore = reels.length > 20;
  const data = hasMore ? reels.slice(0, -1) : reels;
  const nextCursor = hasMore ? data[data.length - 1]?._id : null;

  res.status(200).json({
    success: true,
    data: { reels: data, hasMore, nextCursor },
  });
});

export const likeReel = asyncHandler(async (req, res, next) => {
  const { reelId } = req.params;

  const reel = await Reel.findById(reelId);

  if (!reel || reel.isDeleted) {
    return next(new AppError("Reel not found", 404));
  }

  const existingLike = reel.likes.find((like) =>
    like.userId.equals(req.userId)
  );

  if (existingLike) {
    return next(new AppError("You have already liked this reel", 400));
  }

  reel.likes.push({ userId: req.userId });
  reel.stats.likesCount += 1;
  await reel.save();

  // Create notification
  if (!reel.author.equals(req.userId)) {
    const liker = await User.findById(req.userId);
    await Notification.create({
      recipient: reel.author,
      actor: req.userId,
      type: "like",
      relatedModel: "Reel",
      relatedId: reelId,
      message: `${liker.username} liked your reel`,
    });
  }

  res.status(200).json({
    success: true,
    message: "Reel liked successfully",
  });
});

export const unlikeReel = asyncHandler(async (req, res, next) => {
  const { reelId } = req.params;

  const reel = await Reel.findById(reelId);

  if (!reel || reel.isDeleted) {
    return next(new AppError("Reel not found", 404));
  }

  reel.likes = reel.likes.filter((like) => !like.userId.equals(req.userId));
  reel.stats.likesCount = Math.max(0, reel.stats.likesCount - 1);
  await reel.save();

  res.status(200).json({
    success: true,
    message: "Reel unliked successfully",
  });
});

export const shareReel = asyncHandler(async (req, res, next) => {
  const { reelId } = req.params;

  const reel = await Reel.findById(reelId);

  if (!reel || reel.isDeleted) {
    return next(new AppError("Reel not found", 404));
  }

  const existingShare = reel.shares.find((share) =>
    share.userId.equals(req.userId)
  );

  if (existingShare) {
    return next(new AppError("You have already shared this reel", 400));
  }

  reel.shares.push({ userId: req.userId });
  reel.stats.sharesCount += 1;
  await reel.save();

  res.status(200).json({
    success: true,
    message: "Reel shared successfully",
  });
});

export const saveReel = asyncHandler(async (req, res, next) => {
  const { reelId } = req.params;

  const reel = await Reel.findById(reelId);

  if (!reel || reel.isDeleted) {
    return next(new AppError("Reel not found", 404));
  }

  const existingSave = reel.savedBy.find((save) =>
    save.userId.equals(req.userId)
  );

  if (existingSave) {
    return next(new AppError("Reel already saved", 400));
  }

  reel.savedBy.push({ userId: req.userId });
  reel.stats.savesCount += 1;
  await reel.save();

  res.status(200).json({
    success: true,
    message: "Reel saved successfully",
  });
});

export const unsaveReel = asyncHandler(async (req, res, next) => {
  const { reelId } = req.params;

  const reel = await Reel.findById(reelId);

  if (!reel || reel.isDeleted) {
    return next(new AppError("Reel not found", 404));
  }

  reel.savedBy = reel.savedBy.filter((save) => !save.userId.equals(req.userId));
  reel.stats.savesCount = Math.max(0, reel.stats.savesCount - 1);
  await reel.save();

  res.status(200).json({
    success: true,
    message: "Reel unsaved successfully",
  });
});

export const deleteReel = asyncHandler(async (req, res, next) => {
  const { reelId } = req.params;

  const reel = await Reel.findById(reelId);

  if (!reel || reel.isDeleted) {
    return next(new AppError("Reel not found", 404));
  }

  if (!reel.author.equals(req.userId)) {
    return next(new AppError("Not authorized to delete this reel", 403));
  }

  // Soft delete: mark as deleted instead of removing
  reel.isDeleted = true;
  await reel.save();

  res.status(200).json({
    success: true,
    message: "Reel deleted successfully",
  });
});

export default {
  uploadReel,
  getReels,
  getFollowingReels,
  likeReel,
  unlikeReel,
  shareReel,
  saveReel,
  unsaveReel,
  deleteReel,
};
