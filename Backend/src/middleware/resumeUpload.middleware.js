const multer = require("multer");
const { MAX_RESUME_BYTES } = require("../services/resume.service");

// Keeps the upload in memory only; nothing is written to disk.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_RESUME_BYTES } });

// Turns multer's errors into clear 400 responses
function resumeUpload(req, res, next) {
    upload.single("resume")(req, res, (err) => {
        if (!err) return next();
        const message = err.code === "LIMIT_FILE_SIZE" ? "Resume must be 5 MB or smaller" : "Could not receive the resume file";
        return res.status(400).json({ success: false, message });
    });
}

module.exports = { resumeUpload };
