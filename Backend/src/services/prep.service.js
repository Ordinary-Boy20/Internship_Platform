const mongoose = require("mongoose");
const Question = require("../models/question.model");
const Attempt = require("../models/attempt.model");
const MockSession = require("../models/mockSession.model");
const { createError } = require("../utils/httpError");
const { PREP_COMPANIES, PREP_TOPICS_BY_TRACK } = require("../config/prepCatalog");
const aiService = require("./ai.service");

const MAX_ANSWER_CHARS = 4000;

// Students never see keyPoints (the scoring rubric), only the question itself.
const toPublicQuestion = (q) => ({
    _id: q._id,
    track: q.track,
    topic: q.topic,
    text: q.text,
    difficulty: q.difficulty,
    companies: q.companies,
    storyTags: q.storyTags || [],
    own: Boolean(q.ownerId),
    source: q.ownerId ? q.source : undefined,
});

// Shared questions plus the student's own ones, never another student's
const visibleTo = (user) => ({ ownerId: { $in: [null, user._id] } });

async function listQuestionsService(user, { track = "core", topic, company } = {}) {
    const filter = { track, ...visibleTo(user) };
    if (topic) filter.topic = topic;
    if (company) filter.$or = [{ companies: company }, { companies: { $size: 0 } }];
    const questions = await Question.find(filter).sort({ topic: 1, difficulty: 1, text: 1 }).lean();
    // The student's best score so far per question (null = never tried), so a practice set can start with new or weak ones
    const rows = await Attempt.aggregate([
        { $match: { userId: user._id, questionId: { $in: questions.map((q) => q._id) } } },
        { $group: { _id: "$questionId", best: { $max: "$score" }, tries: { $sum: 1 } } },
    ]);
    const stats = new Map(rows.map((r) => [String(r._id), r]));
    return questions.map((q) => {
        const st = stats.get(String(q._id));
        return { ...toPublicQuestion(q), tries: st?.tries || 0, best: st ? st.best : null };
    });
}

// Checks which expected points the answer mentions. A keyword check, not a grader:
// it tells the student what is missing, and they judge the rest.
function scoreAnswer(question, answer) {
    const haystack = String(answer).toLowerCase();
    const covered = [];
    const missed = [];
    question.keyPoints.forEach((point) => {
        const hit = point.keywords.some((kw) => haystack.includes(kw.toLowerCase()));
        (hit ? covered : missed).push(point.label);
    });
    const score = Math.round((covered.length / question.keyPoints.length) * 100);
    return { score, covered, missed };
}

// Asks Claude to judge the answer against the expected points. Returns null if AI is off or the reply is unusable.
async function aiJudge(question, answer) {
    const system =
        "You are a fair but strict interview coach for engineering placement interviews. " +
        "Judge the candidate's answer to the question. Reward correct ideas even when worded differently. " +
        "Penalise wrong or vague statements. Return only a JSON object with keys: " +
        "score (integer 0-100), strengths (array of short strings), gaps (array of short strings), " +
        "modelAnswer (a clear model answer in under 120 words, plain text), tip (one sentence on how to improve). " +
        aiService.SAFETY_NOTE;
    const prompt = [
        `Question (${question.difficulty}, ${question.topic}): ${question.text}`,
        "Expected points a good answer covers:",
        ...question.keyPoints.map((p) => `- ${p.label}`),
        "",
        "Candidate answer:",
        answer,
    ].join("\n");
    try {
        const text = await aiService.callClaude(system, prompt, 700);
        const parsed = aiService.parseJsonObject(text);
        if (!parsed || typeof parsed.score !== "number") return null;
        const clean = (list) => (Array.isArray(list) ? list.map((x) => String(x).slice(0, 200)).slice(0, 6) : []);
        return {
            score: Math.max(0, Math.min(100, Math.round(parsed.score))),
            strengths: clean(parsed.strengths),
            gaps: clean(parsed.gaps),
            modelAnswer: String(parsed.modelAnswer || "").slice(0, 1200),
            tip: String(parsed.tip || "").slice(0, 300),
        };
    } catch (err) {
        console.error("AI judging failed, using keyword check:", err.message);
        return null;
    }
}

