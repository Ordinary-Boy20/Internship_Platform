const mongoose = require("mongoose");

// One student's preparation workspace for one job: the requirements checklist, the day-by-day plan and key dates.
// Practice results are not copied here; they are read live, so the readiness score always reflects current work.
const taskSchema = new mongoose.Schema({
    id: { type: String, required: true },
    day: { type: Number, required: true },
    date: { type: String, required: true },
    type: { type: String, required: true },
    title: { type: String, required: true, maxlength: 200 },
    detail: { type: String, default: "", maxlength: 400 },
    minutes: { type: Number, default: 0 },
    topic: { type: String, default: "" },
    link: { type: String, default: "" },
    done: { type: Boolean, default: false },
}, { _id: false });

const termSchema = new mongoose.Schema({
    key: { type: String, required: true },
    label: { type: String, required: true },
    kind: { type: String, default: "term" },
    must: { type: Boolean, default: false },
    weight: { type: Number, default: 1 },
    // What the resume showed when the plan was made: found, profile (profile only) or missing
    status: { type: String, default: "missing" },
    where: { type: [String], default: [] },
    // The student's own tick: "I can talk about this confidently"
    ready: { type: Boolean, default: false },
}, { _id: false });

const jobPlanSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, trim: true, maxlength: 120, default: "" },
    company: { type: String, trim: true, maxlength: 120, default: "" },
    internshipId: { type: mongoose.Schema.Types.ObjectId, ref: "Internship", default: null },
    jobText: { type: String, maxlength: 20000, default: "" },
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: "Resume", default: null },
    startDate: { type: String, required: true },
    targetDate: { type: String, required: true },
    hoursPerDay: { type: Number, min: 1, max: 4, default: 2 },
    rounds: {
        aptitude: { type: Boolean, default: false },
        technical: { type: Boolean, default: true },
        hr: { type: Boolean, default: true },
    },
    topics: { type: [{ _id: false, topic: String, track: String, importance: Number, hits: Number }], default: [] },
    confidentTopics: { type: [String], default: [] },
    terms: { type: [termSchema], default: [] },
    tasks: { type: [taskSchema], default: [] },
    keyDates: { type: [{ _id: false, label: { type: String, maxlength: 80 }, date: String }], default: [] },
    projectIdeaId: { type: String, default: "" },
    crash: { type: Boolean, default: false },
    skipped: { type: Number, default: 0 },
}, { timestamps: true });

jobPlanSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model("JobPlan", jobPlanSchema);
