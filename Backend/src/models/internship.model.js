const mongoose = require('mongoose');
const { BRANCHES, INTERNSHIP_TYPES, FORM_FIELD_TYPES, APPLY_MODES } = require('../config/constants');

const internshipSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, "Internship title is required"],
        trim: true
    },
    companyName: {
        type: String,
        required: [true, "Company name is required"],
        trim: true
    },
    description: {
        type: String,
        trim: true,
        default: ""
    },
    eligibility: {
        minCgpa: {
            type: Number,
            default: 0,
            min: 0,
            max: 10,
            index: true
        },
        branches: [{
            type: String,
            enum: BRANCHES,
            trim: true
        }],
        // Skills are a preference used for match scoring; they never block an application.
        preferredSkills: [{
            type: String,
            trim: true
        }]
    },
    formFields: [{
        key: { type: String, required: true, trim: true },
        label: { type: String, required: true, trim: true },
        type: {
            type: String,
            enum: FORM_FIELD_TYPES,
            default: "text"
        },
        required: { type: Boolean, default: false }
    }],
    // 'google_form': students apply on the company's Google Form and record it here.
    // 'portal': students answer the questions below inside the app.
    applyMode: {
        type: String,
        enum: APPLY_MODES,
        default: "portal"
    },
    formLink: {
        type: String,
        trim: true,
        default: ""
    },
    deadline: {
        type: Date,
        required: [true, "Application deadline is required"]
    },
    status: {
        type: String,
        enum: ["active", "closed"],
        default: "active"
    },
    stipend: {
        type: Number,
        default: 0,
        min: 0
    },
    location: {
        type: String,
        trim: true,
        default: ""
    },
    type: {
        type: String,
        enum: INTERNSHIP_TYPES,
        default: "full-time"
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    }
}, {
    timestamps: true
});

const InternshipModel = mongoose.model('Internship', internshipSchema);

module.exports = InternshipModel;
