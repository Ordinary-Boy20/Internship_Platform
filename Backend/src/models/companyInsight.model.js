const mongoose = require("mongoose");

// What public posts say about interviewing at one company: questions and skills with how many posts mention them.
// Only short questions and links are kept, never whole posts. The record deletes itself when it expires.
const companyInsightSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true, trim: true, maxlength: 130 },
    company: { type: String, required: true, trim: true, maxlength: 60 },
    role: { type: String, trim: true, maxlength: 60, default: "" },
    status: { type: String, enum: ["ready", "empty"], default: "ready" },
    questions: [{ _id: false, text: String, round: String, topic: String, count: Number, sources: [Number] }],
    skills: [{ _id: false, name: String, count: Number, sources: [Number] }],
    sources: [{ _id: false, id: Number, type: { type: String }, site: String, title: String, url: String, date: String }],
    postCount: { type: Number, default: 0 },
    warnings: [String],
    fetchedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true });

module.exports = mongoose.model("CompanyInsight", companyInsightSchema);
