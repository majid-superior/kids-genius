import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getUserDashboard,
  recordQuizAttempt,
  syncGuestProgress,
  updateProfile,
  changePassword,
} from "../controllers/userController.js";

const router = Router();

router.use(requireAuth);

router.get("/dashboard", getUserDashboard);
router.post("/attempts", recordQuizAttempt);
router.post("/sync-guest", syncGuestProgress);
router.put("/profile", updateProfile);
router.put("/password", changePassword);

export default router;
