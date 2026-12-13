const TrackItem = require("../models/trackItem.model");
const TrackProgress = require("../models/trackProgress.model");
const TrackTest = require("../models/trackTest.model");
const { TRACKS, ITEMS } = require("../data/tracks");
const { runSql, sameResult } = require("../utils/sqlRun");
const { createError } = require("../utils/httpError");

const staticByKey = new Map(ITEMS.map((i) => [i.key, i]));
const GRACE_SECONDS = 30;

const findTrack = (key) => TRACKS.find((t) => t.key === key);
const modulesOf = (track) => track.groups.flatMap((g) => g.modules);

async function moduleItems(track, module) {
    const stored = await TrackItem.find({ track, module }).sort({ order: 1 }).lean();
    return [...ITEMS.filter((i) => i.track === track && i.module === module), ...stored];
}

async function itemsByKey(keys) {
    const stored = await TrackItem.find({ key: { $in: keys.filter((k) => !staticByKey.has(k)) } }).lean();
    const byKey = new Map(stored.map((i) => [i.key, i]));
    return keys.map((k) => staticByKey.get(k) || byKey.get(k)).filter(Boolean);
}

// What a student may see before answering
const publicItem = (i) => ({
    key: i.key, kind: i.kind, module: i.module, topic: i.topic, text: i.text,
    options: i.options || [],
    columns: i.sql?.columns,
});

const solution = (i) => ({ answer: i.answer, explanation: i.explanation || "", note: i.note || "", solution: i.solution || "" });

async function overview(userId) {
    const [stored, progress, tests] = await Promise.all([
        TrackItem.aggregate([{ $group: { _id: { track: "$track", module: "$module" }, n: { $sum: 1 } } }]),
        TrackProgress.find({ userId }).select("track module correct").lean(),
        TrackTest.find({ userId }).sort({ createdAt: -1 }).limit(20).select("track testKey name score keys finishedAt createdAt").lean(),
    ]);

    const tracks = TRACKS.map((track) => ({
        key: track.key,
        name: track.name,
        blurb: track.blurb,
        projects: track.projects || [],
        groups: track.groups.map((group) => ({
            ...group,
            modules: group.modules.map((m) => {
                const mine = progress.filter((p) => p.track === track.key && p.module === m.key);
                const total = ITEMS.filter((i) => i.track === track.key && i.module === m.key).length
                    + (stored.find((s) => s._id.track === track.key && s._id.module === m.key)?.n || 0);
                return { ...m, type: m.type || "quiz", total, tried: mine.length, correct: mine.filter((p) => p.correct).length };
            }),
        })),
        tests: track.tests.map(({ sections, ...test }) => ({
            ...test, questions: sections.reduce((n, [, count]) => n + count, 0),
        })),
    }));

    return {
        tracks,
        history: tests.map((t) => ({
            _id: t._id, track: t.track, name: t.name, total: t.keys.length, score: t.score,
            finished: Boolean(t.finishedAt), date: t.createdAt,
        })),
    };
}

async function getModule(userId, trackKey, moduleKey) {
    const track = findTrack(trackKey);
    const module = track && modulesOf(track).find((m) => m.key === moduleKey);
    if (!module) throw createError(404, "That section does not exist");

    const [items, progress] = await Promise.all([
        moduleItems(trackKey, moduleKey),
        TrackProgress.find({ userId, track: trackKey, module: moduleKey }).lean(),
    ]);
    const done = new Map(progress.map((p) => [p.key, p.correct]));

    return {
        track: { key: track.key, name: track.name },
        module: { ...module, type: module.type || "quiz" },
        items: items.map((i) => ({ ...publicItem(i), correct: done.has(i.key) ? done.get(i.key) : null })),
    };
}

async function oneItem(key) {
    const [item] = await itemsByKey([String(key)]);
    if (!item) throw createError(404, "Question not found");
    return item;
}

const record = (userId, item, correct) => TrackProgress.updateOne(
    { userId, key: item.key },
    { $set: { track: item.track, module: item.module, correct }, $inc: { tries: 1 } },
    { upsert: true },
);

