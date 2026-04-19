const {
    createInternshipService,
    getAllInternshipService,
    getInternshipByIdService
} = require("../services/internship.services");

async function createInternship ( req, res , next) {

    try {

        const internship = await createInternshipService(req.user, req.body) ;

        return res.status(201).json({
            success: true,
            message: "Internship created",
            data: internship,
        });
        
    }catch(err){
        next(err);
    }
}

async function getAllInternship ( req, res , next) {

    try{
        const internships = await getAllInternshipService();

        return res.status(200).json({
            success: true,
            message: "Internship fetched",
            data: internships,
        });
    }catch(err){
        next(err);

    }
}    

async function getInternshipById ( req, res , next) {

    try{
        const internship = await getInternshipByIdService(req.params.id);

        return res.status(200).json({
            success: true,
            message: "Internship fetched",
            data: internship,
        });
    }catch(err){
        next(err);
    }
}

module.exports = {
     createInternship,
     getAllInternship,
     getInternshipById
}
