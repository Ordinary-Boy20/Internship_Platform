const mongoose = require("mongoose");
const { BRANCHES, APPLICATION_STATUSES } = require("../config/constants");

const applicationSchema = new mongoose.Schema({

  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },

  internshipId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Internship",
    required: true,
    index: true
  },

  // Snapshot of the student's profile at the time of applying
  cgpa: {
    type: Number,
    required: true,
    min: 0,
    max: 10
  },

  skills: [{
    type: String
  }],

  branch: {
    type: String,
    enum: BRANCHES,
    required: true
  },

  answers: [
    {
      fieldKey: { type: String, required: true },
      answer: { type: String, required: true }
    }
  ],

  // Google Form applications have no answers or resume in the app; they are recorded by the student
  resumeUrl: {
    type: String,
    default: ""
  },

  source: {
    type: String,
    enum: ["portal", "google_form"],
    default: "portal"
  },

  status: {
    type: String,
    enum: APPLICATION_STATUSES,
    default: "applied"
  },

  // AI-generated (or rule-based fallback) screening insight, generated on demand by an admin
  aiInsight: {
    summary: { type: String },
    strengths: { type: [String], default: undefined },
    gaps: { type: [String], default: undefined },
    recommendation: { type: String, enum: ["shortlist", "review", "reject"] },
    source: { type: String, enum: ["ai", "rules"] },
    generatedAt: { type: Date }
  }

}, { timestamps: true });

applicationSchema.index({ studentId: 1, internshipId: 1 }, { unique: true });

const applicationModel = mongoose.model('Application', applicationSchema);

module.exports = applicationModel;
