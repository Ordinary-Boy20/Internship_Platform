const { getPublicStatsService, getFeaturedInternshipsService } = require("../services/stats.service");

async function getPublicStats(req, res, next) {
    try {
        const data = await getPublicStatsService();
        return res.status(200).json({ success: true, data });
    } catch (err) {
        next(err);
    }
}

async function getFeaturedInternships(req, res, next) {
    try {
        const data = await getFeaturedInternshipsService(3);
        return res.status(200).json({ success: true, data });
    } catch (err) {
        next(err);
    }
}

module.exports = { getPublicStats, getFeaturedInternships };