// Speech numbers come from the browser, so keep only sane whole numbers.
function cleanSpeech(speech) {
    if (!speech || typeof speech !== "object") return undefined;
    const num = (value, max) => {
        const n = Number(value);
        return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), max) : 0;
    };
    const durationSec = num(speech.durationSec, 3600);
    const words = num(speech.words, 10000);
    if (words === 0 || durationSec === 0) return undefined;
    return {
        durationSec,
        words,
        // Pace is worked out here from words and time rather than trusted from the browser
        wpm: Math.min(Math.round(words / (durationSec / 60)), 400),
        fillers: num(speech.fillers, 1000),
        longPauses: num(speech.longPauses, 1000),
    };
}

// An answer given inside a mock interview must belong to that student's open session,
// be one of its questions, and be the first answer to that question in the session.
async function checkSessionForAnswer(user, sessionId, questionId) {
    if (!mongoose.isValidObjectId(sessionId)) throw createError(400, "Invalid mock interview id");
    const session = await MockSession.findOne({ _id: sessionId, userId: user._id }).lean();
    if (!session) throw createError(404, "Mock interview not found");
    if (session.status !== "in_progress") throw createError(409, "This mock interview has already ended");
    if (!session.questionIds.some((id) => String(id) === String(questionId))) {
        throw createError(400, "That question is not part of this mock interview");
    }
    const already = await Attempt.exists({ sessionId, questionId });
    if (already) throw createError(409, "This question was already answered in this mock interview");
}

async function submitAttemptService(user, questionId, answer, speech, sessionId) {
    if (!mongoose.isValidObjectId(questionId)) throw createError(400, "Invalid question id");
    if (sessionId) await checkSessionForAnswer(user, sessionId, questionId);
    const text = String(answer || "").trim();
    if (text.length < 20) throw createError(400, "Write a fuller answer (at least 20 characters)");
    if (text.length > MAX_ANSWER_CHARS) throw createError(400, `Answer must be ${MAX_ANSWER_CHARS} characters or fewer`);

    const question = await Question.findOne({ _id: questionId, ...visibleTo(user) }).lean();
    if (!question) throw createError(404, "Question not found");

    // A student's own question has no rubric: the answer is saved for self-review, without a score
    if (!question.keyPoints?.length) {
        const attempt = await Attempt.create({
            userId: user._id,
            questionId: question._id,
            topic: question.topic,
            answer: text,
            score: null,
            feedback: { source: "self" },
            speech: cleanSpeech(speech),
            sessionId: sessionId || undefined,
        });
        return { attempt, question: { ...toPublicQuestion(question), modelAnswer: question.modelAnswer || "" } };
    }

    const keywordResult = scoreAnswer(question, text);
    const ai = aiService.isAiEnabled() ? await aiJudge(question, text) : null;
    const feedback = ai
        ? { source: "ai", strengths: ai.strengths, gaps: ai.gaps, modelAnswer: ai.modelAnswer, tip: ai.tip }
        : { source: "keywords" };

    const attempt = await Attempt.create({
        userId: user._id,
        questionId: question._id,
        topic: question.topic,
        answer: text,
        score: ai ? ai.score : keywordResult.score,
        covered: keywordResult.covered,
        missed: keywordResult.missed,
        feedback,
        speech: cleanSpeech(speech),
        sessionId: sessionId || undefined,
    });
    // The model answer is revealed now that the student has answered
    return { attempt, question: { ...toPublicQuestion(question), modelAnswer: question.modelAnswer || "" } };
}

