import express from "express";
import { protect, optionalAuth } from "../middleware/auth.js";
// import { uploadMedia, uploadAvatar } from "../utils/multerConfig.js";
import { postLimiter } from "../middleware/rateLimiter.js";
import {
  createPost,
  getPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  savePost,
  unsavePost,
  getSavedPosts,
  getUserPosts,
  restrictPost,
} from "../controllers/postController.js";
import { uploadMedia } from "../middleware/multerMiddleware.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const html = `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Circolink Backend</title>

    <!-- Inter Font -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">

    <style>
      body {
        margin: 0;
        min-height: 100vh;
        font-family: 'Inter', sans-serif;
        background: linear-gradient(135deg, #0F0F17, #D12D20);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
      }

      .container {
        background: rgba(255, 255, 255, 0.08);
        backdrop-filter: blur(14px);
        padding: 2.5rem 3rem;
        border-radius: 18px;
        width: 90%;
        max-width: 520px;
        box-shadow: 0 25px 50px rgba(0,0,0,0.35);
      }

      h1 {
        text-align: center;
        margin-bottom: 0.5rem;
        font-size: 2rem;
        font-weight: 700;
      }

      .subtitle {
        text-align: center;
        opacity: 0.85;
        margin-bottom: 2rem;
      }

      .routes {
        display: flex;
        flex-direction: column;
        gap: 0.8rem;
      }

      .route {
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 0.9rem 1.1rem;
        border-radius: 12px;
        background: rgba(255,255,255,0.12);
        font-size: 0.95rem;
      }

      .method {
        font-weight: 600;
        font-size: 0.75rem;
        padding: 0.25rem 0.6rem;
        border-radius: 999px;
        background: rgba(255,255,255,0.2);
      }

      .path {
        font-family: monospace;
        opacity: 0.9;
      }

      .footer {
        text-align: center;
        margin-top: 1.8rem;
        font-size: 0.8rem;
        opacity: 0.7;
      }
    </style>
  </head>
  <body>
    <div class="container">
      <h1>🚀 Circolink Backend</h1>
      <div class="subtitle">API is running smoothly</div>

      <div class="routes">
        <div class="route">
          <span class="path">POSTS</span>
        </div>
      </div>

      <div class="footer">
        Circolink • Backend Service
      </div>
    </div>
  </body>
  </html>
  `;
  return res.send(html);
}); 

router.post(
  "/create",
  protect,
  postLimiter,
  uploadMedia.array("media"),
  createPost
);
router.get("/:postId", optionalAuth, getPost);
router.get("/user/:userId", optionalAuth, getUserPosts);

router.put("/:postId", protect, updatePost);
router.delete("/:postId", protect, deletePost);

router.post("/:postId/like", protect, likePost);
router.post("/:postId/unlike", protect, unlikePost);
router.post("/:postId/save", protect, savePost);
router.post("/:postId/unsave", protect, unsavePost);
router.post("/:postId/restrict", protect, restrictPost);
router.get("/saved/all", protect, getSavedPosts);

export default router;
