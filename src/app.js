import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import mongoose from "mongoose";
import path from "path";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

dayjs.extend(utc);

import config from "./config/config.js";
import { globalLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";
import logger from "./utils/logger.js";

// Routes
import websiteRoutes from "./routes/websiteRoutes.js";
import socialLoginRoutes from "./routes/socialLoginRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import pricingRoutes from "./routes/PricingRoutes.js";
import followRoutes from "./routes/followRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import commentRoutes from "./routes/commentRoutes.js";
import storyRoutes from "./routes/storyRoutes.js";
import reelRoutes from "./routes/reelRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import feedRoutes from "./routes/feedRoutes.js";
import conversationRoutes from "./routes/conversationRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import eventRoutes from "./routes/eventRoute.js";
import webhookRoutes from "./routes/webhookRoutes.js";
import { API_PREFIX } from "./services/const.js";

const app = express();

// Trust proxy
app.set("trust proxy", 1);

// Security middleware
app.use(helmet());

// --- replaced CORS setup: make origin handling explicit and tolerant in dev / non-browser clients ---
/*
  Reason:
  - In development, allow all origins to avoid CORS-related 403s from the cors middleware.
  - Allow requests with no Origin header (Postman, curl, same-origin browser navigations).
  - In production, check configured allowedOrigins but don't throw an error; simply omit CORS headers if not allowed.
*/
const corsOptions = {
  origin: (origin, callback) => {
    // allow if running in dev
    if (config.app.isDev) return callback(null, true);
    // allow non-browser clients (no Origin header)
    if (!origin) return callback(null, true);
    // allow if origin is in allowed list (assumes allowedOrigins is an array)
    const allowed = Array.isArray(config.security.allowedOrigins)
      ? config.security.allowedOrigins
      : [config.security.allowedOrigins];
    if (allowed.includes(origin)) return callback(null, true);
    // do NOT pass an error here â€” just do not enable CORS for this origin
    return callback(null, false);
  },
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use((req, res, next) => {
  // simple request logger to help debug 403s
  logger.info?.(
    `Incoming request: method=${req.method} path=${req.path} ip=${req.ip} origin=${req.headers.origin || "none"}`,
  );
  next();
});

app.use(cors(corsOptions));
// --- end CORS changes ---

// Serve uploads folder
app.use("/uploads", express.static(path.join(process.cwd(), "src/uploads")));

// Body parser
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use(cookieParser());

// Logger
if (config.app.isDev) {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// Health check (enhanced) -- keep this before applying rate limiter so it's always reachable
app.get("/health", (req, res) => {
  const dbState = mongoose?.connection?.readyState ?? null; // 0: disconnected, 1: connected, 2: connecting, 3: disconnecting
  const dbStatus =
    dbState === 1
      ? "connected"
      : dbState === 2
        ? "connecting"
        : dbState === 3
          ? "disconnecting"
          : dbState === 0
            ? "disconnected"
            : "unknown";

  res.status(200).json({
    status: "OK",
    uptime: process.uptime(),
    pid: process.pid,
    env: process.env.NODE_ENV || "unknown",
    db: {
      state: dbState,
      status: dbStatus,
    },
  });
});

app.get("/", async (req, res) => {
  const html = `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Loupenet Backend</title>

    <!-- Inter Font -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

    <style>
      body {
        margin: 0;
        min-height: 100vh;
        font-family: 'Inter', sans-serif;
        background: linear-gradient(135deg, #000000, #111111);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
      }

      .container {
        background: #ffffff;
        padding: 2.8rem 3.2rem;
        border-radius: 20px;
        width: 90%;
        max-width: 540px;
        box-shadow: 0 30px 60px rgba(0,0,0,0.6);
        text-align: center;
        border: 2px solid #D4AF37;
      }

      h1 {
        margin-bottom: 0.6rem;
        font-size: 2.2rem;
        font-weight: 700;
        color: #000000;
      }

      .subtitle {
        color: #444;
        margin-bottom: 2rem;
        font-weight: 500;
      }

      .routes {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      .route {
        padding: 1rem;
        border-radius: 12px;
        background: #000000;
        color: #ffffff;
        font-size: 1rem;
        font-weight: 500;
        border: 1px solid #D4AF37;
      }

      .method {
        font-weight: 600;
        font-size: 0.75rem;
        padding: 0.3rem 0.7rem;
        border-radius: 999px;
        background: #D4AF37;
        color: #000;
        margin-right: 8px;
      }

      .path {
        font-family: monospace;
      }

      .footer {
        margin-top: 2rem;
        font-size: 0.85rem;
        color: #777;
      }

      .brand {
        color: #D4AF37;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <div class="container">
      <h1>🚀 Loupenet Backend</h1>
      <div class="subtitle">Premium API Service is Running Smoothly</div>

      <div class="routes">
        <div class="route">
          <span class="method">STATUS</span>
          <span class="path">Development Ready</span>
        </div>
      </div>

      <div class="footer">
        <span class="brand">Loupenet</span> • Backend Service
      </div>
    </div>
  </body>
  </html>
  `;
  return res.send(html);
});

app.get("/api", (req, res) => {
  return res.status(200).json({
    message: "API root - available routes listed under /api/*",
    env: process.env.NODE_ENV || "unknown",
  });
});

// Apply rate limiting only for API routes (prevents health/root from getting blocked)
// app.use("/api", globalLimiter);

// CORS error handler: if any middleware throws a CORS-related error, return helpful JSON
app.use((err, req, res, next) => {
  if (err && err.message && /CORS|cors/i.test(err.message)) {
    logger.warn?.(
      `CORS error for origin=${req.headers.origin}: ${err.message}`,
    );
    return res.status(403).json({
      success: false,
      message: "CORS policy blocks access from your origin.",
      origin: req.headers.origin || null,
    });
  }
  return next(err);
});

app.get("/auth/facebook", (req, res) => {
  const { code } = req.query;

  res.redirect(`circolink://auth?code=${code}`);
});

// API Routes
app.use(`${API_PREFIX}`, websiteRoutes);
app.use(`${API_PREFIX}/social-login`, socialLoginRoutes);
app.use(`${API_PREFIX}/admin`, adminRoutes);
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/users`, userRoutes);
app.use(`${API_PREFIX}`, pricingRoutes);
app.use(`${API_PREFIX}/follow`, followRoutes);
app.use(`${API_PREFIX}/posts`, postRoutes);
app.use(`${API_PREFIX}/posts/:postId/comments`, commentRoutes);
app.use(`${API_PREFIX}/stories`, storyRoutes);
app.use(`${API_PREFIX}/reels`, reelRoutes);
app.use(`${API_PREFIX}/notifications`, notificationRoutes);
app.use(`${API_PREFIX}/feed`, feedRoutes);
app.use(`${API_PREFIX}/conversations`, conversationRoutes);
app.use(`${API_PREFIX}/messages`, messageRoutes);
app.use(`${API_PREFIX}/events`, eventRoutes);
app.use(`${API_PREFIX}/webhooks`, webhookRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Global error handler
app.use(errorHandler);

export default app;