async function listAttemptsService(user, questionId) {
    const filter = { userId: user._id };
    if (questionId) {
        if (!mongoose.isValidObjectId(questionId)) throw createError(400, "Invalid question id");
        filter.questionId = questionId;
    }
    return Attempt.find(filter).sort({ createdAt: -1 }).limit(20).lean();
}

// Per-topic progress: how many answers and the average score, so the student sees weak topics.
async function getProgressService(user) {
    const rows = await Attempt.aggregate([
        { $match: { userId: user._id } },
        { $group: { _id: "$topic", attempts: { $sum: 1 }, averageScore: { $avg: "$score" }, lastScore: { $last: "$score" } } },
        { $sort: { averageScore: 1 } },
    ]);
    // averageScore is null for a topic answered only through self-reviewed questions
    const topics = rows.map((r) => ({ topic: r._id, attempts: r.attempts, averageScore: r.averageScore === null ? null : Math.round(r.averageScore) }));
    const totalAttempts = topics.reduce((sum, t) => sum + t.attempts, 0);

    // Speaking summary across spoken answers: average pace, fillers per answer and long pauses
    const [speaking] = await Attempt.aggregate([
        { $match: { userId: user._id, "speech.words": { $gt: 0 } } },
        { $group: { _id: null, spokenAnswers: { $sum: 1 }, averageWpm: { $avg: "$speech.wpm" }, averageFillers: { $avg: "$speech.fillers" }, averagePauses: { $avg: "$speech.longPauses" } } },
    ]);
    const speakingSummary = speaking
        ? {
            spokenAnswers: speaking.spokenAnswers,
            averageWpm: Math.round(speaking.averageWpm),
            averageFillers: Math.round(speaking.averageFillers * 10) / 10,
            averagePauses: Math.round(speaking.averagePauses * 10) / 10,
        }
        : null;

    // One entry per catalogue topic, tried or not, for the topic cards
    const [triedRows, totalRows, dayRows] = await Promise.all([
        Attempt.aggregate([
            { $match: { userId: user._id } },
            { $group: { _id: { topic: "$topic", q: "$questionId" }, best: { $max: "$score" } } },
            { $group: { _id: "$_id.topic", tried: { $sum: 1 }, average: { $avg: "$best" } } },
        ]),
        Question.aggregate([{ $match: visibleTo(user) }, { $group: { _id: { track: "$track", topic: "$topic" }, total: { $sum: 1 } } }]),
        Attempt.aggregate([
            { $match: { userId: user._id } },
            { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } } } },
        ]),
    ]);
    const triedBy = new Map(triedRows.map((r) => [r._id, r]));
    const totalBy = new Map(totalRows.map((r) => [`${r._id.track}|${r._id.topic}`, r.total]));
    const topicStats = Object.entries(PREP_TOPICS_BY_TRACK).flatMap(([track, list]) => list.map((topic) => {
        const t = triedBy.get(topic);
        return { track, topic, total: totalBy.get(`${track}|${topic}`) || 0, tried: t?.tried || 0, average: t && t.average !== null ? Math.round(t.average) : null };
    }));
    const triedQuestions = topicStats.reduce((n, t) => n + t.tried, 0);
    const totalQuestions = topicStats.reduce((n, t) => n + t.total, 0);

    // Streak: consecutive days with at least one answer, counted back from today (or yesterday, so today is not lost yet)
    const days = new Set(dayRows.map((d) => d._id));
    const istDay = (offset) => new Date(Date.now() + 5.5 * 36e5 - offset * 864e5).toISOString().slice(0, 10);
    let streak = 0;
    const from = days.has(istDay(0)) ? 0 : 1;
    while (days.has(istDay(from + streak))) streak++;

    return { totalAttempts, topics, topicStats, triedQuestions, totalQuestions, streak, speaking: speakingSummary, companies: PREP_COMPANIES };
}

module.exports = { visibleTo, listQuestionsService, submitAttemptService, listAttemptsService, getProgressService, scoreAnswer, cleanSpeech, aiJudge, toPublicQuestion };
