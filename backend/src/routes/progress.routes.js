import express from "express";
import { updateProgress } from "../controllers/progress.controller.js";
import { protect } from "../middleware/authMiddleware.js";
import { getProgressSummary } from "../controllers/progress.controller.js";

const router = express.Router();

router.post("/update", protect, updateProgress);
router.get("/summary", protect, getProgressSummary);


export default router;
