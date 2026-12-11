const mongoose = require("mongoose");
const AptitudeQuestion = require("../models/aptitudeQuestion.model");
const AptitudeTest = require("../models/aptitudeTest.model");
const { createError } = require("../utils/httpError");
const { APTITUDE_SECTION_KEYS } = require("../data/aptitudeQuestions");

const COUNTS = [10, 20, 30];
const SECONDS_PER_QUESTION = [45, 60, 90];
const GRACE_SEC = 30;   // allowance for network delay when the timer runs out

function shuffledOrder(n) {
    const order = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
}

// What the student sees while the test runs: no answer, no explanation, options in the shuffled order
const toPublicItem = (question, item) => ({
    _id: question._id,
    section: question.section,
    topic: question.topic,
    difficulty: question.difficulty,
    text: question.text,
    options: item.order.map((i) => question.options[i]),
});

async function loadQuestions(test) {
    const questions = await AptitudeQuestion.find({ _id: { $in: test.items.map((i) => i.questionId) } }).lean();
    const byId = new Map(questions.map((q) => [String(q._id), q]));
    return test.items.map((item) => ({ item, question: byId.get(String(item.questionId)) })).filter((x) => x.question);
}

// Starts a test with questions spread across the chosen sections
async function startAptitudeTestService(user, { sections, count, secondsPerQuestion } = {}) {
    const chosen = [...new Set(Array.isArray(sections) ? sections : [])];
    if (chosen.length === 0 || chosen.some((s) => !APTITUDE_SECTION_KEYS.includes(s))) throw createError(400, "Choose at least one valid section");
    const size = Number(count ?? 20);
    if (!COUNTS.includes(size)) throw createError(400, "Choose 10, 20 or 30 questions");
    const perQuestion = Number(secondsPerQuestion ?? 60);
    if (!SECONDS_PER_QUESTION.includes(perQuestion)) throw createError(400, "Choose 45, 60 or 90 seconds per question");

    // Split the count evenly across sections, then top up from any section with questions left
    const share = Math.floor(size / chosen.length);
    const picked = [];
    for (const [index, section] of chosen.entries()) {
        const want = share + (index < size % chosen.length ? 1 : 0);
        picked.push(...await AptitudeQuestion.aggregate([{ $match: { section } }, { $sample: { size: want } }]));
    }
    if (picked.length < size) {
        const more = await AptitudeQuestion.aggregate([
            { $match: { section: { $in: chosen }, _id: { $nin: picked.map((q) => q._id) } } },
            { $sample: { size: size - picked.length } },
        ]);
        picked.push(...more);
    }
    if (picked.length === 0) throw createError(404, "No questions available for these sections");

    // Mix sections so the test feels like a real OA, not blocks of one type
    const mixed = shuffledOrder(picked.length).map((i) => picked[i]);
    const test = await AptitudeTest.create({
        userId: user._id,
        sections: chosen,
        items: mixed.map((q) => ({ questionId: q._id, order: shuffledOrder(q.options.length) })),
        timeLimitSec: mixed.length * perQuestion,
    });
    return publicView(test, mixed.map((q, i) => ({ question: q, item: test.items[i] })));
}

function remainingSec(test) {
    const used = (Date.now() - new Date(test.startedAt).getTime()) / 1000;
    return Math.max(Math.round(test.timeLimitSec - used), 0);
}

function publicView(test, pairs) {
    const base = {
        _id: test._id,
        sections: test.sections,
        status: test.status,
        timeLimitSec: test.timeLimitSec,
        startedAt: test.startedAt,
        createdAt: test.createdAt,
    };
    if (test.status === "in_progress") {
        return { ...base, remainingSec: remainingSec(test), questions: pairs.map(({ question, item }) => toPublicItem(question, item)) };
    }
    // Finished: show answers, explanations and what the student chose
    return {
        ...base,
        finishedAt: test.finishedAt,
        overtime: test.overtime,
        summary: test.summary,
        questions: pairs.map(({ question, item }) => ({
            ...toPublicItem(question, item),
            choice: item.choice,
            correctIndex: item.order.indexOf(question.options.indexOf(question.answer)),
            correct: item.correct,
            timeSec: item.timeSec,
            explanation: question.explanation,
        })),
    };
}

