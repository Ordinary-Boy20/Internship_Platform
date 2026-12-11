const { isAiEnabled, modelName, draftAnswerService, applicantSummaryService } = require("../services/ai.service");

async function getAiStatus(req, res) {
    return res.status(200).json({
        success: true,
        data: { enabled: isAiEnabled(), model: isAiEnabled() ? modelName() : null },
    });
}

async function draftAnswer(req, res, next) {
    try {
        const result = await draftAnswerService(req.user, req.body);
        return res.status(200).json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
}

async function applicantSummary(req, res, next) {
    try {
        const result = await applicantSummaryService(req.user, req.body.applicationId);
        return res.status(200).json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAiStatus,
    draftAnswer,
    applicantSummary,
};
