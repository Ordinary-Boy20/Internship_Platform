const mongoose = require("mongoose");
const Resume = require("../models/resume.model");
const { createError } = require("../utils/httpError");
const { parseResumeFile } = require("../utils/resumeParse");
const { sanitizeResume } = require("../utils/resumeData");
const { renderPdf, fitToOnePage } = require("../utils/resumePdf");
const { renderLatex } = require("../utils/resumeLatex");
const { MAX_RESUME_BYTES } = require("./resume.service");
const { resolveJob, jobKeywords } = require("./jobMatch.service");
const { tailorResume } = require("../utils/resumeTailor");
const { suggestProjects } = require("../utils/projectSuggest");

const MAX_RESUMES = 10;

// LaTeX can only change in whole steps: 11pt, 10pt, then 10pt with slightly smaller page margins.
// The layout values mirror what the tight preamble does, so the fit check matches the real output.
const LATEX_TIERS = [
    { scale: 1, pt: 11 },
    { scale: 0.91, pt: 10 },
    { scale: 0.91, pt: 10, tight: true, layout: { x: 28.8, top: 12, bottom: 17 } },
];

const toPublic = (doc) => ({
    _id: doc._id, title: doc.title, header: doc.header, sections: doc.sections,
    importedFrom: doc.importedFrom, forJob: doc.forJob, createdAt: doc.createdAt, updatedAt: doc.updatedAt,
});

async function findOwn(user, id) {
    if (!mongoose.isValidObjectId(id)) throw createError(404, "Resume not found");
    const doc = await Resume.findOne({ _id: id, userId: user._id });
    if (!doc) throw createError(404, "Resume not found");
    return doc;
}

// Reads an old resume into editable sections. Nothing is saved until the student saves it.
async function importResumeService(file) {
    if (!file) throw createError(400, "Choose your resume file to upload");
    if (file.size > MAX_RESUME_BYTES) throw createError(400, "Resume must be 5 MB or smaller");
    let parsed;
    try {
        parsed = await parseResumeFile(file);
    } catch (err) {
        if (err.statusCode) throw createError(err.statusCode, err.message);
        throw createError(422, "Could not read this file. Try a text-based PDF or a .docx file.");
    }
    const base = (file.originalname || "Imported resume").replace(/\.[^.]+$/, "");
    return { ...sanitizeResume({ ...parsed, title: base }), importedFrom: file.originalname || "" };
}

async function listResumesService(user) {
    const docs = await Resume.find({ userId: user._id }).sort({ updatedAt: -1 }).select("title header.name importedFrom forJob updatedAt createdAt");
    return docs.map((d) => ({ _id: d._id, title: d.title, name: d.header?.name || "", importedFrom: d.importedFrom, forJob: d.forJob, updatedAt: d.updatedAt }));
}

async function createResumeService(user, body) {
    const count = await Resume.countDocuments({ userId: user._id });
    if (count >= MAX_RESUMES) throw createError(400, `You can keep up to ${MAX_RESUMES} resumes. Delete one first.`);
    const data = sanitizeResume(body);
    const doc = await Resume.create({ ...data, userId: user._id, importedFrom: String(body.importedFrom || "").slice(0, 120), forJob: String(body.forJob || "").slice(0, 160) });
    return toPublic(doc);
}

async function getResumeService(user, id) {
    return toPublic(await findOwn(user, id));
}

async function updateResumeService(user, id, body) {
    const doc = await findOwn(user, id);
    const data = sanitizeResume(body);
    doc.title = data.title;
    doc.header = data.header;
    doc.sections = data.sections;
    doc.markModified("header");
    doc.markModified("sections");
    await doc.save();
    return toPublic(doc);
}

async function deleteResumeService(user, id) {
    const doc = await findOwn(user, id);
    await doc.deleteOne();
    return { _id: doc._id };
}

// Renders unsaved editor data, so the preview and downloads always show what is on screen
async function renderResumeService(body, format) {
    const data = sanitizeResume(body);
    const base = (data.header.name || data.title || "resume").replace(/[^\w-]+/g, "_").replace(/^_+|_+$/g, "") || "resume";
    if (format === "tex") {
        // Real LaTeX lays text out a little differently from our preview, so fit with a safety margin
        // and use the 10pt class when the content is tight. Same trimming rules as the PDF.
        const fit = await fitToOnePage(data, { tiers: LATEX_TIERS, reserve: 14 });
        return { content: Buffer.from(renderLatex(fit.resume, fit.tier), "utf8"), type: "application/x-tex; charset=utf-8", fileName: `${base}_resume.tex`, pages: 1, trimmed: fit.trimmed };
    }
    const pdf = await renderPdf(data);
    return { content: pdf.buffer, type: "application/pdf", fileName: `${base}_resume.pdf`, pages: pdf.pages, trimmed: pdf.trimmed };
}

// Compares a resume with a job and returns a tailored draft. Nothing is saved: the student reviews it first.
async function tailorResumeService(user, body = {}) {
    let resume;
    if (body.resumeId) resume = toPublic(await findOwn(user, body.resumeId));
    else if (body.resume && typeof body.resume === "object") resume = body.resume;
    else throw createError(400, "Choose a resume to tailor");

    const { job, internship } = await resolveJob({ internshipId: body.internshipId, jobText: body.jobText });
    // Pasted descriptions have no title or company, so the student can name them
    if (!internship) {
        job.title = String(body.jobTitle || "").trim().slice(0, 80);
        job.company = String(body.company || "").trim().slice(0, 80);
    }
    const confirmed = Array.isArray(body.confirmedSkills) ? body.confirmedSkills.filter((k) => typeof k === "string").slice(0, 40) : [];
    const result = tailorResume(resume, job, {
        keywords: jobKeywords(job.text),
        listedSkills: job.listedSkills,
        profileSkills: user.skills || [],
        confirmed,
    });
    return {
        job: { title: job.title, company: job.company, fromListing: Boolean(internship) },
        projectIdeas: suggestProjects(resume, result.terms, confirmed),
        ...result,
    };
}

module.exports = {
    tailorResumeService, importResumeService, listResumesService, createResumeService, getResumeService,
    updateResumeService, deleteResumeService, renderResumeService, MAX_RESUMES, findOwn, toPublic,
};
