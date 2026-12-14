const express = require("express");
const { authMiddleware, roleMiddleware } = require("../middleware/auth.middleware");
const { queryLimiter, aiLimiter } = require("../middleware/rateLimit.middleware");
const c = require("../controller/tracks.controller");

const router = express.Router();
const student = [authMiddleware, roleMiddleware("student")];

router.get("/", ...student, c.getOverview);
router.get("/tables", ...student, queryLimiter, c.getTables);
router.post("/answer", ...student, queryLimiter, c.answerItem);
router.post("/tests", ...student, c.startTest);
router.get("/tests/:id", ...student, c.getTest);
router.post("/tests/:id/submit", ...student, c.submitTest);
router.get("/roadmap/:track", ...student, c.getRoadmap);
router.post("/roadmap/:track", ...student, queryLimiter, c.tickRoadmap);
router.post("/lessons/:track/:module/:id", ...student, queryLimiter, c.tickLesson);
router.post("/lessons/:track/:module/:id/ask", ...student, aiLimiter, c.askDoubt);
router.get("/:track/:module", ...student, c.getModule);

module.exports = router;
