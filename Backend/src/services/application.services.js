const mongoose = require("mongoose");
const Internship = require("../models/internship.model");
const applicationModel = require("../models/application.model");
const { createError } = require("../utils/httpError");
const { computeMatch } = require("./match.service");
const { ADMIN_REVIEWABLE_STATUSES } = require("../config/constants");

const isHttpUrl = (value) => {
    try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
    } catch (err) {
        return false;
    }
};

// Student applies to an internship
async function applyToInternshipService(user, data) {
    const { internshipId, answers = [], resumeUrl, source } = data;

    if (user.role !== "student") {
        throw createError(403, "Forbidden. Only students can apply");
    }

    if (!internshipId || !mongoose.isValidObjectId(internshipId)) {
        throw createError(400, "Invalid internship id");
    }

    if (!Array.isArray(answers)) {
        throw createError(400, "Answers must be a list");
    }

    const internship = await Internship.findById(internshipId);
    if (!internship) {
        throw createError(404, "Internship does not exist");
    }

    // Google Form mode: the student filled the company's form and records it here.
    if (internship.applyMode === "google_form") {
        if (!user.rollNumber) {
            throw createError(400, "Add your roll number in your profile before recording an application");
        }
    } else if (!isHttpUrl(resumeUrl)) {
        throw createError(400, "Resume URL must be a valid http(s) link");
    }

    if (internship.status !== "active") {
        throw createError(403, "Internship is not active");
    }

    if (new Date() > internship.deadline) {
        throw createError(403, "Application deadline has passed");
    }

    const match = computeMatch(internship, user);
    if (!match.eligible) {
        throw createError(403, match.reasons.join(". "));
    }

    const existing = await applicationModel.findOne({ studentId: user._id, internshipId });
    if (existing) {
        throw createError(409, "You have already applied to this internship");
    }

    if (internship.applyMode === "google_form") {
        const match = computeMatch(internship, user);
        if (!match.eligible) throw createError(403, match.reasons.join(". "));
        const existingForm = await applicationModel.findOne({ studentId: user._id, internshipId });
        if (existingForm) throw createError(409, "You have already recorded an application for this internship");
        return applicationModel.create({
            studentId: user._id,
            internshipId,
            cgpa: user.cgpa,
            skills: user.skills,
            branch: user.branch,
            answers: [],
            resumeUrl: "",
            source: "google_form",
            status: "applied",
        });
    }

    // Keep only answers for questions this internship actually asks, and enforce required ones
    const answerMap = new Map(
        answers
            .filter((a) => a && typeof a.fieldKey === "string")
            .map((a) => [a.fieldKey, String(a.answer ?? "").trim()])
    );

    const cleanAnswers = [];
    for (const field of internship.formFields) {
        const value = answerMap.get(field.key) || "";
        if (field.required && !value) {
            throw createError(400, `"${field.label}" is required`);
        }
        if (value) {
            cleanAnswers.push({ fieldKey: field.key, answer: value.slice(0, 2000) });
        }
    }

    return applicationModel.create({
        studentId: user._id,
        internshipId,
        cgpa: user.cgpa,
        skills: user.skills,
        branch: user.branch,
        answers: cleanAnswers,
        resumeUrl,
        source: "portal",
        status: "applied",
    });
}

// Application of the logged in student
async function getMyApplicationService(filter) {
    return applicationModel
        .find(filter)
        .populate("internshipId")
        .sort({ createdAt: -1 });
}

// All applicants of an internship, ranked by match score. Only the internship's creator may view them.
async function getMyApplicantsService(adminUser, internshipId) {
    if (!mongoose.isValidObjectId(internshipId)) {
        throw createError(400, "Invalid internship id");
    }

    const internship = await Internship.findById(internshipId).lean();
    if (!internship) {
        throw createError(404, "Internship does not exist");
    }

    if (String(internship.createdBy) !== String(adminUser._id)) {
        throw createError(403, "You can only view applicants of your own internships");
    }

    const applications = await applicationModel
        .find({ internshipId })
        .populate("studentId", "name email rollNumber cgpa branch skills")
        .sort({ createdAt: -1 });

    return applications
        .map((app) => {
            const data = app.toJSON();
            // Score uses the snapshot the student submitted with, not their current profile
            data.match = computeMatch(internship, { cgpa: app.cgpa, skills: app.skills, branch: app.branch });
            return data;
        })
        .sort((a, b) => b.match.score - a.match.score);
}

// Admin moves an application to a new stage
async function updateApplicationStatusService(adminUser, applicationId, status) {
    if (!mongoose.isValidObjectId(applicationId)) {
        throw createError(400, "Invalid application id");
    }

    if (!ADMIN_REVIEWABLE_STATUSES.includes(status)) {
        throw createError(400, `Status must be one of: ${ADMIN_REVIEWABLE_STATUSES.join(", ")}`);
    }

    const application = await applicationModel.findById(applicationId);
    if (!application) {
        throw createError(404, "Application does not exist");
    }

    const internship = await Internship.findById(application.internshipId).lean();
    if (!internship || String(internship.createdBy) !== String(adminUser._id)) {
        throw createError(403, "You can only update applications for your own internships");
    }

    application.status = status;
    await application.save();

    return application;
}

module.exports = {
    applyToInternshipService,
    getMyApplicationService,
    getMyApplicantsService,
    updateApplicationStatusService,
};

// Move many applicants at once, e.g. paste the roll numbers from the shortlist PDF
async function bulkUpdateStageService(adminUser, internshipId, rollNumbers, status) {
    if (!mongoose.isValidObjectId(internshipId)) {
        throw createError(400, "Invalid internship id");
    }
    if (!ADMIN_REVIEWABLE_STATUSES.includes(status)) {
        throw createError(400, `Stage must be one of: ${ADMIN_REVIEWABLE_STATUSES.join(", ")}`);
    }
    const rolls = [...new Set((Array.isArray(rollNumbers) ? rollNumbers : [])
        .map((r) => String(r).trim().toUpperCase())
        .filter(Boolean))];
    if (rolls.length === 0) {
        throw createError(400, "Add at least one roll number");
    }

    const internship = await Internship.findById(internshipId).lean();
    if (!internship) throw createError(404, "Internship does not exist");
    if (String(internship.createdBy) !== String(adminUser._id)) {
        throw createError(403, "You can only update applicants of your own internships");
    }

    const applications = await applicationModel
        .find({ internshipId })
        .populate("studentId", "rollNumber name");

    const matched = new Map();
    applications.forEach((app) => {
        const roll = app.studentId?.rollNumber;
        if (roll) matched.set(roll, app);
    });

    const notFound = rolls.filter((r) => !matched.has(r));
    const toUpdate = rolls.filter((r) => matched.has(r)).map((r) => matched.get(r));

    if (toUpdate.length) {
        await applicationModel.updateMany(
            { _id: { $in: toUpdate.map((a) => a._id) } },
            { $set: { status } }
        );
    }

    return { updated: toUpdate.length, notFound, stage: status };
}

module.exports.bulkUpdateStageService = bulkUpdateStageService;

