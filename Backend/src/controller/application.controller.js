const { applyToInternshipService, getMyApplicationService, getMyApplicantsService, updateApplicationStatusService } = require("../services/application.services");

// Apply to an internship
async function applyToInternship(req, res, next) {
    try {
        const application = await applyToInternshipService(req.user, req.body);

        return res.status(201).json({
            success: true,
            message: "Application submitted successfully",
            data: application
        });
    } catch (err) {
        next(err);
    }
}

// Get the application of the logged in student
async function getMyApplication(req, res, next) {
    try {
        const application = await getMyApplicationService({ studentId: req.user._id });
        return res.status(200).json({
            success: true,
            message: "Application retrieved successfully",
            data: application
        });
    } catch (err) {
        next(err);
    }
}

// Get all applicants for a specific internship (Admin only)
async function getApplicantsForInternship(req, res, next) {
    try {
        const applicants = await getMyApplicantsService(req.user, req.params.id);
        return res.status(200).json({
            success: true,
            message: "Applicants retrieved successfully",
            data: applicants
        });
    } catch (err) {
        next(err);
    }
}

// Update an application's status (Admin only)
async function updateApplicationStatus(req, res, next) {
    try {
        const application = await updateApplicationStatusService(req.user, req.params.id, req.body.status);
        return res.status(200).json({
            success: true,
            message: "Application status updated successfully",
            data: application
        });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    applyToInternship,
    getMyApplication,
    getApplicantsForInternship,
    updateApplicationStatus
};

// Admin: move several applicants to a stage by roll number
async function bulkUpdateStage(req, res, next) {
    try {
        const { bulkUpdateStageService } = require("../services/application.services");
        const result = await bulkUpdateStageService(req.user, req.params.id, req.body.rollNumbers, req.body.status);
        return res.status(200).json({ success: true, message: `Moved ${result.updated} applicant(s)`, data: result });
    } catch (err) {
        next(err);
    }
}

module.exports.bulkUpdateStage = bulkUpdateStage;
