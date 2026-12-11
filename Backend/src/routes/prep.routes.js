const express = require("express");
const { resumeUpload } = require("../middleware/resumeUpload.middleware");
const { experienceUpload } = require("../middleware/experienceUpload.middleware");
const { uploadLimiter } = require("../middleware/rateLimit.middleware");
const { authMiddleware, roleMiddleware } = require("../middleware/auth.middleware");
const {
    listQuestions, submitAttempt, listAttempts, getProgress, getCatalog,
    createMockSession, listMockSessions, getMockSession, finishMockSession,
    listStories, createStory, updateStory, deleteStory, jobMatch,
    startAptitudeTest, submitAptitudeTest, getAptitudeTest, listAptitudeTests,
    extractExperience, saveExperience, listExperiences, getExperience, deleteExperience,
} = require("../controller/prep.controller");

const router = express.Router();
const student = [authMiddleware, roleMiddleware("student")];

router.get("/catalog", ...student, getCatalog);
router.get("/questions", ...student, listQuestions);
router.post("/questions/:id/attempts", ...student, submitAttempt);
router.get("/attempts", ...student, listAttempts);
router.get("/progress", ...student, getProgress);

// Mock interviews
router.post("/mock", ...student, createMockSession);
router.get("/mock", ...student, listMockSessions);
router.get("/mock/:id", ...student, getMockSession);
router.post("/mock/:id/finish", ...student, finishMockSession);

// Story bank for behavioural questions
router.get("/stories", ...student, listStories);
router.post("/stories", ...student, createStory);
router.put("/stories/:id", ...student, updateStory);
router.delete("/stories/:id", ...student, deleteStory);

// Prepare for a job: compare a listing or pasted description with the resume (read in memory, never stored)
router.post("/job-match", ...student, uploadLimiter, resumeUpload, jobMatch);

// Timed aptitude / online test practice
router.post("/aptitude", ...student, startAptitudeTest);
router.get("/aptitude", ...student, listAptitudeTests);
router.get("/aptitude/:id", ...student, getAptitudeTest);
router.post("/aptitude/:id/submit", ...student, submitAptitudeTest);

// Interview experiences: paste a write-up, review the questions found, save them as your own
router.post("/experiences/extract", ...student, uploadLimiter, experienceUpload, extractExperience);
router.post("/experiences", ...student, saveExperience);
router.get("/experiences", ...student, listExperiences);
router.get("/experiences/:id", ...student, getExperience);
router.delete("/experiences/:id", ...student, deleteExperience);

module.exports = router;
