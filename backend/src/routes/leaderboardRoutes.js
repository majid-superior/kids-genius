import { Router } from "express";
import { getPublicLeaderboard } from "../controllers/leaderboardController.js";

const router = Router();

// Public leaderboard — no authentication required. Any visitor can view top players.
router.get("/", getPublicLeaderboard);

export default router;
