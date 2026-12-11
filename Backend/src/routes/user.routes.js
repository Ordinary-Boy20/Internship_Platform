const express = require("express");
const { authMiddleware, roleMiddleware } = require("../middleware/auth.middleware");
const { getUserProfile, updateUserProfile, parseResume } = require("../controller/user.controller");
const { resumeUpload } = require("../middleware/resumeUpload.middleware");
const { uploadLimiter } = require("../middleware/rateLimit.middleware");

const router = express.Router();

// Get user profile
router.get("/profile", authMiddleware, roleMiddleware("student"), getUserProfile);

// Update user profile
router.patch("/profile", authMiddleware, roleMiddleware("student"), updateUserProfile);

// Read skills from an uploaded resume (PDF, DOCX or TXT)
router.post("/resume", authMiddleware, roleMiddleware("student"), uploadLimiter, resumeUpload, parseResume);

module.exports = router;
