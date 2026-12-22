const mongoose = require("mongoose");
const InternTrack = require("../models/internTrack.model");
const { TARGETS, STATUSES, RESEARCHED, findTarget } = require("../config/internTargets");
const { readiness } = require("../utils/internPack");
const { cleanFields, cleanText, cleanLink } = require("../utils/internClean");
const { createError } = require("../utils/httpError");
const tracks = require("./tracks.service");

const MAX_ENTRIES = 60;
const MAX_CUSTOM = 30;

// "track:module" -> { name, total, tried, correct }, from the same numbers the Career tracks page shows
async function moduleStats(userId) {
    const { tracks: list } = await tracks.overview(userId);
    const stats = {};
    for (const t of list) for (const g of t.groups) for (const m of g.modules) stats[`${t.key}:${m.key}`] = { name: m.name, total: m.total, tried: m.tried, correct: m.correct };
    return stats;
}

async function getInternsService(user) {
    const [stats, mine] = await Promise.all([moduleStats(user._id), InternTrack.find({ userId: user._id }).sort({ createdAt: 1 }).lean()]);
    return {
        researched: RESEARCHED,
        statuses: STATUSES,
        targets: TARGETS.map((t) => ({ ...t, readiness: readiness(t.pack, stats) })),
        mine,
    };
}

async function saveEntryService(user, targetId, body = {}) {
    const fields = cleanFields(body);
    const id = String(targetId || "");
    const existing = await InternTrack.findOne({ userId: user._id, targetId: id }).select("_id custom").lean();
    if (!existing && !findTarget(id)) throw createError(404, "Unknown internship");
    if (!existing && (await InternTrack.countDocuments({ userId: user._id })) >= MAX_ENTRIES) throw createError(400, "You are tracking the maximum number of internships. Remove one first.");
    // Researched targets have fixed names; only the student's own entries may be renamed
    if (existing?.custom) {
        if (body.name !== undefined) fields.name = cleanText(body.name, "The name", 80);
        if (body.city !== undefined) fields.city = cleanText(body.city, "The city", 60);
        if (body.link !== undefined) fields.link = cleanLink(body.link);
        if (fields.name === "") throw createError(400, "Give the company a name");
    }
    const entry = await InternTrack.findOneAndUpdate({ userId: user._id, targetId: id }, { $set: fields, $setOnInsert: { custom: false } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).lean();
    return entry;
}

async function createCustomService(user, body = {}) {
    const name = cleanText(body.name ?? "", "The name", 80);
    if (!name) throw createError(400, "Give the company a name");
    const fields = cleanFields(body);
    const [total, custom] = await Promise.all([InternTrack.countDocuments({ userId: user._id }), InternTrack.countDocuments({ userId: user._id, custom: true })]);
    if (total >= MAX_ENTRIES || custom >= MAX_CUSTOM) throw createError(400, "You have added the maximum number of companies. Remove one first.");
    return InternTrack.create({
        userId: user._id, targetId: `custom-${new mongoose.Types.ObjectId()}`, custom: true, name,
        city: body.city !== undefined ? cleanText(body.city, "The city", 60) : "",
        link: body.link !== undefined ? cleanLink(body.link) : "",
        ...fields,
    }).then((d) => d.toObject());
}

async function deleteEntryService(user, targetId) {
    const removed = await InternTrack.findOneAndDelete({ userId: user._id, targetId: String(targetId || "") });
    if (!removed) throw createError(404, "You are not tracking that internship");
}

module.exports = { getInternsService, saveEntryService, createCustomService, deleteEntryService };
