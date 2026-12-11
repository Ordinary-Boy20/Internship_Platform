const mongoose = require("mongoose");

// A student's structured resume. Students keep several versions (core, Qualcomm, tech...).
// The shape of header and sections is enforced by utils/resumeData.js before saving.
const resumeSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    header: { type: mongoose.Schema.Types.Mixed, default: {} },
    sections: { type: [mongoose.Schema.Types.Mixed], default: [] },
    importedFrom: { type: String, trim: true, maxlength: 120, default: "" },
    // Set when the resume was tailored for a job, e.g. "Graduate Engineer Trainee at Tata Power"
    forJob: { type: String, trim: true, maxlength: 160, default: "" },
}, { timestamps: true });

module.exports = mongoose.model("Resume", resumeSchema);
