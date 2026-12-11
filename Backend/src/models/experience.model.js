const mongoose = require("mongoose");
const { PREP_COMPANY_SLUGS } = require("../config/prepCatalog");

// An interview experience the student pasted (their own notes or a senior's, Reddit, GfG write-up).
// The questions taken from it are saved as the student's own practice questions.
const experienceSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    companySlug: { type: String, enum: [...PREP_COMPANY_SLUGS, ""], default: "" },
    role: { type: String, trim: true, maxlength: 100, default: "" },
    year: { type: Number, min: 2000, max: 2100 },
    source: { type: String, trim: true, maxlength: 100, default: "" },
    text: { type: String, trim: true, maxlength: 20000, default: "" },
    questionCount: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model("Experience", experienceSchema);
