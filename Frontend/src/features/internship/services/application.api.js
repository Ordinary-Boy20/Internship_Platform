import api from "../../services/api";

// Apply to an internship
export async function applyToInternshipAPI(data) {
    const response = await api.post("/application", data);
    return response.data;
}

// Get the application of the logged in student
export async function getMyApplicationAPI() {
    const response = await api.get("/application/my");
    return response.data;
}

// Get all applicants for a specific internship (Admin only)
export async function getApplicantsForInternshipAPI(id) {
    const response = await api.get(`/application/internship/${id}`);
    return response.data.data;
}

// Update application status (Admin only)
export async function updateApplicationStatusAPI(applicationId, status) {
    const response = await api.patch(`/application/${applicationId}/status`, { status });
    return response.data.data;
}

// Admin: move many applicants to one stage by roll number. Returns { updated, notFound, stage }
export async function bulkUpdateStageAPI(internshipId, rollNumbers, status) {
    const response = await api.patch(`/application/internship/${internshipId}/stage`, { rollNumbers, status });
    return response.data.data;
}
