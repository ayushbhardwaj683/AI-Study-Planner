

import express from "express";
import { generatePlanFromSyllabus, getPlans, markTopicComplete } from "../controllers/planner.controller.js";
import { protect } from "../middleware/authMiddleware.js";
import upload from "../config/multer.js";

const router = express.Router();

router.get("/", protect, getPlans);
router.post("/upload-syllabus", protect, upload.single("file"), generatePlanFromSyllabus);
router.post("/complete-topic", protect, markTopicComplete); // 🔥 New Route

export default router;