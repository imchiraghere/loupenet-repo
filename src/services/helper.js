import axios from "axios";
import config from "../config/config.js";
import dayjs from "dayjs";

export const normalizeArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.flatMap((v) => {
      if (typeof v === "string" && v.startsWith("[")) {
        try {
          return JSON.parse(v);
        } catch {
          return [];
        }
      }
      return v;
    });
  }
  return [];
};

// Get base URL for constructing absolute URLs
export const getBaseUrl = (req) => {
  return process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
};

// Attach full media URLs to post media and author avatar
export const attachFullMediaUrl = (req, post) => {
  const baseUrl = getBaseUrl(req);

  const withBase = (url) => {
    if (!url) return null;
    return url.startsWith("http") ? url : `${baseUrl}${url}`;
  };

  // media
  post.media = post.media.map((m) => ({
    ...(m.toObject?.() || m),
    url: withBase(m.url),
    thumbnail: withBase(m.thumbnail),
  }));

  // author avatar
  if (post.author?.avatar) {
    post.author.avatar = {
      ...post.author.avatar,
      url: withBase(post.author.avatar.url),
      thumbnail: withBase(post.author.avatar.thumbnail),
    };
  }

  return post;
};

export const getVimeoHlsUrl = async (videoId) => {
  try {
    const res = await axios.get(`https://api.vimeo.com/videos/${videoId}`, {
      headers: {
        Authorization: `Bearer ${config?.vimeo?.VIMEO_ACCESS_TOKEN}`, // Your Vimeo Access Token
      },
    });

    // console.log("RESS DATAT:", res?.data);

    const data = await res?.data;

    return {
      url: data?.play?.hls?.link || null,
      thumbnail: data?.pictures?.base_link,
    };
  } catch (err) {
    console.log("Vimeo Error :", err);
    return null;
  }
};

export const hydrateVimeoReel = async (reel) => {
  // Always fetch fresh URL for Vimeo videos (URLs expire!)
  if (reel?.video?.provider === "vimeo" && reel?.video?.videoId) {
    const hls = await getVimeoHlsUrl(reel.video.videoId);

    console.log("HLS Result for", reel.video.videoId, ":", hls);

    if (hls?.url) {
      reel.video.url = hls.url;
      reel.video.thumbnail = hls.thumbnail || null;
      // Don't save to DB - URLs expire, always fetch fresh
    }
  }

  return reel;
};


/**
 * Validate date range and return UTC-safe Date objects
 */
export const validateDateRange = (startDate, endDate) => {
  const start = dayjs.utc(startDate, "YYYY-MM-DD", true);
  const end = dayjs.utc(endDate, "YYYY-MM-DD", true);

  if (!start.isValid()) {
    return { valid: false, error: "Invalid startDate" };
  }

  if (!end.isValid()) {
    return { valid: false, error: "Invalid endDate" };
  }

  if (end.isBefore(start)) {
    return { valid: false, error: "endDate cannot be before startDate" };
  }

  return {
    valid: true,
    start: start.startOf("day").toDate(),
    end: end.endOf("day").toDate(),
  };
};

export const isValidTime = (time) => {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
};
