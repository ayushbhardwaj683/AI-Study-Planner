import express from "express";
import { getAnalyticsOverview } from "../controllers/analytics.controller.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/detailed", protect, getAnalyticsOverview);

export default router;
