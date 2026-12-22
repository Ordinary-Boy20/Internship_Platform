const mongoose = require("mongoose");

// One student's tracking of one internship: a researched target (targetId) or a company they added themselves (custom).
// Only the student who made it can read it.
const internTrackSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetId: { type: String, required: true, maxlength: 60 },
    custom: { type: Boolean, default: false },
    name: { type: String, maxlength: 80, default: "" },
    city: { type: String, maxlength: 60, default: "" },
    link: { type: String, maxlength: 300, default: "" },
    status: { type: String, enum: ["interested", "applied", "test", "interview", "offer", "rejected"], default: "interested" },
    applyBy: { type: String, default: "" },
    nextStepOn: { type: String, default: "" },
    nextStep: { type: String, maxlength: 120, default: "" },
    notes: { type: String, maxlength: 1000, default: "" },
}, { timestamps: true });

internTrackSchema.index({ userId: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model("InternTrack", internTrackSchema);
