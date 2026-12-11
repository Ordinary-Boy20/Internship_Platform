const mongoose = require("mongoose");
const { APTITUDE_SECTION_KEYS } = require("../data/aptitudeQuestions");

// One timed online test. Options are shuffled per test, so `order` keeps the order the student saw.
const itemSchema = new mongoose.Schema({
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "AptitudeQuestion", required: true },
    order: { type: [Number], required: true },
    choice: { type: Number, default: null },      // index in the shown order, null if unanswered
    correct: { type: Boolean, default: false },
    timeSec: { type: Number, default: 0 },
}, { _id: false });

const aptitudeTestSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sections: { type: [String], enum: APTITUDE_SECTION_KEYS, required: true },
    items: { type: [itemSchema], required: true },
    timeLimitSec: { type: Number, required: true },
    startedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["in_progress", "completed"], default: "in_progress" },
    finishedAt: Date,
    overtime: { type: Boolean, default: false },
    summary: {
        total: Number,
        attempted: Number,
        correct: Number,
        score: Number,          // percent of all questions
        accuracy: Number,       // percent of attempted questions
        timeUsedSec: Number,
        bySection: [{ _id: false, section: String, total: Number, attempted: Number, correct: Number }],
    },
}, { timestamps: true });

module.exports = mongoose.model("AptitudeTest", aptitudeTestSchema);
