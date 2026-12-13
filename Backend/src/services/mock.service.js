// Mock interview training: role-based rounds, cross-questions, a scorecard and progress over time.
const mongoose = require("mongoose");
const Question = require("../models/question.model");
const Attempt = require("../models/attempt.model");
const MockSession = require("../models/mockSession.model");
const Resume = require("../models/resume.model");
const { createError } = require("../utils/httpError");
const { PREP_COMPANIES, PREP_COMPANY_SLUGS } = require("../config/prepCatalog");
const { ROLES, MODES, LEVELS, LENGTHS } = require("../config/mockRoles");
const { composeTurns, ruleFollowUp, scorecard } = require("../utils/mockInterview");
const aiService = require("./ai.service");
const { visibleTo, scoreAnswer, cleanSpeech, aiJudge } = require("./prep.service");
const { projectQuestions } = require("./plan.service");
const { toPublic } = require("./resumeBuilder.service");

const MAX_ANSWER_CHARS = 4000;
const MIN_ANSWER_CHARS = 20;
const DRILL_UNDER = 60;

const settingsOf = (session) => LEVELS.find((l) => l.key === session.level) || LEVELS[1];

// What the student may see of one turn. Expected points and model answers stay on the server until the end.
function publicTurn(turn, finished) {
    const out = {
        _id: turn._id, kind: turn.kind, round: turn.round, topic: turn.topic, difficulty: turn.difficulty,
        text: turn.text, answered: Boolean(turn.answer), skipped: Boolean(turn.skipped),
    };
    if (finished) {
        Object.assign(out, {
            answer: turn.answer || "", score: turn.score, covered: turn.covered, missed: turn.missed,
            feedback: turn.feedback, speech: turn.speech, modelAnswer: turn.modelAnswer || "",
        });
    }
    return out;
}

// Interviews taken before rounds and cross-questions existed only stored question ids; rebuild their turns
async function legacyTurns(session) {
    const [questions, attempts] = await Promise.all([
        Question.find({ _id: { $in: session.questionIds } }).lean(),
        Attempt.find({ sessionId: session._id }).lean(),
    ]);
    const byId = new Map(questions.map((q) => [String(q._id), q]));
    const answerFor = new Map(attempts.map((a) => [String(a.questionId), a]));
    return session.questionIds.map((id) => byId.get(String(id))).filter(Boolean).map((q) => {
        const a = answerFor.get(String(q._id));
        return {
            _id: q._id, kind: "bank", round: "Interview", topic: q.topic, difficulty: q.difficulty, text: q.text,
            questionId: q._id, keyPoints: q.keyPoints, modelAnswer: q.modelAnswer || "",
            answer: a?.answer || "", score: a?.score ?? (a ? null : 0), covered: a?.covered || [], missed: a?.missed || [],
            feedback: a?.feedback, speech: a?.speech,
        };
    });
}

async function sessionView(session) {
    const finished = session.status === "completed";
    const plain = session.toObject();
    const turns = plain.turns?.length ? plain.turns : await legacyTurns(plain);
    delete plain.turns;
    return { session: plain, settings: settingsOf(plain), turns: turns.map((t) => publicTurn(t, finished)) };
}

async function findOwnSession(user, sessionId) {
    if (!mongoose.isValidObjectId(sessionId)) throw createError(400, "Invalid mock interview id");
    const session = await MockSession.findOne({ _id: sessionId, userId: user._id });
    if (!session) throw createError(404, "Mock interview not found");
    return session;
}

// The latest result for each question the student was asked, keyed by its text
async function weakTurns(user) {
    const sessions = await MockSession.find({ userId: user._id, status: "completed", "turns.0": { $exists: true } })
        .sort({ finishedAt: -1 }).limit(20).lean();
    const latest = new Map();
    sessions.forEach((s) => s.turns.forEach((t) => {
        if (t.kind !== "followup" && !latest.has(t.text)) latest.set(t.text, t);
    }));
    return [...latest.values()].filter((t) => typeof t.score === "number" && t.score < DRILL_UNDER).sort((a, b) => a.score - b.score);
}

