const mongoose = require("mongoose");
const Story = require("../models/story.model");
const { createError } = require("../utils/httpError");
const { STORY_TAGS } = require("../config/prepCatalog");

const MAX_STORIES = 30;
const FIELDS = { title: 100, situation: 1000, task: 1000, action: 1500, result: 1000, learning: 1000 };

function cleanStory(body = {}) {
    const story = {};
    Object.entries(FIELDS).forEach(([field, max]) => {
        const value = String(body[field] ?? "").trim();
        if (value.length > max) throw createError(400, `${field} must be ${max} characters or fewer`);
        story[field] = value;
    });
    if (!story.title) throw createError(400, "Give the story a short title");
    if (!story.situation && !story.action) throw createError(400, "Write at least the situation and what you did");
    const tags = Array.isArray(body.tags) ? [...new Set(body.tags)] : [];
    if (tags.some((t) => !STORY_TAGS.includes(t))) throw createError(400, "Unknown story tag");
    story.tags = tags;
    return story;
}

async function listStoriesService(user) {
    return Story.find({ userId: user._id }).sort({ updatedAt: -1 }).lean();
}

async function createStoryService(user, body) {
    const count = await Story.countDocuments({ userId: user._id });
    if (count >= MAX_STORIES) throw createError(400, `You can keep up to ${MAX_STORIES} stories`);
    return Story.create({ ...cleanStory(body), userId: user._id });
}

async function updateStoryService(user, id, body) {
    if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid story id");
    const story = await Story.findOneAndUpdate({ _id: id, userId: user._id }, cleanStory(body), { returnDocument: "after", runValidators: true });
    if (!story) throw createError(404, "Story not found");
    return story;
}

async function deleteStoryService(user, id) {
    if (!mongoose.isValidObjectId(id)) throw createError(400, "Invalid story id");
    const result = await Story.deleteOne({ _id: id, userId: user._id });
    if (result.deletedCount === 0) throw createError(404, "Story not found");
}

module.exports = { listStoriesService, createStoryService, updateStoryService, deleteStoryService };
