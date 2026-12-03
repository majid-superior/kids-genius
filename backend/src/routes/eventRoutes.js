import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import {
  getEventBanner,
  getEventShareImage,
  getEventSharePage,
  getPublicEventsHub,
  getPublicEventBySlug,
  joinEvent,
  recordFbShareClick,
  submitFacebookShareProof,
  trackEventShareVisit,
} from "../controllers/eventController.js";

const router = Router();

// Public & optional-auth endpoints
router.get("/banner", getEventBanner);
router.get("/", getPublicEventsHub);
router.get("/:slug/image", getEventShareImage);
router.get("/:slug/share", getEventSharePage);
router.get("/:slug", getPublicEventBySlug);
router.post("/:slug/track-share-visit", trackEventShareVisit);

// Registered user participation & Facebook share verification endpoints
router.post("/:slug/join", requireAuth, joinEvent);
router.post("/:slug/fb-share-click", requireAuth, recordFbShareClick);
router.post("/:slug/verify-share", requireAuth, submitFacebookShareProof);

export default router;
