const mongoose = require("mongoose");
const { NOTICE_CATEGORIES } = require("../config/constants");

const noticeSchema = new mongoose.Schema({
    title: { type: String, required: [true, "Title is required"], trim: true, maxlength: 200 },
    body: { type: String, required: [true, "Body is required"], trim: true, maxlength: 2000 },
    category: { type: String, enum: NOTICE_CATEGORIES, default: "general" },
    pinned: { type: Boolean, default: false },
    expiresAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Notice", noticeSchema);
