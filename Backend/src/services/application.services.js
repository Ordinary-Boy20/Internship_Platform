const Internship = require("../models/internship.model");
const applicationModel = require("../models/application.model");

function createError(statusCode, message) {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
}

// Service to handle internship application logic
async function applyToInternshipService(user, data) {
    const { internshipId, answers, resumeUrl } = data;

    if (!internshipId || !answers || !resumeUrl) {
        throw createError(400, "Bad Request");
    }

    if (user.role !== "student") {
        throw createError(403, "Forbidden. Only student can apply");
    }

    const internship = await Internship.findById(internshipId);

    if (!internship) {
        throw createError(404, "Internship not exist");
    }

    if (internship.status !== "active") {
        throw createError(403, "Internship is not active");
    }

    if (new Date() > internship.deadline) {
        throw createError(403, "Application date expired");
    }

    const existApplicationId = await applicationModel.findOne({
        studentId: user._id,
        internshipId,
    });

    if (existApplicationId) {
        throw createError(409, "Application already created");
    }

    const { minCgpa, branches, status } = internship.eligibility;

    if (user.cgpa < minCgpa) {
        throw createError(403, "CGPA criteria not met");
    }

    if (branches.length && !branches.includes(user.branch)) {
        throw createError(403, "Branch not eligible");
    }

    // if (preferredSkills.length && !preferredSkills.some((skill) => user.skills.includes(skill))) {
    //     throw createError(403, "Required skills not met");
    // }

    const application = await applicationModel.create({
        studentId: user._id,
        internshipId,
        cgpa: user.cgpa,
        skills: user.skills,
        branch: user.branch,
        answers,
        resumeUrl,
        status,
    });

    return application;
}

// service to get the application of the logged in student
async function getMyApplicationService(filter) {
    const application = await applicationModel
        .find(filter)
        .populate("internshipId")
        .sort({ createdAt: -1 });
    return application;
}

// service to get all applicants for a specific internship (Admin only)
async function getMyApplicantsService(filter) {
    const application = await applicationModel.find(filter).populate("studentId").populate("internshipId");
    return application;
}


async function updateApplicationStatusService(applicationId, status) {
    const application = await applicationModel.findById(applicationId);

    if (!application) {
        throw createError(404, "Application not exist");
    }

    if(application.status === "applied"){
        application.status = "under_review";
    }
    
    await application.save();

    return application;
}

module.exports = {
    applyToInternshipService,
    getMyApplicationService,
    getMyApplicantsService,
    updateApplicationStatusService
};  
