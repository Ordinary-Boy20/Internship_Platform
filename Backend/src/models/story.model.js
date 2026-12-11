const mongoose = require("mongoose");
const { STORY_TAGS } = require("../config/prepCatalog");

// A personal story written once in STAR form and reused across behavioural questions.
const storySchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    situation: { type: String, trim: true, maxlength: 1000, default: "" },
    task: { type: String, trim: true, maxlength: 1000, default: "" },
    action: { type: String, trim: true, maxlength: 1500, default: "" },
    result: { type: String, trim: true, maxlength: 1000, default: "" },
    learning: { type: String, trim: true, maxlength: 1000, default: "" },
    tags: { type: [String], enum: STORY_TAGS, default: [] }
}, { timestamps: true });

module.exports = mongoose.model("Story", storySchema);
