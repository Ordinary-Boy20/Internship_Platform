const multer = require("multer");
const { MAX_FILE_BYTES, MAX_FILES } = require("../services/fileText.service");

// PDFs and photos of interview experiences, kept in memory only; nothing is written to disk.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_BYTES, files: MAX_FILES } });

function experienceUpload(req, res, next) {
    upload.array("files", MAX_FILES)(req, res, (err) => {
        if (!err) return next();
        const message = err.code === "LIMIT_FILE_SIZE" ? "Each file must be 5 MB or smaller"
            : err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE" ? `Upload up to ${MAX_FILES} files at a time`
                : "Could not receive the files";
        return res.status(400).json({ success: false, message });
    });
}

module.exports = { experienceUpload };
