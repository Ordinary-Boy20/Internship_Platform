const express = require('express');
const { registerUser, loginUser, logoutUser, getCurrentUser } = require('../controller/auth.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit.middleware');

const router = express.Router();

router.post("/register", registerLimiter, registerUser);
router.post("/login", loginLimiter, loginUser);
router.post("/logout", logoutUser);
router.get("/me", authMiddleware, getCurrentUser);

module.exports = router;
