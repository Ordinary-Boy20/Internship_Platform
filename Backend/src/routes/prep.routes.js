const express = require("express");
const { resumeUpload } = require("../middleware/resumeUpload.middleware");
const { experienceUpload } = require("../middleware/experienceUpload.middleware");
const { uploadLimiter, renderLimiter, aiLimiter, queryLimiter } = require("../middleware/rateLimit.middleware");
const { authMiddleware, roleMiddleware } = require("../middleware/auth.middleware");
const {
    getCompany, commToday, commSummary, commCreate, commDelete, commAnswers, commSaveOwn, commDeleteOwn, internsList, internsSave, internsCreate, internsDelete, getCompanyInsights, buildCompanyInsights, listQuestions, submitAttempt, listAttempts, getProgress, getCatalog,
    createMockSession, listMockSessions, getMockSession, finishMockSession, answerMockTurn,
    listStories, createStory, updateStory, deleteStory, jobMatch,
    startAptitudeTest, submitAptitudeTest, getAptitudeTest, listAptitudeTests,
    extractExperience, saveExperience, listExperiences, getExperience, deleteExperience,
    createPlan, listPlans, getPlan, updatePlan, toggleTask, deletePlan, aiResumeSummary, aiResumeBullets, tailorResume, importResume, listResumes, createResume, getResume, updateResume, deleteResume, renderResume,
} = require("../controller/prep.controller");

const router = express.Router();
const student = [authMiddleware, roleMiddleware("student")];

router.get("/catalog", ...student, getCatalog);
router.get("/companies/:slug", ...student, getCompany);
// Daily communication practice: a prompt a day, automatic feedback, streak and trend
router.get("/comm/today", ...student, commToday);
router.get("/comm/summary", ...student, commSummary);
router.post("/comm/entries", ...student, queryLimiter, commCreate);
router.delete("/comm/entries/:id", ...student, commDelete);
router.get("/comm/answers/:promptId", ...student, commAnswers);
router.put("/comm/answers/:promptId", ...student, queryLimiter, commSaveOwn);
router.delete("/comm/answers/:promptId", ...student, commDeleteOwn);

// Internship tracker: researched targets (Hyderabad first) with prep packs, and the student's own progress on each
router.get("/interns", ...student, internsList);
router.post("/interns", ...student, queryLimiter, internsCreate);
router.put("/interns/:targetId", ...student, queryLimiter, internsSave);
router.delete("/interns/:targetId", ...student, internsDelete);
// Company research from public posts (Reddit, web search), saved for 30 days
router.get("/company-insights", ...student, getCompanyInsights);
router.post("/company-insights", ...student, aiLimiter, buildCompanyInsights);
router.get("/questions", ...student, listQuestions);
router.post("/questions/:id/attempts", ...student, submitAttempt);
router.get("/attempts", ...student, listAttempts);
router.get("/progress", ...student, getProgress);

// Mock interviews
router.post("/mock", ...student, createMockSession);
router.get("/mock", ...student, listMockSessions);
router.get("/mock/:id", ...student, getMockSession);
router.post("/mock/:id/turns/:turnId", ...student, renderLimiter, answerMockTurn);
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
// Resume builder (resume files are read in memory and never stored; the structured resume is saved)
router.post("/resumes/import", ...student, uploadLimiter, resumeUpload, importResume);
router.post("/resumes/render", ...student, renderLimiter, renderResume);
router.post("/resumes/tailor", ...student, renderLimiter, tailorResume);
router.post("/plans", ...student, renderLimiter, createPlan);
router.get("/plans", ...student, listPlans);
router.get("/plans/:id", ...student, getPlan);
router.patch("/plans/:id", ...student, updatePlan);
router.patch("/plans/:id/tasks/:taskId", ...student, toggleTask);
router.delete("/plans/:id", ...student, deletePlan);
router.post("/resumes/ai/summary", ...student, aiLimiter, aiResumeSummary);
router.post("/resumes/ai/bullets", ...student, aiLimiter, aiResumeBullets);
router.get("/resumes", ...student, listResumes);
router.post("/resumes", ...student, createResume);
router.get("/resumes/:id", ...student, getResume);
router.put("/resumes/:id", ...student, updateResume);
router.delete("/resumes/:id", ...student, deleteResume);

router.post("/experiences/extract", ...student, uploadLimiter, experienceUpload, extractExperience);
router.post("/experiences", ...student, saveExperience);
router.get("/experiences", ...student, listExperiences);
router.get("/experiences/:id", ...student, getExperience);
router.delete("/experiences/:id", ...student, deleteExperience);

module.exports = router;
