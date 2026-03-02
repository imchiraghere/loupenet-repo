import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../../.env") });

// Validate required environment variables on startup
const validateRequiredEnvVars = () => {
  const required = [
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0 && process.env.NODE_ENV === "production") {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. ` +
        "Please check your .env file or environment configuration."
    );
  }

  // Warn in development if secrets are missing
  if (missing.length > 0) {
    console.warn(
      `[CONFIG WARNING] Missing environment variables: ${missing.join(", ")}. ` +
        "Using fallback values for development only."
    );
  }
};

validateRequiredEnvVars();

// Generate secure fallback for development only (never use in production)
const getDevFallback = (name) => {
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${name} is required in production`);
  }
  return `dev-only-${name}-${Date.now()}`;
};

export const config = {
  app: {
    nodeEnv: process.env.NODE_ENV || "development",
    port: parseInt(process.env.PORT || "5000", 10),
    isDev: process.env.NODE_ENV !== "production",
    BASE_URL: process.env.BASE_URL,
    API_BASE_URL: process.env.API_BASE_URL,
  },
  db: {
    mongoUri: process.env.MONGODB_URI || "mongodb://localhost:27017/circolink",
  },
  jwt: {
    accessSecret:
      process.env.JWT_ACCESS_SECRET || getDevFallback("JWT_ACCESS_SECRET"),
    refreshSecret:
      process.env.JWT_REFRESH_SECRET || getDevFallback("JWT_REFRESH_SECRET"),
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || "15m",
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || "7d",
    emailVerifySecret:
      process.env.JWT_EMAIL_VERIFY_SECRET ||
      getDevFallback("JWT_EMAIL_VERIFY_SECRET"),
    resetPasswordSecret:
      process.env.JWT_RESET_PASSWORD_SECRET ||
      getDevFallback("JWT_RESET_PASSWORD_SECRET"),
  },
  email: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587", 10),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    fromName: process.env.SMTP_FROM_NAME,
    fromEmail: process.env.SMTP_FROM_EMAIL,
  },
  aws: {
    region: process.env.AWS_REGION,
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    s3Bucket: process.env.AWS_S3_BUCKET,
  },
  cloudinary: {
    name: process.env.CLOUDINARY_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  social: {
    google: {
      // Google Sign-In
      AUTH_URL: process.env.GOOGLE_AUTH_URL,
      TOKEN_URL: process.env.GOOGLE_TOKEN_URL,
      USERINFO_URL: process.env.GOOGLE_USERINFO_URL,

      GOOGLE_IOS_CLIENT_ID: process.env.GOOGLE_IOS_CLIENT_ID,
      GOOGLE_ANDROID_CLIENT_ID:process.env.GOOGLE_ANDROID_CLIENT_ID,

      // Google Credentails
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
    facebook: {
      appId: process.env.FACEBOOK_APP_ID,
      appSecret: process.env.FACEBOOK_APP_SECRET,
    },
    apple: {
      appId: process.env.APPLE_APP_ID,
      appSecret: process.env.APPLE_APP_SECRET,
    },
  },
  vimeo: {
    VIMEO_CLIENT_ID: process.env.VIMEO_CLIENT_ID,
    VIMEO_CLIENT_SECRET: process.env.VIMEO_CLIENT_SECRET,
    VIMEO_ACCESS_TOKEN: process.env.VIMEO_ACCESS_TOKEN,
  },
  rateLimiting: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || "15", 10) * 60 * 1000,
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || "100", 10),
  },
  security: {
    allowedOrigins: (
      process.env.ALLOWED_ORIGINS || "http://localhost:3000"
    ).split(","),
    secureCookies: process.env.SECURE_COOKIES === "true",
  },
  logging: {
    level: process.env.LOG_LEVEL || "info",
  },
  pagination: {
    defaultPageSize: parseInt(process.env.DEFAULT_PAGE_SIZE || "20", 10),
    maxPageSize: parseInt(process.env.MAX_PAGE_SIZE || "100", 10),
  },
};

export default config;
