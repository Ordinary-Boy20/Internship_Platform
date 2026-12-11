import api from "../../services/api";

// Get user profile
export async function getUserProfileAPI() {
    const response = await api.get("/user/profile");
    return response.data.data;
}

// Update user profile
export async function updateUserProfileAPI(data) {
    const response = await api.patch("/user/profile", data);
    return response.data.data;
}

// Upload a resume and get back the skills it mentions. The file is not stored.
export async function parseResumeAPI(file) {
    const form = new FormData();
    form.append("resume", file);
    const response = await api.post("/user/resume", form, { headers: { "Content-Type": undefined } });
    return response.data.data;
}
