const Internship = require("../models/internship.model");
const Application = require("../models/application.model");
const User = require("../models/user.model");
const { BRANCHES } = require("../config/constants");

// Aggregate, non-personal numbers for the public home and placements pages
async function getPublicStatsService() {
    const [students, activeInternships, companies, applications, shortlisted, selectedByBranch, applicationsByStatus] =
        await Promise.all([
            User.countDocuments({ role: "student" }),
            Internship.countDocuments({ status: "active", deadline: { $gt: new Date() } }),
            Internship.distinct("companyName"),
            Application.countDocuments(),
            Application.countDocuments({ status: "shortlisted" }),
            Application.aggregate([{ $group: { _id: "$branch", applications: { $sum: 1 }, shortlisted: { $sum: { $cond: [{ $eq: ["$status", "shortlisted"] }, 1, 0] } } } }]),
            Application.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }])
        ]);

    const byBranch = BRANCHES.map((branch) => {
        const row = selectedByBranch.find((r) => r._id === branch);
        return { branch, applications: row?.applications || 0, shortlisted: row?.shortlisted || 0 };
    });

    return {
        students,
        activeInternships,
        companies: companies.length,
        applications,
        shortlisted,
        byBranch,
        byStatus: applicationsByStatus.map((r) => ({ status: r._id, count: r.count }))
    };
}

// Open internships with the nearest deadlines, for the public home page (no personal data)
async function getFeaturedInternshipsService(limit = 3) {
    return Internship.find({ status: "active", deadline: { $gt: new Date() } })
        .sort({ deadline: 1 })
        .limit(limit)
        .select("title companyName location type stipend deadline eligibility.minCgpa eligibility.branches")
        .lean();
}

module.exports = { getPublicStatsService, getFeaturedInternshipsService };
