const mongoose = require("mongoose");

const trackTestSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    track: { type: String, required: true },
    testKey: { type: String, required: true },
    name: String,
    keys: [String],
    // Chosen option per question, -1 when left blank
    answers: [Number],
    seconds: Number,
    finishedAt: Date,
    score: Number,
}, { timestamps: true });

module.exports = mongoose.model("TrackTest", trackTestSchema);
