// Adds the practice and aptitude questions to the database and refreshes the content of ones already there
// (matched by text). Only the questions collection is touched, so it is safe to run again.
require("dotenv").config();
const connectDB = require("./config/db");
const mongoose = require("mongoose");
const Question = require("./models/question.model");
const { ALL_QUESTIONS } = require("./data/allQuestions");
const AptitudeQuestion = require("./models/aptitudeQuestion.model");
const { APTITUDE_QUESTIONS } = require("./data/aptitudeQuestions");

(async () => {
    try {
        await connectDB();
        const ops = ALL_QUESTIONS.map(({ text, ...content }) => ({
            updateOne: { filter: { text, ownerId: null }, update: { $set: content, $setOnInsert: { text } }, upsert: true },
        }));
        // Replaces the old unique index on text with one per owner, so students can save their own copies
        await Question.syncIndexes();
        const result = await Question.bulkWrite(ops);
        const total = await Question.countDocuments();
        console.log(`Added ${result.upsertedCount} new and updated ${result.modifiedCount} existing question(s). Total in database: ${total}.`);

        const mcqOps = APTITUDE_QUESTIONS.map(({ text, ...content }) => ({
            updateOne: { filter: { text }, update: { $set: content, $setOnInsert: { text } }, upsert: true },
        }));
        const mcq = await AptitudeQuestion.bulkWrite(mcqOps);
        const mcqTotal = await AptitudeQuestion.countDocuments();
        console.log(`Aptitude: added ${mcq.upsertedCount} new and updated ${mcq.modifiedCount} existing question(s). Total in database: ${mcqTotal}.`);
    } catch (err) {
        console.error("Could not load questions:", err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
