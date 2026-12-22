const { createError } = require("./httpError");
const { STATUSES } = require("../config/internTargets");

const STATUS_KEYS = STATUSES.map((s) => s.key);

// "" clears a date; anything else must be a real calendar date written YYYY-MM-DD
function cleanDate(value, label) {
    if (typeof value !== "string") throw createError(400, `${label} must be a date`);
    const v = value.trim();
    if (v === "") return "";
    const d = new Date(`${v}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw createError(400, `${label} is not a valid date`);
    if (d.getUTCFullYear() < 2020 || d.getUTCFullYear() > 2100) throw createError(400, `${label} is out of range`);
    return v;
}

function cleanText(value, label, max) {
    if (typeof value !== "string") throw createError(400, `${label} must be text`);
    const v = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
    if (v.length > max) throw createError(400, `${label} must be ${max} characters or fewer`);
    return v;
}

// Only https links are kept, so a student cannot store a javascript: or data: link that the page would show as clickable
function cleanLink(value) {
    if (typeof value !== "string") throw createError(400, "The link must be text");
    const v = value.trim();
    if (v === "") return "";
    if (v.length > 300) throw createError(400, "The link is too long");
    let url;
    try { url = new URL(v); } catch { throw createError(400, "The link is not a valid web address"); }
    if (url.protocol !== "https:") throw createError(400, "The link must start with https://");
    return url.toString();
}

// Reads only the fields that were sent, so a partial update never wipes the rest
function cleanFields(body = {}) {
    const out = {};
    if (body.status !== undefined) {
        if (!STATUS_KEYS.includes(body.status)) throw createError(400, "Unknown status");
        out.status = body.status;
    }
    if (body.applyBy !== undefined) out.applyBy = cleanDate(body.applyBy, "The apply-by date");
    if (body.nextStepOn !== undefined) out.nextStepOn = cleanDate(body.nextStepOn, "The next-step date");
    if (body.nextStep !== undefined) out.nextStep = cleanText(body.nextStep, "The next step", 120);
    if (body.notes !== undefined) out.notes = cleanText(body.notes, "The notes", 1000);
    return out;
}

module.exports = { STATUS_KEYS, cleanDate, cleanText, cleanLink, cleanFields };
