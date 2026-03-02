// import multer from 'multer';
// import path from 'path';
// import { fileURLToPath } from 'url';

// const __dirname = path.dirname(fileURLToPath(import.meta.url));

// const storage = multer.memoryStorage();

// const fileFilter = (req, file, cb) => {
//   const allowedMimeTypes = [
//     'image/jpeg',
//     'image/png',
//     'image/gif',
//     'image/webp',
//     'video/mp4',
//     'video/mpeg',
//     'video/quicktime',
//   ];

//   const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.mov', '.mpeg'];

//   const ext = path.extname(file.originalname).toLowerCase();
//   const isValidExt = allowedExtensions.includes(ext);
//   const isValidMime = allowedMimeTypes.includes(file.mimetype);

//   if (isValidExt && isValidMime) {
//     cb(null, true);
//   } else {
//     cb(new Error('Invalid file format'));
//   }
// };

// const limits = {
//   fileSize: 100 * 1024 * 1024, // 100MB for videos
// };

// export const uploadMedia = multer({
//   storage,
//   fileFilter,
//   limits,
// });

// export const uploadAvatar = multer({
//   storage: multer.memoryStorage(),
//   fileFilter: (req, file, cb) => {
//     const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
//     if (allowedMimeTypes.includes(file.mimetype)) {
//       cb(null, true);
//     } else {
//       cb(new Error('Only image files are allowed'));
//     }
//   },
//   limits: {
//     fileSize: 5 * 1024 * 1024, // 5MB
//   },
// });

// export default { uploadMedia, uploadAvatar };

import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Ensure directory exists
 */
const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
};

/**
 * Build upload path
 * uploads/users/userId/year/month/date/type
 */
const getUploadPath = (req) => {
  const userId = String(req.userId); // ✅ FIX
  const type = req.uploadType || "profile";

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const date = String(now.getDate()).padStart(2, "0");

  const uploadPath = path.join(
    process.cwd(),
    "src",
    "uploads",
    "users",
    userId,
    String(year),
    month,
    date,
    type
  );

  ensureDir(uploadPath);
  return uploadPath;
};

/**
 * Disk Storage
 */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = getUploadPath(req);
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/\s+/g, "");
    cb(null, `${Date.now()}-${cleanName}`);
  },
});

/**
 * Common File Filter
 */
const mediaFileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "video/mp4",
    "video/mpeg",
    "video/quicktime",
  ];

  const allowedExtensions = [
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".webp",
    ".mp4",
    ".mov",
    ".mpeg",
  ];

  const ext = path.extname(file.originalname).toLowerCase();
  const isValidExt = allowedExtensions.includes(ext);
  const isValidMime = allowedMimeTypes.includes(file.mimetype);

  if (isValidExt && isValidMime) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file format"));
  }
};

/**
 * Avatar Only Filter
 */
const avatarFileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"));
  }
};

export const uploadMedia = multer({
  storage,
  fileFilter: mediaFileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB
  },
});

export const uploadAvatar = multer({
  storage,
  fileFilter: avatarFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

export default {
  uploadMedia,
  uploadAvatar,
};
