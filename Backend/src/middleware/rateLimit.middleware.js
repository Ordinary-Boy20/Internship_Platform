const { rateLimit } = require("express-rate-limit");

// Limits per client IP, so a public site cannot be used to guess passwords or overload the server.
const limiter = (windowMinutes, limit, message) => rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message },
});

// Failed and successful logins both count; 10 tries per 15 minutes is plenty for a real person
const loginLimiter = limiter(15, 10, "Too many login attempts. Wait 15 minutes and try again.");
const registerLimiter = limiter(60, 10, "Too many sign-ups from this network. Try again in an hour.");
// Reading PDFs and photos is heavy work for the server
const uploadLimiter = limiter(60, 30, "Too many uploads. Try again in an hour.");

// Resume preview re-renders as the student types, so this allows plenty while stopping abuse
const renderLimiter = limiter(60, 400, "Too many resume previews. Try again in an hour.");

// Each AI call spends the shared free quota, so keep it modest per network
const aiLimiter = limiter(60, 60, "Too many AI requests. Try again in an hour.");

// Practice answers and SQL runs: a whole class may share one campus address
const queryLimiter = limiter(15, 600, "Too many requests. Wait a few minutes and try again.");

module.exports = { loginLimiter, registerLimiter, uploadLimiter, renderLimiter, aiLimiter, queryLimiter };
