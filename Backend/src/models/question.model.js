const mongoose = require("mongoose");
const { QUESTION_TRACKS, PREP_COMPANY_SLUGS, PREP_TOPICS, STORY_TAGS } = require("../config/prepCatalog");

// A practice question. keyPoints are the expected ideas in a good answer; they are used for scoring
// and are never sent to students, so the practice stays honest.
const keyPointSchema = new mongoose.Schema({
    label: { type: String, required: true },
    keywords: { type: [String], required: true }
}, { _id: false });

const questionSchema = new mongoose.Schema({
    track: { type: String, enum: QUESTION_TRACKS, default: "core", index: true },
    topic: { type: String, enum: PREP_TOPICS, required: true, index: true },
    text: { type: String, required: true, trim: true },
    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
    companies: { type: [String], enum: PREP_COMPANY_SLUGS, default: [] },
    // Curated questions need at least two key points. A student's own questions (ownerId set) have none
    // and are self-reviewed.
    keyPoints: {
        type: [keyPointSchema],
        validate: { validator(v) { return Boolean(this.ownerId) || v.length >= 2; }, message: "Give at least two key points" },
    },
    // Shown only after the student has answered
    modelAnswer: { type: String, default: "" },
    // For behavioural questions: which kinds of personal story fit
    storyTags: { type: [String], enum: STORY_TAGS, default: [] },
    source: { type: String, default: "Curated: common electrical interview topics" },
    // Set for questions a student added from an interview experience. Only that student sees them.
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    experienceId: { type: mongoose.Schema.Types.ObjectId, ref: "Experience", default: null, index: true }
}, { timestamps: true });

// The same text can exist once in the shared bank and once per student
questionSchema.index({ text: 1, ownerId: 1 }, { unique: true });

module.exports = mongoose.model("Question", questionSchema);
