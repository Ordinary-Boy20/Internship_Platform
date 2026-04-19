const internshipModel = require("../models/internship.model");

function createError(statusCode, message) {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
}

async function createInternshipService(user, data) {
    const { title, companyName, description, eligibility, formFields, deadline, stipend, location, type } = data;

    if (!title || !companyName || !deadline || !formFields ) {
        throw createError(400, "Required Field missing");
    }

    if (user.role !== "admin") {
        throw createError(403, "Unauthorized!! Only admin can create internships");
    }

    const internship = await internshipModel.create({
        title,
        companyName,
        description,
        eligibility,
        formFields,
        deadline,
        stipend,
        location,
        type,
        createdBy: user._id,
    });

    return internship;
}

async function getAllInternshipService() {
    const getAllinternships = await internshipModel.find();
    return getAllinternships;
}

async function getInternshipByIdService(id) {
    const internship = await internshipModel.findById(id);
    return internship;
}

module.exports = {
    createInternshipService,
    getAllInternshipService,
    getInternshipByIdService,
};
