const express = require('express');
const { applyToInternship, getMyApplication, getApplicantsForInternship, updateApplicationStatus, bulkUpdateStage } = require('../controller/application.controller');
const {  authMiddleware, roleMiddleware } = require('../middleware/auth.middleware');


const router = express.Router();

// Apply to an internship
router.post("/",authMiddleware, roleMiddleware("student") ,applyToInternship);

// Get the application of the logged in student
router.get("/my", authMiddleware, roleMiddleware("student"), getMyApplication);

// All applicants for that internship
router.get("/internship/:id", authMiddleware, roleMiddleware("admin"), getApplicantsForInternship);


router.patch("/internship/:id/stage", authMiddleware, roleMiddleware("admin"), bulkUpdateStage);

router.patch("/:id/status", authMiddleware, roleMiddleware("admin"), updateApplicationStatus);


module.exports = router;