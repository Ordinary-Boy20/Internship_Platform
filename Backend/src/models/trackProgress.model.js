const mongoose = require("mongoose");

const trackProgressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    key: { type: String, required: true },
    track: String,
    module: String,
    // Result of the latest try
    correct: Boolean,
    tries: { type: Number, default: 0 },
}, { timestamps: true });

trackProgressSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model("TrackProgress", trackProgressSchema);
