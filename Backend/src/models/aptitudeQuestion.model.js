const mongoose = require("mongoose");
const { APTITUDE_SECTION_KEYS } = require("../data/aptitudeQuestions");

// A multiple-choice question for online test practice. The answer is never sent before the test ends.
const aptitudeQuestionSchema = new mongoose.Schema({
    section: { type: String, enum: APTITUDE_SECTION_KEYS, required: true, index: true },
    topic: { type: String, required: true, trim: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    text: { type: String, required: true, unique: true, trim: true },
    options: {
        type: [String],
        validate: { validator: (v) => v.length >= 2 && v.length <= 5 && new Set(v).size === v.length, message: "Give 2 to 5 different options" },
    },
    answer: {
        type: String,
        required: true,
        validate: { validator(v) { return this.options.includes(v); }, message: "The answer must be one of the options" },
    },
    explanation: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("AptitudeQuestion", aptitudeQuestionSchema);
