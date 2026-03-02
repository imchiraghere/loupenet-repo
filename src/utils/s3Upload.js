// import AWS from 'aws-sdk';
import config from "../config/config.js";
import logger from "./logger.js";
import sharp from "sharp";
import { execFile } from "child_process";
import ffmpegPath from "ffmpeg-static";
import fs from "fs";
import path from "path";

const s3 = "";
// new AWS.S3({
//   accessKeyId: config.aws.accessKeyId,
//   secretAccessKey: config.aws.secretAccessKey,
//   region: config.aws.region,
// });

export const uploadToS3 = async (file, folder = "media") => {
  try {
    const fileName = `${folder}/${Date.now()}-${file.originalname}`;

    const params = {
      Bucket: config.aws.s3Bucket,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
      ACL: "public-read",
    };

    const result = await s3.upload(params).promise();
    logger.info(`File uploaded to S3: ${result.Location}`);
    return result.Location;
  } catch (error) {
    logger.error("S3 Upload Error:", error);
    throw error;
  }
};

export const generateThumbnail = async (
  imageBuffer,
  width = 300,
  height = 300
) => {
  try {
    const thumbnail = await sharp(imageBuffer)
      .resize(width, height, {
        fit: "cover",
        position: "center",
      })
      .png({ quality: 80 })
      .toBuffer();

    return thumbnail;
  } catch (error) {
    logger.error("Thumbnail Generation Error:", error);
    throw error;
  }
};

export const generateVideoThumbnail = async (videoBuffer) => {
  const tmpDir = path.join(process.cwd(), "tmp");
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);

  const videoPath = path.join(tmpDir, `${Date.now()}.mp4`);
  const thumbPath = path.join(tmpDir, `${Date.now()}.jpg`);

  // write temp video
  fs.writeFileSync(videoPath, videoBuffer);

  await new Promise((resolve, reject) => {
    execFile(
      ffmpegPath,
      [
        "-i",
        videoPath,
        "-ss",
        "00:00:01",
        "-vframes",
        "1",
        "-vf",
        "scale=400:400:force_original_aspect_ratio=decrease",
        thumbPath,
      ],
      (error) => {
        if (error) reject(error);
        else resolve();
      }
    );
  });

  const thumbBuffer = fs.readFileSync(thumbPath);

  // cleanup
  fs.unlinkSync(videoPath);
  fs.unlinkSync(thumbPath);

  return thumbBuffer;
};

export const getVideoDuration = async (buffer) => {
  const tmpDir = "tmp";
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir);

  const videoPath = path.join(tmpDir, `${Date.now()}.mp4`);
  fs.writeFileSync(videoPath, buffer);

  const duration = await new Promise((resolve, reject) => {
    execFile(
      ffprobePath.path,
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        videoPath,
      ],
      (err, stdout) => {
        if (err) reject(err);
        else resolve(Math.round(parseFloat(stdout)));
      }
    );
  });

  fs.unlinkSync(videoPath);
  return duration;
};

export const deleteFromS3 = async (fileUrl) => {
  try {
    const key = fileUrl.split(`${config.aws.s3Bucket}/`)[1];
    await s3.deleteObject({ Bucket: config.aws.s3Bucket, Key: key }).promise();
    logger.info(`File deleted from S3: ${fileUrl}`);
  } catch (error) {
    logger.error("S3 Delete Error:", error);
    throw error;
  }
};

export const getFileExtension = (mimetype) => {
  const extensions = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/mpeg": "mpeg",
  };
  return extensions[mimetype] || "bin";
};

export default {
  uploadToS3,
  generateThumbnail,
  deleteFromS3,
  getFileExtension,
};
