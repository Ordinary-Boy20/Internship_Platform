// Rules for the registration code: 6 digits, stored only as a keyed hash.
const crypto = require("crypto");

const CODE_MINUTES = 10;
const RESEND_SECONDS = 60;
const MAX_ATTEMPTS = 5;
const CODES_PER_DAY = 5; // per email address
const SERVER_CODES_PER_DAY = 250; // Brevo's free plan sends 300 a day
const DAY_MS = 24 * 60 * 60 * 1000;

const newCode = () => String(crypto.randomInt(0, 1000000)).padStart(6, "0");
const hashCode = (email, code) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${email}:${code}`).digest("hex");

// Why a new code cannot be sent to this address yet, or "" when it can
function sendBlock(record, now = Date.now()) {
    if (!record) return "";
    const wait = Math.ceil((record.lastSentAt.getTime() + RESEND_SECONDS * 1000 - now) / 1000);
    if (wait > 0) return `Wait ${wait} seconds before asking for a new code.`;
    if (now - record.windowStart.getTime() < DAY_MS && record.sentCount >= CODES_PER_DAY) return "Too many codes were sent to this address today. Try again tomorrow.";
    return "";
}

module.exports = { CODE_MINUTES, RESEND_SECONDS, MAX_ATTEMPTS, CODES_PER_DAY, SERVER_CODES_PER_DAY, DAY_MS, newCode, hashCode, sendBlock };
