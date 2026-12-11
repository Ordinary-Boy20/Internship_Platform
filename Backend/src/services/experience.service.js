const mongoose = require("mongoose");
const Experience = require("../models/experience.model");
const Question = require("../models/question.model");
const Attempt = require("../models/attempt.model");
const { createError } = require("../utils/httpError");
const { extractQuestions } = require("../utils/extractQuestions");
const { readFilesText } = require("./fileText.service");
const { PREP_COMPANIES, PREP_TOPICS_BY_TRACK, QUESTION_TRACKS } = require("../config/prepCatalog");

const MIN_TEXT = 40;
const MAX_TEXT = 20000;
const MAX_QUESTIONS = 40;
const MAX_EXPERIENCES = 50;

// The company the student typed wins; the experience text is only a fallback
const detectCompany = (...texts) => {
    for (const text of texts) {
        const haystack = String(text || "").toLowerCase();
        const found = PREP_COMPANIES.find((c) => haystack.includes(c.name.toLowerCase()) || haystack.includes(c.slug));
        if (found) return found.slug;
    }
    return "";
};

function cleanText(text) {
    const value = String(text || "").trim();
    if (value.length < MIN_TEXT) throw createError(400, `Paste the interview experience (at least ${MIN_TEXT} characters)`);
    if (value.length > MAX_TEXT) throw createError(400, `The experience must be ${MAX_TEXT} characters or fewer`);
    return value;
}

// Finds questions in pasted text and in uploaded PDFs or photos. Nothing is saved; the student
// reviews the list first. The combined text is returned so it can be checked and kept with the experience.
async function extractExperienceService(user, { text, company } = {}, files = []) {
    const pasted = String(text || "").trim();
    const fileResults = await readFilesText(files);
    const fileText = fileResults.filter((f) => f.text).map((f) => f.text).join("\n\n");
    if (!pasted && files.length === 0) throw createError(400, "Paste the experience or upload a PDF or photo of it");
    const combined = [pasted, fileText].filter(Boolean).join("\n\n").slice(0, MAX_TEXT);
    if (combined.length < MIN_TEXT && files.length === 0) cleanText(combined);
    const fallbackTrack = user.tracks?.[0] || "core";
    return {
        questions: combined ? extractQuestions(combined, fallbackTrack) : [],
        companySlug: detectCompany(company || "", combined),
        text: combined,
        files: fileResults.map(({ name, kind, text: t, warning }) => ({ name, kind, characters: t.length, warning })),
    };
}

function cleanQuestions(list) {
    if (!Array.isArray(list) || list.length === 0) throw createError(400, "Keep at least one question");
    if (list.length > MAX_QUESTIONS) throw createError(400, `Save up to ${MAX_QUESTIONS} questions at a time`);
    const seen = new Set();
    return list.map((q, i) => {
        const text = String(q?.text || "").trim();
        if (text.length < 8 || text.length > 300) throw createError(400, `Question ${i + 1} must be 8 to 300 characters`);
        if (!QUESTION_TRACKS.includes(q.track)) throw createError(400, `Choose a track for question ${i + 1}`);
        if (!PREP_TOPICS_BY_TRACK[q.track].includes(q.topic)) throw createError(400, `Choose a topic for question ${i + 1}`);
        const key = text.toLowerCase();
        if (seen.has(key)) throw createError(400, `Question ${i + 1} is a duplicate`);
        seen.add(key);
        return { text, track: q.track, topic: q.topic, notes: String(q.notes || "").trim().slice(0, 1500) };
    });
}

// Saves the experience and adds its questions to the student's own practice bank.
async function saveExperienceService(user, body = {}) {
    const company = String(body.company || "").trim();
    if (!company) throw createError(400, "Enter the company name");
    if (company.length > 100) throw createError(400, "Company name is too long");
    const year = body.year ? Number(body.year) : undefined;
    if (year !== undefined && (!Number.isInteger(year) || year < 2000 || year > 2100)) throw createError(400, "Enter a valid year");
    const questions = cleanQuestions(body.questions);
    const text = body.text ? cleanText(body.text) : "";

    const count = await Experience.countDocuments({ userId: user._id });
    if (count >= MAX_EXPERIENCES) throw createError(400, `You can keep up to ${MAX_EXPERIENCES} experiences`);

    // Skip questions the student already has, so pasting two similar write-ups does not duplicate them
    const existing = await Question.find({ ownerId: user._id, text: { $in: questions.map((q) => q.text) } }).select("text").lean();
    const have = new Set(existing.map((q) => q.text));
    const fresh = questions.filter((q) => !have.has(q.text));
    if (fresh.length === 0) throw createError(409, "All of these questions are already in your practice bank");

    const companySlug = detectCompany(company, text);
    const role = String(body.role || "").trim().slice(0, 100);
    const experience = await Experience.create({
        userId: user._id,
        company,
        companySlug,
        role,
        year,
        source: String(body.source || "").trim().slice(0, 100),
        text,
    });

    const label = [company, role, year].filter(Boolean).join(", ");
    await Question.insertMany(fresh.map((q) => ({
        track: q.track,
        topic: q.topic,
        text: q.text,
        difficulty: "medium",
        companies: companySlug ? [companySlug] : [],
        keyPoints: [],
        modelAnswer: q.notes,
        source: `Interview experience: ${label}`,
        ownerId: user._id,
        experienceId: experience._id,
    })));
    experience.questionCount = fresh.length;
    await experience.save();
    return { experience, added: fresh.length, skipped: questions.length - fresh.length };
}

async function listExperiencesService(user) {
    return Experience.find({ userId: user._id }).sort({ createdAt: -1 }).select("-text").lean();
}

async function getExperienceService(user, id) {
    if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid experience id");
    const experience = await Experience.findOne({ _id: id, userId: user._id }).lean();
    if (!experience) throw createError(404, "Experience not found");
    const questions = await Question.find({ experienceId: id, ownerId: user._id }).select("text track topic modelAnswer").lean();
    return { ...experience, questions };
}

// Removes the experience, its questions and the answers given to them
async function deleteExperienceService(user, id) {
    if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid experience id");
    const experience = await Experience.findOne({ _id: id, userId: user._id });
    if (!experience) throw createError(404, "Experience not found");
    const questionIds = (await Question.find({ experienceId: id, ownerId: user._id }).select("_id").lean()).map((q) => q._id);
    await Attempt.deleteMany({ userId: user._id, questionId: { $in: questionIds } });
    await Question.deleteMany({ _id: { $in: questionIds } });
    await experience.deleteOne();
    return { deletedQuestions: questionIds.length };
}

module.exports = { extractExperienceService, saveExperienceService, listExperiencesService, getExperienceService, deleteExperienceService };
