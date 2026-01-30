

import express from "express";
import { getSubjects, toggleTopicStatus, deleteSubject } from "../controllers/subject.controller.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, getSubjects);
router.post("/toggle-topic", protect, toggleTopicStatus);


router.delete("/:id", protect, deleteSubject);

export default router;