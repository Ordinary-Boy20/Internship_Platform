const mongoose = require("mongoose");
const internshipModel = require("../models/internship.model");
const { createError } = require("../utils/httpError");
const { computeMatch } = require("./match.service");
const { BRANCHES, INTERNSHIP_TYPES, FORM_FIELD_TYPES, APPLY_MODES } = require("../config/constants");

const toList = (value) => {
    if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
    if (typeof value === "string") return value.split(",").map((v) => v.trim()).filter(Boolean);
    return [];
};

function sanitizeEligibility(eligibility = {}) {
    const minCgpa = Number(eligibility.minCgpa ?? 0);
    if (Number.isNaN(minCgpa) || minCgpa < 0 || minCgpa > 10) {
        throw createError(400, "Minimum CGPA must be between 0 and 10");
    }

    const branches = toList(eligibility.branches);
    if (branches.some((b) => !BRANCHES.includes(b))) {
        throw createError(400, "Invalid branch in eligibility");
    }

    return {
        minCgpa,
        branches,
        preferredSkills: toList(eligibility.preferredSkills),
    };
}

function sanitizeFormFields(fields, required) {
    if (!Array.isArray(fields) || fields.length === 0) {
        if (required) throw createError(400, "At least one application question is required");
        return [];
    }

    const keys = new Set();
    return fields.map((field) => {
        const label = String(field?.label || "").trim();
        const key = String(field?.key || label)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");

        if (!label || !key) throw createError(400, "Every application question needs a label");
        if (keys.has(key)) throw createError(400, `Duplicate question key: ${key}`);
        keys.add(key);

        const type = field.type || "text";
        if (!FORM_FIELD_TYPES.includes(type)) throw createError(400, `Invalid question type: ${type}`);

        return { key, label, type, required: Boolean(field.required) };
    });
}

async function createInternshipService(user, data) {
    const { title, companyName, description, eligibility, formFields, deadline, stipend, location, type, applyMode, formLink } = data;

    if (user.role !== "admin") {
        throw createError(403, "Unauthorized!! Only admin can create internships");
    }

    if (!title || !companyName || !deadline) {
        throw createError(400, "Title, company name and deadline are required");
    }

    const deadlineDate = new Date(deadline);
    if (Number.isNaN(deadlineDate.getTime()) || deadlineDate <= new Date()) {
        throw createError(400, "Deadline must be a valid future date");
    }

    const mode = applyMode || "portal";
    if (!APPLY_MODES.includes(mode)) throw createError(400, "Invalid apply mode");
    let link = String(formLink || "").trim();
    if (mode === "google_form") {
        try {
            const url = new URL(link);
            if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error();
        } catch (err) {
            throw createError(400, "Paste the Google Form link students should use");
        }
    }

    const stipendValue = Number(stipend || 0);
    if (Number.isNaN(stipendValue) || stipendValue < 0) {
        throw createError(400, "Stipend must be a positive number");
    }

    const internshipType = type || "full-time";
    if (!INTERNSHIP_TYPES.includes(internshipType)) {
        throw createError(400, "Invalid internship type");
    }

    return internshipModel.create({
        title: String(title).trim(),
        companyName: String(companyName).trim(),
        description: String(description || "").trim(),
        eligibility: sanitizeEligibility(eligibility),
        formFields: sanitizeFormFields(formFields, mode === "portal"),
        applyMode: mode,
        formLink: mode === "google_form" ? link : "",
        deadline: deadlineDate,
        stipend: stipendValue,
        location: String(location || "").trim(),
        type: internshipType,
        createdBy: user._id,
    });
}

// Students get a match score attached to every internship; admins get the plain list.
const withMatch = (internship, user) => {
    if (user?.role !== "student") return internship;
    return { ...internship, match: computeMatch(internship, user) };
};

async function getAllInternshipService(user) {
    const internships = await internshipModel.find().sort({ deadline: 1 }).lean();
    return internships.map((internship) => withMatch(internship, user));
}

async function getInternshipByIdService(id, user) {
    if (!mongoose.isValidObjectId(id)) {
        throw createError(400, "Invalid internship id");
    }

    const internship = await internshipModel.findById(id).lean();
    if (!internship) {
        throw createError(404, "Internship not found");
    }

    return withMatch(internship, user);
}

module.exports = {
    createInternshipService,
    getAllInternshipService,
    getInternshipByIdService,
};
