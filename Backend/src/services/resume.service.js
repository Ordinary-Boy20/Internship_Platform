const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { findSkills } = require("../utils/skillCatalog");
const { createError } = require("../utils/httpError");

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED = [".pdf", ".docx", ".txt"];

// Reads text from a PDF, Word (.docx) or plain text file. The file is never stored.
async function extractResumeText(file) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (!ALLOWED.includes(ext)) {
        throw createError(400, "Upload a PDF, Word (.docx) or text (.txt) resume");
    }
    if (ext === ".pdf") {
        const result = await pdfParse(file.buffer);
        return result.text || "";
    }
    if (ext === ".docx") {
        const result = await mammoth.extractRawText({ buffer: file.buffer });
        return result.value || "";
    }
    return file.buffer.toString("utf8");
}

// Reads an uploaded resume's text, with clear errors for wrong, large or unreadable files.
async function readResumeText(file) {
    if (!file) throw createError(400, "Choose a resume file to upload");
    if (file.size > MAX_RESUME_BYTES) throw createError(400, "Resume must be 5 MB or smaller");

    let text;
    try {
        text = await extractResumeText(file);
    } catch (err) {
        if (err.statusCode) throw err;
        throw createError(422, "Could not read this file. Try a text-based PDF or a .docx file.");
    }

    const cleaned = text.replace(/\s+/g, " ").trim();
    if (cleaned.length < 30) {
        throw createError(422, "No readable text found. A scanned PDF cannot be read.");
    }
    return cleaned;
}

// Finds skills in an uploaded resume. Returns skills the resume mentions; the student reviews them.
async function parseResumeService(file) {
    let cleaned;
    try {
        cleaned = await readResumeText(file);
    } catch (err) {
        if (err.statusCode === 422 && err.message.startsWith("No readable text")) {
            throw createError(422, "No readable text found. A scanned PDF cannot be read, so add your skills manually.");
        }
        throw err;
    }
    return { skills: findSkills(cleaned), charactersRead: cleaned.length };
}

module.exports = { parseResumeService, readResumeText, MAX_RESUME_BYTES };
