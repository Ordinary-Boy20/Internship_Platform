// Loads the private career track questions (company papers) from Backend/private into the database.
// That folder is not part of the repository, so run this from the computer that has it, with MONGO_URI
// pointing at the database to fill. Only the track questions collection is touched.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const TrackItem = require("./models/trackItem.model");
const { parseItems, hash } = require("./utils/itemFormat");
const { runSql } = require("./utils/sqlRun");

const ROOT = path.resolve(__dirname, "../private/accenture");
const TRACK = "data-analyst";

function readQuiz() {
    return ["common-apps", "pseudocode", "networking-cloud", "computer-science"].flatMap((module) => {
        const file = path.join(ROOT, `${module}.txt`);
        return fs.existsSync(file) ? parseItems(fs.readFileSync(file, "utf8"), { track: TRACK, module }) : [];
    });
}

async function readSql() {
    const file = path.join(ROOT, "sql.js");
    if (!fs.existsSync(file)) return [];
    const { SCHEMAS, QUESTIONS } = require(file);

    const items = [];
    for (const [i, q] of QUESTIONS.entries()) {
        const setup = SCHEMAS[q.schema];
        const result = await runSql(setup, q.answer);
        // A question whose own answer does not run, or returns nothing, would be impossible to solve
        if (result.error) throw new Error(`SQL question ${i + 1}: ${result.error}`);
        if (!result.rows.length) throw new Error(`SQL question ${i + 1}: the answer returns no rows`);
        items.push({
            key: `${TRACK}:sql-lab:${hash(q.text).slice(0, 12)}`, track: TRACK, module: "sql-lab", kind: "sql",
            topic: q.topic, text: q.text, explanation: q.explanation || "", note: q.note || "", solution: q.answer,
            sql: { setup, ordered: Boolean(q.ordered), columns: q.columns }, order: i,
        });
    }
    return items;
}

function readCoding() {
    const file = path.join(ROOT, "coding.json");
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, "utf8")).map((p, i) => ({
        key: `${TRACK}:coding:${hash(p.title).slice(0, 12)}`, track: TRACK, module: "coding", kind: "code",
        topic: p.topic, text: p.text, solution: p.solution, explanation: p.explanation || "", note: p.note || "", order: i,
    }));
}

(async () => {
    try {
        if (!fs.existsSync(ROOT)) throw new Error(`No questions found: ${ROOT} does not exist`);
        const items = [...readQuiz(), ...(await readSql()), ...readCoding()];
        await connectDB();
        await TrackItem.syncIndexes();
        const result = await TrackItem.bulkWrite(items.map((item) => ({
            replaceOne: { filter: { key: item.key }, replacement: item, upsert: true },
        })));
        // Questions that were removed or reworded in the files are removed here too
        const stale = await TrackItem.deleteMany({ track: TRACK, key: { $nin: items.map((i) => i.key) } });
        console.log(`Loaded ${items.length} questions: ${result.upsertedCount} new, ${result.modifiedCount} updated, ${stale.deletedCount} removed.`);
    } catch (err) {
        console.error("Could not load track questions:", err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
