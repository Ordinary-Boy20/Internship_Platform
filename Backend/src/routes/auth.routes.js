const express = require('express');
const { registerUser, loginUser, logoutUser, getCurrentUser, registerOptions, sendRegisterCode } = require('../controller/auth.controller');
const { authMiddleware } = require('../middleware/auth.middleware');
const { loginLimiter, registerLimiter, adminRegisterLimiter, codeLimiter } = require('../middleware/rateLimit.middleware');

const router = express.Router();

router.get("/register/options", registerOptions);
router.post("/register/code", codeLimiter, sendRegisterCode);
router.post("/register", registerLimiter, adminRegisterLimiter, registerUser);
router.post("/login", loginLimiter, loginUser);
router.post("/logout", logoutUser);
router.get("/me", authMiddleware, getCurrentUser);

module.exports = router;
