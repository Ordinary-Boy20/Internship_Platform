const mongoose = require("mongoose");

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

  cgpa: {
    type: Number,
    required: true,
    min: 0,
    max: 10,
    index: true
  },

  skills: [{
    type: String,
    index: true
  }],

  branch: {
    type: String,
    enum: ['CSE', 'EE', 'ME', 'Civil', 'ECE', 'Other'],
    required: true
  },

  answers: [
    {
      fieldKey: { type: String, required: true }, 
      answer: { type: String, required: true }
    }
  ],

  resumeUrl: {
    type: String,
    required: true
  },

  status: {
    type: String,
    enum: ["applied", "under_review", "shortlisted", "rejected"],
    default: "applied"
  }

}, { timestamps: true });

applicationSchema.index({ studentId: 1, internshipId: 1 }, { unique: true });

const applicationModel = mongoose.model('Application', applicationSchema);

module.exports = applicationModel;