const mongoose = require("mongoose");
const { QUESTION_TRACKS } = require("../config/prepCatalog");

// One question in an interview, with its answer. Cross-questions and resume questions only exist here.
const turnSchema = new mongoose.Schema({
    kind: { type: String, enum: ["bank", "project", "followup"], default: "bank" },
    round: { type: String, default: "" },
    topic: { type: String, default: "" },
    difficulty: { type: String, default: "medium" },
    text: { type: String, required: true },
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question" },
    keyPoints: { type: [{ label: String, keywords: [String], _id: false }], default: [] },
    modelAnswer: { type: String, default: "" },
    answer: { type: String, default: "", maxlength: 4000 },
    skipped: { type: Boolean, default: false },
    score: { type: Number, default: null, min: 0, max: 100 },
    covered: { type: [String], default: [] },
    missed: { type: [String], default: [] },
    feedback: {
        source: { type: String, default: "keywords" },
        strengths: { type: [String], default: [] },
        gaps: { type: [String], default: [] },
        tip: { type: String, default: "" }
    },
    speech: {
        type: new mongoose.Schema({ durationSec: Number, words: Number, wpm: Number, fillers: Number, longPauses: Number }, { _id: false }),
        default: undefined
    }
});

// One mock interview: its settings, the questions asked in order, and a scorecard once it ends.
const mockSessionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    // Only interviews taken before roles existed have a track
    track: { type: String, enum: QUESTION_TRACKS },
    role: { type: String, default: "" },
    mode: { type: String, default: "" },
    level: { type: String, default: "" },
    turns: { type: [turnSchema], default: [] },
    scorecard: { type: mongoose.Schema.Types.Mixed },
    company: { type: String, default: "" },
    questionIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }], default: [] },
    timeLimitSec: { type: Number, required: true },
    status: { type: String, enum: ["in_progress", "completed"], default: "in_progress" },
    finishedAt: { type: Date },
    summary: {
        answered: { type: Number, default: 0 },
        skipped: { type: Number, default: 0 },
        averageScore: { type: Number, default: 0 },
        averageWpm: { type: Number, default: 0 },
        totalFillers: { type: Number, default: 0 },
        totalLongPauses: { type: Number, default: 0 }
    }
}, { timestamps: true });

mockSessionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("MockSession", mockSessionSchema);
