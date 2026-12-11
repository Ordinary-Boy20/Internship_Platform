const userModel = require("../models/user.model");
const { BRANCHES } = require("../config/constants");
const { parseResumeService } = require("../services/resume.service");

async function getUserProfile(req, res) {
    try {
        const user = await userModel.findById(req.user._id);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({ success: true, data: user });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Error in getUserProfile" });
    }
}

async function updateUserProfile(req, res) {
    try {
        const { skills, branch, cgpa, tracks, targetCompanies } = req.body;  // roll number comes from the college email and cannot be changed
        const { PREP_TRACKS, PREP_COMPANY_SLUGS } = require("../config/prepCatalog");
        const updates = {};

        if (cgpa !== undefined) {
            const numericCgpa = Number(cgpa);
            if (cgpa === "" || Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 10) {
                return res.status(400).json({ success: false, message: "CGPA must be between 0 and 10" });
            }
            updates.cgpa = numericCgpa;
        }

        if (branch !== undefined) {
            if (!BRANCHES.includes(branch)) {
                return res.status(400).json({ success: false, message: "Invalid branch" });
            }
            updates.branch = branch;
        }

        if (skills !== undefined) {
            if (!Array.isArray(skills)) {
                return res.status(400).json({ success: false, message: "Skills must be a list" });
            }
            updates.skills = skills
                .filter((s) => typeof s === "string")
                .map((s) => s.trim())
                .filter(Boolean);
        }

        if (tracks !== undefined) {
            if (!Array.isArray(tracks) || tracks.length === 0 || tracks.some((t) => !PREP_TRACKS.includes(t))) {
                return res.status(400).json({ success: false, message: "Choose core, tech or both" });
            }
            updates.tracks = [...new Set(tracks)];
        }

        if (targetCompanies !== undefined) {
            if (!Array.isArray(targetCompanies) || targetCompanies.some((c) => !PREP_COMPANY_SLUGS.includes(c))) {
                return res.status(400).json({ success: false, message: "Unknown target company" });
            }
            updates.targetCompanies = [...new Set(targetCompanies)];
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: "Nothing to update" });
        }

        const user = await userModel.findByIdAndUpdate(req.user._id, updates, {
            returnDocument: "after",
            runValidators: true,
        });

        return res.status(200).json({ success: true, data: user });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ success: false, message: "Error in updateUserProfile" });
    }
}

// Reads skills from an uploaded resume. Nothing is saved; the student reviews the list and saves their profile.
async function parseResume(req, res) {
    try {
        const result = await parseResumeService(req.file);
        return res.status(200).json({ success: true, message: "Resume read", data: result });
    } catch (err) {
        return res.status(err.statusCode || 500).json({
            success: false,
            message: err.statusCode ? err.message : "Could not read the resume. Try again."
        });
    }
}

module.exports = {
    getUserProfile,
    updateUserProfile,
};
module.exports.parseResume = parseResume;
