const express = require('express');

const { authMiddleware, roleMiddleware } = require('../middleware/auth.middleware');
const { createInternship, getAllInternship, getInternshipById } = require('../controller/internship.controller');

const router = express.Router();

router.post("/", authMiddleware, roleMiddleware("admin"), createInternship);
router.get("/", authMiddleware, roleMiddleware("student", "admin"), getAllInternship);
router.get("/:id", authMiddleware, roleMiddleware("student", "admin"), getInternshipById);

module.exports = router;
