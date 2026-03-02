import fs from "fs";
import path from "path";
import {
  generateThumbnail,
  generateVideoThumbnail,
  getVideoDuration,
  uploadToS3,
} from "./s3Upload.js";

const isProd = process.env.NODE_ENV === "production";

/**
 * Build folder path
 * users/userId/year/month/date/type
 */
export const buildPath = ({ userId, type }) => {
  const now = new Date();
  return path.join(
    "users",
    String(userId),
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    type
  );
};

// export const uploadFile = async ({ file, userId, type }) => {
//   const folder = buildPath({ userId, type });

//   if (isProd) {
//     // ☁️ AWS S3
//     return await uploadToS3(file, folder);
//   }

//   // 💾 Local Disk
//   const uploadDir = path.join("src", "uploads", folder);
//   fs.mkdirSync(uploadDir, { recursive: true });

//   const fileName = `${Date.now()}-${file.originalname.replace(/\s+/g, "")}`;
//   const filePath = path.join(uploadDir, fileName);

//   fs.writeFileSync(filePath, file.buffer);

//   return `/uploads/${folder}/${fileName}`.replace(/\\/g, "/");
// };

export const uploadLocal = (buffer, folder, filename) => {
  const dir = path.join("src", "uploads", folder);
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, filename);
  fs.writeFileSync(filePath, buffer);
  return `/uploads/${folder}/${filename}`.replace(/\\/g, "/");
};

export const uploadFile = async ({ file, userId, type }) => {
  const folder = buildPath({ userId, type });

  // const buffer = fs.readFileSync(file.path);
  const buffer = file?.buffer || fs.readFileSync(file?.path);

  const ext = path.extname(file.originalname); // .jpg / .mp4
  const name = path.basename(file.originalname, ext).replace(/\s+/g, "");
  const baseName = `${Date.now()}-${name}${ext}`;

  /* ---------------- MAIN FILE ---------------- */
  const url = uploadLocal(buffer, folder, baseName);

  let thumbnail = null;
  let duration = null;

  /* ---------------- IMAGE ---------------- */
  if (file.mimetype.startsWith("image/")) {
    const thumbBuffer = await generateThumbnail(buffer, 300, 300);

    thumbnail = uploadLocal(
          thumbBuffer,
          `${folder}/thumbnails`,
          `thumb-${Date.now()}-${name}.jpg`
        );
  }

  /* ---------------- VIDEO ---------------- */
  if (file.mimetype.startsWith("video/")) {
    const buffer = file?.buffer;
    // 1️⃣ Save temp video
    const tempVideoPath = `/tmp/${Date.now()}${ext}`;
    fs.writeFileSync(tempVideoPath, buffer);

    // 2️⃣ Duration
    duration = await getVideoDuration(tempVideoPath);

    // 3️⃣ Thumbnail
    const thumbPath = await generateVideoThumbnail(tempVideoPath);

    const thumbBuffer = fs.readFileSync(thumbPath);

    // thumbnail = isProd
    //   ? await uploadToS3(
    //       { buffer: thumbBuffer, mimetype: "image/jpeg" },
    //       `${folder}/thumbnails`
    //     )
    //   : uploadLocal(
    //       thumbBuffer,
    //       `${folder}/thumbnails`,
    //       `thumb-${Date.now()}-${name}.jpg`
    //     );
    uploadLocal(
      thumbBuffer,
      `${folder}/thumbnails`,
      `thumb-${Date.now()}-${name}.jpg`
    );

    // 4️⃣ Cleanup
    fs.unlinkSync(tempVideoPath);
    fs.unlinkSync(thumbPath);
  }

  return {
    url,
    thumbnail,
    mediaType: file.mimetype.startsWith("image") ? "image" : "video",
    duration,
    size: file.size,
    mimeType: file.mimetype,
    createdAt: new Date(),
  };
};
