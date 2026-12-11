const mongoose = require("mongoose");
const Question = require("../models/question.model");
const Attempt = require("../models/attempt.model");
const MockSession = require("../models/mockSession.model");
const { createError } = require("../utils/httpError");
const { QUESTION_TRACKS, PREP_COMPANY_SLUGS } = require("../config/prepCatalog");
const { toPublicQuestion, visibleTo } = require("./prep.service");

const TIME_LIMITS = [60, 90, 120, 180];
const MIN_QUESTIONS = 3;
const MAX_QUESTIONS = 10;

// Starts a mock interview with a random set of questions from the chosen track.
async function createMockSessionService(user, { track, company, count, timeLimitSec } = {}) {
    if (!QUESTION_TRACKS.includes(track)) throw createError(400, "Choose core, tech or HR");
    if (company && !PREP_COMPANY_SLUGS.includes(company)) throw createError(400, "Unknown company");
    const size = Number(count ?? 5);
    if (!Number.isInteger(size) || size < MIN_QUESTIONS || size > MAX_QUESTIONS) {
        throw createError(400, `Choose between ${MIN_QUESTIONS} and ${MAX_QUESTIONS} questions`);
    }
    const limit = Number(timeLimitSec ?? 90);
    if (!TIME_LIMITS.includes(limit)) throw createError(400, "Choose 60, 90, 120 or 180 seconds per answer");

    const match = { track, ...visibleTo(user) };
    if (company) match.$or = [{ companies: company }, { companies: { $size: 0 } }];
    const picked = await Question.aggregate([{ $match: match }, { $sample: { size } }]);
    if (picked.length === 0) throw createError(404, "No questions match these settings");

    const session = await MockSession.create({
        userId: user._id,
        track,
        company: company || "",
        questionIds: picked.map((q) => q._id),
        timeLimitSec: limit,
    });
    return { session, questions: picked.map(toPublicQuestion) };
}

function summarise(session, attempts) {
    const spoken = attempts.filter((a) => a.speech && a.speech.words > 0);
    const avg = (list, pick) => (list.length ? Math.round(list.reduce((sum, x) => sum + pick(x), 0) / list.length) : 0);
    return {
        answered: attempts.length,
        skipped: Math.max(session.questionIds.length - attempts.length, 0),
        // Self-reviewed answers have no score, so they are left out of the average
        averageScore: avg(attempts.filter((a) => typeof a.score === "number"), (a) => a.score),
        averageWpm: avg(spoken, (a) => a.speech.wpm),
        totalFillers: spoken.reduce((sum, a) => sum + (a.speech.fillers || 0), 0),
        totalLongPauses: spoken.reduce((sum, a) => sum + (a.speech.longPauses || 0), 0),
    };
}

async function findOwnSession(user, sessionId) {
    if (!mongoose.isValidObjectId(sessionId)) throw createError(400, "Invalid mock interview id");
    const session = await MockSession.findOne({ _id: sessionId, userId: user._id });
    if (!session) throw createError(404, "Mock interview not found");
    return session;
}

// Ends the interview and stores the summary. Safe to call twice.
async function finishMockSessionService(user, sessionId) {
    const session = await findOwnSession(user, sessionId);
    if (session.status !== "completed") {
        const attempts = await Attempt.find({ sessionId: session._id }).lean();
        session.summary = summarise(session, attempts);
        session.status = "completed";
        session.finishedAt = new Date();
        await session.save();
    }
    return getMockSessionService(user, sessionId);
}

// The full report: each question in order with the answer given (or skipped).
async function getMockSessionService(user, sessionId) {
    const session = (await findOwnSession(user, sessionId)).toObject();
    const [questions, attempts] = await Promise.all([
        Question.find({ _id: { $in: session.questionIds } }).lean(),
        Attempt.find({ sessionId: session._id }).lean(),
    ]);
    const byId = new Map(questions.map((q) => [String(q._id), q]));
    const answerFor = new Map(attempts.map((a) => [String(a.questionId), a]));
    const items = session.questionIds
        .map((id) => byId.get(String(id)))
        .filter(Boolean)
        .map((q) => ({
            // Model answers only once the interview is over, so they cannot be read mid-interview
            question: session.status === "completed" ? { ...toPublicQuestion(q), modelAnswer: q.modelAnswer || "" } : toPublicQuestion(q),
            attempt: answerFor.get(String(q._id)) || null,
        }));
    return { session, items };
}

async function listMockSessionsService(user) {
    return MockSession.find({ userId: user._id }).sort({ createdAt: -1 }).limit(10).lean();
}

module.exports = { createMockSessionService, finishMockSessionService, getMockSessionService, listMockSessionsService, TIME_LIMITS };
