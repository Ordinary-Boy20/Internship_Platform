const mongoose = require("mongoose");

// One practice answer. Stored so students can see their history and progress over time.
const attemptSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    questionId: { type: mongoose.Schema.Types.ObjectId, ref: "Question", required: true, index: true },
    // Set when the answer was given inside a mock interview
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: "MockSession", index: true },
    topic: { type: String, required: true },
    answer: { type: String, required: true, maxlength: 4000 },
    // null for a student's own questions, which have no rubric and are self-reviewed
    score: { type: Number, default: null, min: 0, max: 100 },
    covered: { type: [String], default: [] },
    missed: { type: [String], default: [] },
    // How the score was produced: "ai" (Claude judged the answer) or "keywords" (fallback check)
    feedback: {
        source: { type: String, enum: ["ai", "keywords", "self"], default: "keywords" },
        strengths: { type: [String], default: [] },
        gaps: { type: [String], default: [] },
        modelAnswer: { type: String, default: "" },
        tip: { type: String, default: "" }
    },
    // Set only when the answer was spoken: pace and delivery numbers measured in the browser
    speech: {
        type: new mongoose.Schema({
            durationSec: { type: Number, min: 0 },
            words: { type: Number, min: 0 },
            wpm: { type: Number, min: 0 },
            fillers: { type: Number, min: 0 },
            longPauses: { type: Number, min: 0 }
        }, { _id: false }),
        default: undefined
    }
}, { timestamps: true });

attemptSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Attempt", attemptSchema);
