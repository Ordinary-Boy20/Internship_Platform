const mongoose = require("mongoose");
const { QUESTION_TRACKS } = require("../config/prepCatalog");

// One mock interview: the questions asked, in order, and a summary once it ends.
const mockSessionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    track: { type: String, enum: QUESTION_TRACKS, required: true },
    company: { type: String, default: "" },
    questionIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Question" }], required: true },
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
