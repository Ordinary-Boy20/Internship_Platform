const express = require("express");
const { authMiddleware, roleMiddleware } = require("../middleware/auth.middleware");
const { getAiStatus, draftAnswer, applicantSummary } = require("../controller/ai.controller");

const router = express.Router();

router.get("/status", authMiddleware, getAiStatus);

// Student: draft an answer to an application question
router.post("/draft-answer", authMiddleware, roleMiddleware("student"), draftAnswer);

// Admin: AI screening insight for one applicant
router.post("/applicant-summary", authMiddleware, roleMiddleware("admin"), applicantSummary);

module.exports = router;
