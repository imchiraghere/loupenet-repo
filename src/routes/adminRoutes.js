import express from "express";
import { verifyAdmin } from "../middleware/auth.js";
import {
  adminlogin,
  adminlogOut,
  getAllUsers,
  getSingleUser,
  getUserDetails,
  updateUserBlockStatus,
  updateUserDeleteStatus,
} from "../controllers/adminController.js";

const router = express.Router();

router.post("/login", adminlogin);
router.get("/logout", adminlogOut);
router.get("/get-admin", verifyAdmin, getUserDetails);
router.get("/getAllUsers", verifyAdmin, getAllUsers);
router.get("/getUser/:id", verifyAdmin, getSingleUser);
// router.get("/stats", protect, userStats);
// router.get("/:id", protect, getUserDetails);
router.patch("/block/:id", verifyAdmin, updateUserBlockStatus);
router.patch("/delete_user/:id", verifyAdmin, updateUserDeleteStatus);
// router.patch("/activate/:id", protect, toggleActiveUser);
// router.delete("/:id", protect, deleteUser);

export default router;
