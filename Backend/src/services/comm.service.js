const mongoose = require("mongoose");
const CommEntry = require("../models/commEntry.model");
const CommOwnAnswer = require("../models/commOwnAnswer.model");
const { ANSWERS } = require("../config/commAnswers");
const { createError } = require("../utils/httpError");
const { analyse, cleanEye, eyeAdvice } = require("../utils/commMetrics");
const { buildSummary } = require("../utils/commSummary");
const { promptFor, findPrompt, KINDS, dayNumber } = require("../config/commPrompts");

const MAX_PER_DAY = 5;
const MAX_ENTRIES = 500;
const MAX_CHARS = 3000;
const MIN_SPEAKING_SECONDS = 15;
const RECENT = 20;

// The student's own date comes from their device (like job plans), but it may only be a day either side of the server's
function cleanDay(value) {
    const day = String(value || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) throw createError(400, "A valid date is needed");
    if (Math.abs(dayNumber(day) - Math.floor(Date.now() / 86400000)) > 1) throw createError(400, "Your device date does not match today. Check your clock.");
    return day;
}

async function getTodayService(user, { day, skip } = {}) {
    const date = cleanDay(day);
    const n = Math.min(Math.max(Number(skip) || 0, 0), 30);
    const [done, total] = await Promise.all([
        CommEntry.countDocuments({ userId: user._id, day: date }),
        CommEntry.countDocuments({ userId: user._id }),
    ]);
    return { day: date, prompt: promptFor(date, n), doneToday: done, remainingToday: Math.max(0, MAX_PER_DAY - done), maxPerDay: MAX_PER_DAY, total };
}

async function createEntryService(user, body = {}) {
    const day = cleanDay(body.day);
    const prompt = findPrompt(String(body.promptId || ""));
    if (!prompt) throw createError(400, "Unknown prompt");
    const mode = body.mode === "spoken" ? "spoken" : "typed";
    const seconds = mode === "spoken" ? Math.min(900, Math.max(0, Math.round(Number(body.seconds) || 0))) : 0;
    const pauses = mode === "spoken" ? Math.min(100, Math.max(0, Math.round(Number(body.pauses) || 0))) : 0;
    const longestPause = mode === "spoken" ? Math.min(120, Math.max(0, Number(body.longestPause) || 0)) : 0;
    if (mode === "spoken" && seconds < MIN_SPEAKING_SECONDS) throw createError(400, `Speak for at least ${MIN_SPEAKING_SECONDS} seconds so the pace can be judged.`);
    const text = String(body.text || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
    if (text.length > MAX_CHARS) throw createError(400, `Keep the answer to ${MAX_CHARS} characters or fewer`);
    const minWords = KINDS[prompt.kind].minWords;
    const words = (text.match(/\S+/g) || []).length;
    if (words < minWords) throw createError(400, `Write at least ${minWords} words so the feedback is fair (you have ${words}).`);

    const [today, total] = await Promise.all([
        CommEntry.countDocuments({ userId: user._id, day }),
        CommEntry.countDocuments({ userId: user._id }),
    ]);
    if (today >= MAX_PER_DAY) throw createError(400, `You can save ${MAX_PER_DAY} answers a day. Come back tomorrow.`);
    if (total >= MAX_ENTRIES) throw createError(400, "You have reached the limit of saved answers. Delete some old ones to add more.");

    const result = analyse(text, { kind: prompt.kind, mode, seconds, pauses, longestPause });
    // The scoring reads English words only, so an answer in another script would get a meaningless score
    if (result.metrics.words < minWords) throw createError(400, `The scoring reads English words. Answer in English (Latin letters), with at least ${minWords} words (found ${result.metrics.words}).`);
    // Eye contact is only meaningful for a spoken answer, and is kept apart from the overall score
    const eyeData = mode === "spoken" ? cleanEye(body.eye) : null;
    const eye = eyeData ? { ...eyeData, advice: eyeAdvice(eyeData) } : null;
    const entry = await CommEntry.create({
        userId: user._id, day, promptId: prompt.id, kind: prompt.kind, prompt: prompt.text, mode, seconds, text,
        metrics: result.metrics, scores: result.scores, fillers: result.fillers, weak: result.weak, missing: result.missing, focus: result.focus, eye,
    });
    return { entry: entry.toObject(), parts: result.parts };
}

async function getSummaryService(user, day) {
    const today = cleanDay(day);
    const since = new Date((dayNumber(today) - 70) * 86400000).toISOString().slice(0, 10);
    const [entries, recent] = await Promise.all([
        CommEntry.find({ userId: user._id, day: { $gte: since } }).select("day scores").lean(),
        CommEntry.find({ userId: user._id }).sort({ createdAt: -1 }).limit(RECENT).lean(),
    ]);
    return { ...buildSummary(entries, today), recent };
}

async function deleteEntryService(user, id) {
    if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid entry id");
    const removed = await CommEntry.findOneAndDelete({ _id: id, userId: user._id });
    if (!removed) throw createError(404, "Entry not found");
}

function knownPrompt(promptId) {
    const prompt = findPrompt(String(promptId || ""));
    if (!prompt) throw createError(404, "Unknown prompt");
    return prompt;
}

// The sample answer for a prompt, plus the student's own saved answer for it (if any)
async function getAnswersService(user, promptId) {
    const prompt = knownPrompt(promptId);
    const own = await CommOwnAnswer.findOne({ userId: user._id, promptId: prompt.id }).select("text updatedAt").lean();
    return { promptId: prompt.id, model: ANSWERS[prompt.id] || "", own: own ? { text: own.text, updatedAt: own.updatedAt } : null };
}

async function saveOwnAnswerService(user, promptId, body = {}) {
    const prompt = knownPrompt(promptId);
    if (typeof body.text !== "string") throw createError(400, "Write your answer first");
    const text = body.text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
    if (!text) throw createError(400, "Write your answer first");
    if (text.length > MAX_CHARS) throw createError(400, `Keep the answer to ${MAX_CHARS} characters or fewer`);
    const own = await CommOwnAnswer.findOneAndUpdate({ userId: user._id, promptId: prompt.id }, { text }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).lean();
    return { text: own.text, updatedAt: own.updatedAt };
}

async function deleteOwnAnswerService(user, promptId) {
    const prompt = knownPrompt(promptId);
    const removed = await CommOwnAnswer.findOneAndDelete({ userId: user._id, promptId: prompt.id });
    if (!removed) throw createError(404, "You have not saved an answer for this prompt");
}

module.exports = { getTodayService, createEntryService, getSummaryService, deleteEntryService, getAnswersService, saveOwnAnswerService, deleteOwnAnswerService };
