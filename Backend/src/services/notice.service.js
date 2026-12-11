const mongoose = require("mongoose");
const Notice = require("../models/notice.model");
const { createError } = require("../utils/httpError");

// Active notices: not expired, pinned first, then newest
async function listNoticesService({ category } = {}) {
    const filter = {
        $or: [{ expiresAt: { $exists: false } }, { expiresAt: null }, { expiresAt: { $gt: new Date() } }]
    };
    if (category) filter.category = category;

    return Notice.find(filter).sort({ pinned: -1, createdAt: -1 }).populate("createdBy", "name").lean();
}

async function createNoticeService(admin, data) {
    const { title, body, category, pinned, expiresAt } = data;
    if (!title || !body) throw createError(400, "Title and body are required");

    let expiry;
    if (expiresAt) {
        expiry = new Date(expiresAt);
        if (Number.isNaN(expiry.getTime())) throw createError(400, "Expiry date is invalid");
    }

    return Notice.create({
        title, body, category, pinned: Boolean(pinned), expiresAt: expiry, createdBy: admin._id
    });
}

async function deleteNoticeService(admin, id) {
    if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid notice id");
    const notice = await Notice.findById(id);
    if (!notice) throw createError(404, "Notice not found");
    if (String(notice.createdBy) !== String(admin._id)) throw createError(403, "You can only delete your own notices");
    await notice.deleteOne();
}

module.exports = { listNoticesService, createNoticeService, deleteNoticeService };