async function findOwnTest(user, testId) {
    if (!mongoose.isValidObjectId(testId)) throw createError(400, "Invalid test id");
    const test = await AptitudeTest.findOne({ _id: testId, userId: user._id });
    if (!test) throw createError(404, "Test not found");
    return test;
}

// Grades the test. answers: [{ questionId, choice, timeSec }] where choice is the shown option index.
async function submitAptitudeTestService(user, testId, { answers } = {}) {
    const test = await findOwnTest(user, testId);
    if (test.status === "completed") throw createError(409, "This test was already submitted");
    if (!Array.isArray(answers)) throw createError(400, "Send your answers as a list");

    const pairs = await loadQuestions(test);
    const given = new Map();
    answers.forEach((a) => {
        if (a && mongoose.isValidObjectId(a.questionId)) given.set(String(a.questionId), a);
    });

    const bySection = {};
    pairs.forEach(({ question, item }) => {
        const answer = given.get(String(question._id));
        const choice = Number.isInteger(answer?.choice) && answer.choice >= 0 && answer.choice < item.order.length ? answer.choice : null;
        const timeSec = Math.min(Math.max(Math.round(Number(answer?.timeSec) || 0), 0), test.timeLimitSec);
        item.choice = choice;
        item.timeSec = timeSec;
        item.correct = choice !== null && question.options[item.order[choice]] === question.answer;
        const s = (bySection[question.section] ||= { section: question.section, total: 0, attempted: 0, correct: 0 });
        s.total += 1;
        if (choice !== null) s.attempted += 1;
        if (item.correct) s.correct += 1;
    });

    const total = pairs.length;
    const attempted = pairs.filter(({ item }) => item.choice !== null).length;
    const correct = pairs.filter(({ item }) => item.correct).length;
    const elapsed = (Date.now() - test.startedAt.getTime()) / 1000;
    test.overtime = elapsed > test.timeLimitSec + GRACE_SEC;
    test.status = "completed";
    test.finishedAt = new Date();
    test.summary = {
        total,
        attempted,
        correct,
        score: total ? Math.round((correct / total) * 100) : 0,
        accuracy: attempted ? Math.round((correct / attempted) * 100) : 0,
        timeUsedSec: Math.min(Math.round(elapsed), test.timeLimitSec),
        bySection: Object.values(bySection),
    };
    test.markModified("items");
    await test.save();
    return publicView(test, pairs);
}

async function getAptitudeTestService(user, testId) {
    const test = await findOwnTest(user, testId);
    return publicView(test, await loadQuestions(test));
}

// Recent tests plus overall accuracy per section across completed tests
async function listAptitudeTestsService(user) {
    const tests = await AptitudeTest.find({ userId: user._id }).sort({ createdAt: -1 }).limit(10)
        .select("sections status timeLimitSec createdAt finishedAt summary overtime").lean();
    const rows = await AptitudeTest.aggregate([
        { $match: { userId: user._id, status: "completed" } },
        { $unwind: "$summary.bySection" },
        { $group: { _id: "$summary.bySection.section", total: { $sum: "$summary.bySection.total" }, attempted: { $sum: "$summary.bySection.attempted" }, correct: { $sum: "$summary.bySection.correct" } } },
    ]);
    const sections = rows.map((r) => ({
        section: r._id,
        total: r.total,
        attempted: r.attempted,
        correct: r.correct,
        accuracy: r.attempted ? Math.round((r.correct / r.attempted) * 100) : 0,
    }));
    return { tests, sections };
}

module.exports = { startAptitudeTestService, submitAptitudeTestService, getAptitudeTestService, listAptitudeTestsService, COUNTS, SECONDS_PER_QUESTION };
