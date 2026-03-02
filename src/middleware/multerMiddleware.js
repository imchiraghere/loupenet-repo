// import multer from "multer";
// import path from "path";

// /**
//  * Memory storage (required for S3 + local switch)
//  */
// const storage = multer.memoryStorage();

// /**
//  * Media file filter
//  */
// const mediaFileFilter = (req, file, cb) => {
//   const allowedMimeTypes = [
//     "image/jpeg",
//     "image/png",
//     "image/gif",
//     "image/webp",
//     "video/mp4",
//     "video/mpeg",
//     "video/quicktime",
//   ];

//   const ext = path.extname(file.originalname).toLowerCase();
//   const allowedExt = [
//     ".jpg",
//     ".jpeg",
//     ".png",
//     ".gif",
//     ".webp",
//     ".mp4",
//     ".mov",
//     ".mpeg",
//   ];

//   if (allowedMimeTypes.includes(file.mimetype) && allowedExt.includes(ext)) {
//     cb(null, true);
//   } else {
//     cb(new Error("Invalid media file"));
//   }
// };

// export const uploadMedia = multer({
//   storage,
//   fileFilter: mediaFileFilter,
//   limits: {
//     fileSize: 100 * 1024 * 1024, // 100MB
//   },
// });


import multer from "multer";
import path from "path";

/**
 * Memory storage (required for S3 + local switch)
 */
const storage = multer.memoryStorage();

/**
 * Media file filter
 */
const mediaFileFilter = (req, file, cb) => {
  console.log("FILE MIME:", file.mimetype);
  console.log("FILE NAME:", file.originalname);

  const allowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/heic",
    "video/mp4",
    "video/mpeg",
    "video/quicktime",
    "video/3gpp",
    "application/octet-stream", // Android fallback
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid media file"));
  }
};

export const uploadMedia = multer({
  storage,
  fileFilter: mediaFileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
});