async function createMockSessionService(user, body = {}) {
    const role = ROLES.find((r) => r.key === body.role);
    if (!role) throw createError(400, "Choose the role you are preparing for");
    const mode = MODES.find((m) => m.key === body.mode);
    if (!mode) throw createError(400, "Choose the kind of interview");
    const level = LEVELS.find((l) => l.key === body.level);
    if (!level) throw createError(400, "Choose a level");
    const length = Number(body.length);
    if (!LENGTHS.includes(length)) throw createError(400, `Choose ${LENGTHS.join(", ")} questions`);
    const company = body.company || "";
    if (company && !PREP_COMPANY_SLUGS.includes(company)) throw createError(400, "Unknown company");

    let turns;
    if (mode.key === "drill") {
        const weak = await weakTurns(user);
        if (!weak.length) throw createError(404, "No weak answers to retry yet. Finish an interview first.");
        turns = weak.slice(0, length).map((t) => ({
            kind: t.kind, round: t.round, topic: t.topic, difficulty: t.difficulty, text: t.text,
            questionId: t.questionId, keyPoints: t.keyPoints, modelAnswer: t.modelAnswer,
        }));
    } else {
        // Company-only questions ("Why join Qualcomm?") are asked only when that company is chosen
        const companies = company ? { $or: [{ companies: company }, { companies: { $size: 0 } }] } : { companies: { $size: 0 } };
        const [hr, technical, past, resumeDoc] = await Promise.all([
            Question.find({ track: "hr", ...visibleTo(user), ...companies }).lean(),
            Question.find({ topic: { $in: role.topics }, track: { $ne: "hr" }, ...visibleTo(user), ...(company ? companies : {}) }).lean(),
            MockSession.find({ userId: user._id }).sort({ createdAt: -1 }).limit(3).select("turns.questionId").lean(),
            body.resumeId && mongoose.isValidObjectId(body.resumeId)
                ? Resume.findOne({ _id: body.resumeId, userId: user._id }).lean()
                : Resume.findOne({ userId: user._id }).sort({ updatedAt: -1 }).lean(),
        ]);
        // A student's own saved questions have no expected points, so they cannot be scored here
        const usable = (list) => list.filter((q) => q.keyPoints?.length);
        if ((mode.key === "technical" || mode.key === "full") && !usable(technical).length) {
            throw createError(404, "No questions are loaded for this role yet. Ask the admin to run the question loader.");
        }
        const recent = new Set(past.flatMap((s) => (s.turns || []).map((t) => String(t.questionId))));
        const projectTexts = resumeDoc ? projectQuestions(toPublic(resumeDoc)).map((q) => q.text) : [];
        turns = composeTurns({ mode: mode.key, length, hr: usable(hr), technical: usable(technical), projectTexts, recent });
        if (company && mode.key === "hr") {
            // Make sure the company's own question is in its HR round
            const own = usable(hr).find((q) => q.companies.includes(company));
            if (own && !turns.some((t) => t.text === own.text)) {
                turns[turns.length - 1] = { ...turns[turns.length - 1], text: own.text, topic: own.topic, difficulty: own.difficulty, questionId: own._id, keyPoints: own.keyPoints, modelAnswer: own.modelAnswer };
            }
        }
    }
    if (!turns.length) throw createError(404, "No questions match these settings");

    const session = await MockSession.create({
        userId: user._id,
        role: role.key,
        mode: mode.key,
        level: level.key,
        company,
        timeLimitSec: level.timeLimitSec,
        questionIds: turns.map((t) => t.questionId).filter(Boolean),
        turns,
    });
    return sessionView(session);
}

// Asks the model for one cross-question. Returns null if AI is off or the reply is unusable.
async function aiFollowUp(turn, answer) {
    if (!aiService.isAiEnabled()) return null;
    const system =
        "You are a campus placement interviewer. Ask exactly one short cross-question that digs into the candidate's own answer: " +
        "something they claimed, skipped or got wrong. Do not give away the answer. " +
        'Return only JSON: {"question": string, "points": [{"label": string, "keywords": string[]}]} with 2 or 3 points a good reply covers, ' +
        "each with 3 to 6 short lowercase keywords. " + aiService.SAFETY_NOTE;
    try {
        const parsed = aiService.parseJsonObject(await aiService.callModel(system, `Question: ${turn.text}\n\nCandidate answer:\n${answer}`, 350));
        const points = (Array.isArray(parsed?.points) ? parsed.points : [])
            .map((p) => ({ label: String(p?.label || "").slice(0, 160), keywords: (Array.isArray(p?.keywords) ? p.keywords : []).map((k) => String(k).toLowerCase().slice(0, 40)).filter(Boolean) }))
            .filter((p) => p.label && p.keywords.length).slice(0, 3);
        const text = String(parsed?.question || "").trim().slice(0, 300);
        if (text.length < 10 || points.length < 2) return null;
        return { kind: "followup", round: turn.round, topic: turn.topic, difficulty: turn.difficulty, text, keyPoints: points, modelAnswer: "" };
    } catch (err) {
        console.error("AI follow-up failed, using the rule-based one:", err.message);
        return null;
    }
}

