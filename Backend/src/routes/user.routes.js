const express = require("express");
const { authMiddleware, roleMiddleware } = require("../middleware/auth.middleware");
const { getUserProfile, updateUserProfile } = require("../controller/user.controller");

const router = express.Router();

// Get user profile
router.get("/profile", authMiddleware, roleMiddleware("student"), getUserProfile)

//Update user profile
router.patch("/profile", authMiddleware, roleMiddleware("student"), updateUserProfile)

module.exports = router;