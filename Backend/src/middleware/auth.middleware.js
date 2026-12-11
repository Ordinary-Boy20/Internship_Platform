const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model");

// Accepts "Authorization: Bearer <token>" or the httpOnly "token" cookie set at login.
async function authMiddleware(req, res, next) {
    try {
        const header = req.headers.authorization || "";
        const token = header.startsWith("Bearer ")
            ? header.slice(7)
            : header || req.cookies?.token;

        if (!token) {
            return res.status(401).json({ success: false, message: "Unauthorized, please log in" });
        }

        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (err) {
            return res.status(401).json({ success: false, message: "Session expired, please log in again" });
        }

        const user = await userModel.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({ success: false, message: "User no longer exists" });
        }

        req.user = user;
        return next();
    } catch (err) {
        return next(err);
    }
}

const roleMiddleware = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Forbidden, you don't have access to this resource",
            });
        }
        return next();
    };
};

module.exports = {
    authMiddleware,
    roleMiddleware,
};