// Saves one answer (or a skip), scores it, and may add a cross-question straight after it
async function answerTurnService(user, sessionId, turnId, body = {}) {
    const session = await findOwnSession(user, sessionId);
    if (session.status !== "in_progress") throw createError(409, "This mock interview has already ended");
    const index = session.turns.findIndex((t) => String(t._id) === String(turnId));
    if (index < 0) throw createError(404, "That question is not part of this mock interview");
    const turn = session.turns[index];
    if (turn.answer || turn.skipped) throw createError(409, "This question was already answered");

    const text = String(body.answer || "").trim();
    if (text.length > MAX_ANSWER_CHARS) throw createError(400, `Answer must be ${MAX_ANSWER_CHARS} characters or fewer`);

    if (text.length < MIN_ANSWER_CHARS) {
        turn.skipped = true;
        turn.score = 0;
        await session.save();
        return sessionView(session);
    }

    const plain = turn.toObject();
    const keywords = scoreAnswer(plain, text);
    const ai = aiService.isAiEnabled() ? await aiJudge(plain, text) : null;
    turn.answer = text;
    turn.score = ai ? ai.score : keywords.score;
    turn.covered = keywords.covered;
    turn.missed = keywords.missed;
    turn.feedback = ai ? { source: "ai", strengths: ai.strengths, gaps: ai.gaps, tip: ai.tip } : { source: "keywords" };
    if (ai?.modelAnswer && !turn.modelAnswer) turn.modelAnswer = ai.modelAnswer;
    turn.speech = cleanSpeech(body.speech);

    const level = settingsOf(session);
    const asked = session.turns.filter((t) => t.kind === "followup").length;
    // At most one cross-question per question, and never on the opening introduction in warm-up
    if (turn.kind !== "followup" && asked < level.followUps && turn.score < level.probeUnder) {
        const followUp = (await aiFollowUp(plain, text)) || ruleFollowUp(plain, text, keywords);
        session.turns.splice(index + 1, 0, followUp);
    }
    await session.save();

    // Answers to bank questions also count towards practice progress
    if (turn.kind === "bank" && turn.questionId) {
        await Attempt.create({
            userId: user._id, questionId: turn.questionId, sessionId: session._id, topic: turn.topic,
            answer: text, score: turn.score, covered: turn.covered, missed: turn.missed,
            feedback: { source: ai ? "ai" : "keywords" }, speech: cleanSpeech(body.speech),
        });
    }
    return sessionView(session);
}

// Ends the interview and stores the scorecard. Safe to call twice.
async function finishMockSessionService(user, sessionId) {
    const session = await findOwnSession(user, sessionId);
    if (session.status !== "completed") {
        session.turns.forEach((t) => { if (!t.answer && !t.skipped) { t.skipped = true; t.score = 0; } });
        const turns = session.toObject().turns;
        const card = scorecard(turns);
        const spoken = turns.filter((t) => t.speech?.words > 0);
        const sum = (pick) => spoken.reduce((n, t) => n + pick(t.speech), 0);
        session.scorecard = card;
        session.summary = {
            answered: turns.filter((t) => t.answer).length,
            skipped: turns.filter((t) => !t.answer).length,
            averageScore: card.knowledge,
            averageWpm: spoken.length ? Math.round(sum((s) => s.wpm) / spoken.length) : 0,
            totalFillers: sum((s) => s.fillers),
            totalLongPauses: sum((s) => s.longPauses),
        };
        session.status = "completed";
        session.finishedAt = new Date();
        await session.save();
    }
    return sessionView(session);
}

const getMockSessionService = async (user, sessionId) => sessionView(await findOwnSession(user, sessionId));

// Everything the setup screen needs: the choices, past interviews and the trend
async function listMockSessionsService(user) {
    const [sessions, weak, resumes] = await Promise.all([
        MockSession.find({ userId: user._id }).sort({ createdAt: -1 }).limit(20).select("-turns -questionIds").lean(),
        weakTurns(user),
        Resume.find({ userId: user._id }).sort({ updatedAt: -1 }).select("title").lean(),
    ]);
    return {
        options: { roles: ROLES.map(({ key, name, topics }) => ({ key, name, topics })), modes: MODES, levels: LEVELS, lengths: LENGTHS, companies: PREP_COMPANIES },
        sessions,
        weakCount: weak.length,
        resumes: resumes.map((r) => ({ _id: r._id, title: r.title })),
    };
}

module.exports = { createMockSessionService, answerTurnService, finishMockSessionService, getMockSessionService, listMockSessionsService };
