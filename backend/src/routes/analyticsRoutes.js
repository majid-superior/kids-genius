import { Router } from "express";
import {
  recordVisit,
  recordGuestAttempt,
} from "../controllers/analyticsController.js";

const router = Router();

router.post("/visit", recordVisit);
router.post("/guest-attempt", recordGuestAttempt);

export default router;
