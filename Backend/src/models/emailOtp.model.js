const mongoose = require("mongoose");

// The latest registration code sent to one email address. MongoDB deletes the record a day after its window starts,
// which keeps the daily send count alive for as long as it matters.
const emailOtpSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    codeHash: { type: String, default: "" },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, required: true },
    sentCount: { type: Number, default: 0 },
    windowStart: { type: Date, required: true },
    purgeAt: { type: Date, required: true },
});

emailOtpSchema.index({ purgeAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("EmailOtp", emailOtpSchema);