// mcq: { choice }. sql: { query } or { reveal }. open and code: { reveal } to see it, { knew } to mark it
async function answer(userId, body = {}) {
    const item = await oneItem(body.key);

    if (item.kind === "mcq") {
        const choice = Number(body.choice);
        if (!Number.isInteger(choice) || choice < 0 || choice >= item.options.length) throw createError(400, "Choose one of the options");
        const correct = choice === item.answer;
        await record(userId, item, correct);
        return { correct, ...solution(item) };
    }

    if (item.kind === "sql") {
        if (body.reveal) return solution(item);
        const result = await runSql(item.sql.setup, body.query);
        if (result.error) return { correct: false, result };
        const expected = await runSql(item.sql.setup, item.solution);
        if (expected.error) throw createError(500, "This question has a broken answer");
        const correct = sameResult(result, expected, item.sql.ordered);
        await record(userId, item, correct);
        return { correct, result, expected: { columns: expected.columns, rows: expected.rows } };
    }

    if (typeof body.knew === "boolean") {
        await record(userId, item, body.knew);
        return { correct: body.knew };
    }
    return solution(item);
}

// The sample tables of an SQL question, so the student can see what they are querying
async function tables(key) {
    const item = await oneItem(key);
    if (item.kind !== "sql") throw createError(400, "Only SQL questions have tables");
    const names = await runSql(item.sql.setup, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY rowid");
    if (names.error) throw createError(500, names.error);
    return Promise.all(names.rows.map(async ([name]) => ({ name, ...(await runSql(item.sql.setup, `SELECT * FROM "${name}"`)) })));
}

const shuffled = (list) => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

const secondsLeft = (test) => Math.max(0, Math.round(test.seconds - (Date.now() - test.createdAt.getTime()) / 1000));

async function testView(test) {
    const items = await itemsByKey(test.keys);
    const finished = Boolean(test.finishedAt);
    const track = findTrack(test.track);
    const names = Object.fromEntries(modulesOf(track).map((m) => [m.key, m.name]));
    return {
        _id: test._id, track: test.track, name: test.name, finished, score: test.score, total: items.length,
        secondsLeft: finished ? 0 : secondsLeft(test),
        questions: items.map((i, n) => ({
            ...publicItem(i),
            section: names[i.module],
            ...(finished ? { ...solution(i), chosen: test.answers[n] ?? -1 } : {}),
        })),
    };
}

async function startTest(userId, trackKey, testKey) {
    const track = findTrack(trackKey);
    const spec = track?.tests.find((t) => t.key === testKey);
    if (!spec) throw createError(404, "That test does not exist");

    const keys = [];
    for (const [module, count] of spec.sections) {
        const items = (await moduleItems(trackKey, module)).filter((i) => i.kind === "mcq");
        keys.push(...shuffled(items).slice(0, count).map((i) => i.key));
    }
    if (!keys.length) throw createError(409, "The questions for this test have not been loaded yet");

    const test = await TrackTest.create({
        userId, track: trackKey, testKey, name: spec.name, keys, answers: keys.map(() => -1),
        // A shorter paper gets proportionally less time
        seconds: Math.round((spec.minutes * 60 * keys.length) / spec.sections.reduce((n, [, c]) => n + c, 0)),
    });
    return testView(test);
}

async function findTest(userId, id) {
    const test = await TrackTest.findOne({ _id: id, userId }).catch(() => null);
    if (!test) throw createError(404, "Test not found");
    return test;
}

const getTest = async (userId, id) => testView(await findTest(userId, id));

async function submitTest(userId, id, answers) {
    const test = await findTest(userId, id);
    if (test.finishedAt) throw createError(409, "This test has already been submitted");
    const late = Date.now() - test.createdAt.getTime() > (test.seconds + GRACE_SECONDS) * 1000;
    const items = await itemsByKey(test.keys);

    test.answers = items.map((i, n) => {
        const choice = Array.isArray(answers) ? answers[n] : -1;
        return Number.isInteger(choice) && choice >= 0 && choice < i.options.length ? choice : -1;
    });
    test.score = items.filter((i, n) => test.answers[n] === i.answer).length;
    test.finishedAt = new Date();
    await test.save();

    await Promise.all(items.map((i, n) => (test.answers[n] >= 0 ? record(userId, i, test.answers[n] === i.answer) : null)));
    return { ...(await testView(test)), late };
}

module.exports = { overview, getModule, answer, tables, startTest, getTest, submitTest };
