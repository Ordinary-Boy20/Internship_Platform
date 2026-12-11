const path = require("path");
const pdfParse = require("pdf-parse");
const { createWorker } = require("tesseract.js");
const { createError } = require("../utils/httpError");

// Reads text from uploaded interview-experience files: text PDFs directly, photos and screenshots with OCR.
// Files are only held in memory for this request and never stored.
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 5;
const PDF_EXT = [".pdf"];
const IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp", ".bmp"];
const OCR_TIMEOUT_MS = 60 * 1000;

// English OCR data comes from an installed package, so nothing is downloaded at runtime
const LANG_PATH = path.join(path.dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");

// One shared OCR worker, created on first use. Jobs run one at a time to keep memory use low.
let workerPromise = null;
let queue = Promise.resolve();
function getWorker() {
    if (!workerPromise) {
        workerPromise = createWorker("eng", 1, { langPath: LANG_PATH, cacheMethod: "none" }).catch((err) => {
            workerPromise = null;
            throw err;
        });
    }
    return workerPromise;
}

function withTimeout(promise, ms) {
    let timer;
    return Promise.race([
        promise,
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("OCR timed out")), ms); }),
    ]).finally(() => clearTimeout(timer));
}

function recognise(buffer) {
    const job = queue.then(async () => {
        const worker = await getWorker();
        const { data } = await withTimeout(worker.recognize(buffer), OCR_TIMEOUT_MS);
        return data;
    });
    queue = job.catch(() => {});
    return job;
}

const kindOf = (file) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (PDF_EXT.includes(ext)) return "pdf";
    if (IMAGE_EXT.includes(ext)) return "image";
    return null;
};

// Returns { name, kind, text, warning } for one file. Problems become warnings, so one bad file
// does not stop the others from being read.
async function readFileText(file) {
    const kind = kindOf(file);
    const name = file.originalname || "file";
    if (!kind) return { name, kind: "unknown", text: "", warning: "Only PDF and image files (JPG, PNG, WEBP, BMP) can be read" };
    try {
        if (kind === "pdf") {
            const text = ((await pdfParse(file.buffer)).text || "").trim();
            if (text.length < 20) {
                return { name, kind, text: "", warning: "No text found. This looks like a scanned PDF: take screenshots or photos of the pages and upload those instead." };
            }
            return { name, kind, text, warning: "" };
        }
        const data = await recognise(file.buffer);
        const text = (data.text || "").trim();
        if (text.length < 10) return { name, kind, text: "", warning: "No readable text found in this image" };
        const warning = data.confidence < 60 ? "The text was hard to read, so check the questions carefully. A straight, well-lit photo or a screenshot works best." : "";
        return { name, kind, text, warning };
    } catch (err) {
        console.error(`Could not read ${kind} upload:`, err.message);
        return { name, kind, text: "", warning: kind === "pdf" ? "Could not read this PDF" : "Could not read this image" };
    }
}

async function readFilesText(files = []) {
    if (files.length > MAX_FILES) throw createError(400, `Upload up to ${MAX_FILES} files at a time`);
    const results = [];
    for (const file of files) {
        // One at a time: OCR is heavy, and the order of the text should match the order of the files
        results.push(await readFileText(file));
    }
    return results;
}

module.exports = { readFilesText, MAX_FILE_BYTES, MAX_FILES, PDF_EXT, IMAGE_EXT };
