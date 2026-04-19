import api from "../../services/api";

// Apply to an internship
export async function  applyToInternshipAPI(data){

    try{
        const response = await api.post("/application", data);
        return response.data;
    }catch(err){
        throw err;
    }
}

// Get the application of the logged in student
export async function getMyApplicationAPI() {

    try{
        const response = await api.get("/application/my");
        return response.data;
    }catch(err){
        throw err;
    }
}

// Get all applicants for a specific internship (Admin only)
export async function getApplicantsForInternshipAPI(id) {

    try{
        const response = await api.get(`/application/internship/${id}`);
        return response.data.data;
    }catch(err){
        throw err;
    }
}

// Update application status (Admin only)
export async function updateApplicationStatusAPI(applicationId, status) {
    try{
        const response = await api.patch(`/application/${applicationId}/status`, { status });
        return response.data.data;
    }catch(err){
        throw err;
    }
}
