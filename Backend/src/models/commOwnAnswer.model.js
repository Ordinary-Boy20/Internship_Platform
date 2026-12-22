const mongoose = require("mongoose");

// A student's own prepared answer for one daily-communication prompt, kept so they can compare it with what they said.
// Only the student who wrote it can read it. One per student per prompt.
const commOwnAnswerSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    promptId: { type: String, required: true, maxlength: 40 },
    text: { type: String, required: true, maxlength: 3000 },
}, { timestamps: true });

commOwnAnswerSchema.index({ userId: 1, promptId: 1 }, { unique: true });

module.exports = mongoose.model("CommOwnAnswer", commOwnAnswerSchema);
