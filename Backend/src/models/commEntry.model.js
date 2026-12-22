const mongoose = require("mongoose");

// One daily communication answer, with its automatic scores. Only the student who wrote it can read it.
const commEntrySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    promptId: { type: String, required: true, maxlength: 40 },
    kind: { type: String, required: true, maxlength: 20 },
    prompt: { type: String, required: true, maxlength: 300 },
    mode: { type: String, enum: ["typed", "spoken"], default: "typed" },
    seconds: { type: Number, min: 0, max: 900, default: 0 },
    text: { type: String, required: true, maxlength: 3000 },
    metrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    scores: { clarity: Number, structure: Number, fluency: Number, vocabulary: Number, overall: Number },
    fillers: [{ _id: false, word: String, count: Number }],
    weak: [{ _id: false, word: String, count: Number }],
    missing: [String],
    focus: { type: String, maxlength: 300, default: "" },
    // Camera eye-contact estimate for a spoken answer: { percent, faceShare, awayCount, longestAway, seconds, advice }. Never any video.
    eye: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

commEntrySchema.index({ userId: 1, day: -1 });

module.exports = mongoose.model("CommEntry", commEntrySchema);
