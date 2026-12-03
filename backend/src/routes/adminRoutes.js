import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/authMiddleware.js";
import {
  getAdminAnalytics,
  listUsers,
  updateUserByAdmin,
  setUserStatusByAdmin,
  resetUserPasswordByAdmin,
  listAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  setCategoryStatusByAdmin,
  listAdminQuestions,
  createAdminQuestion,
  updateAdminQuestion,
  setQuestionStatusByAdmin,
} from "../controllers/adminController.js";
import {
  getAdminSettings,
  updateAdminSettings,
} from "../controllers/settingsController.js";

const router = Router();

router.use(requireAuth, requireAdmin);

// Dashboard analytics & leaderboard
router.get("/analytics", getAdminAnalytics);

// User management (active/deactive & password reset — no hard delete)
router.get("/users", listUsers);
router.put("/users/:email", updateUserByAdmin);
router.patch("/users/:email/status", setUserStatusByAdmin);
router.post("/users/:email/reset-password", resetUserPasswordByAdmin);

// Quiz topic (category) management (active/deactive — no hard delete)
router.get("/categories", listAdminCategories);
router.post("/categories", createAdminCategory);
router.put("/categories/:id", updateAdminCategory);
router.patch("/categories/:id/status", setCategoryStatusByAdmin);

// Quiz question management (active/deactive — no hard delete)
router.get("/questions", listAdminQuestions);
router.post("/questions", createAdminQuestion);
router.put("/questions/:id", updateAdminQuestion);
router.patch("/questions/:id/status", setQuestionStatusByAdmin);

// Quiz settings management
router.get("/settings", getAdminSettings);
router.put("/settings", updateAdminSettings);

export default router;
