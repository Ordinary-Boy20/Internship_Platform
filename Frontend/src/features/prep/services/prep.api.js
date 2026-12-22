import api from "../../services/api";

export async function getPrepCatalogAPI() {
    const response = await api.get("/prep/catalog");
    return response.data.data;
}

export async function getPrepQuestionsAPI({ track, topic, company } = {}) {
    const params = { track };
    if (topic) params.topic = topic;
    if (company) params.company = company;
    const response = await api.get("/prep/questions", { params });
    return response.data.data;
}

export async function submitPrepAnswerAPI(questionId, answer, speech, sessionId) {
    const response = await api.post(`/prep/questions/${questionId}/attempts`, { answer, speech, sessionId });
    return response.data.data;
}

export async function getPrepAttemptsAPI(questionId) {
    const response = await api.get("/prep/attempts", { params: { questionId } });
    return response.data.data;
}

export async function getPrepProgressAPI() {
    const response = await api.get("/prep/progress");
    return response.data.data;
}

// Mock interviews
export async function createMockSessionAPI(settings) {
    const response = await api.post("/prep/mock", settings);
    return response.data.data;
}

export async function listMockSessionsAPI() {
    const response = await api.get("/prep/mock");
    return response.data.data;
}

export async function getMockSessionAPI(id) {
    const response = await api.get(`/prep/mock/${id}`);
    return response.data.data;
}

export async function answerMockTurnAPI(sessionId, turnId, answer, speech) {
    const response = await api.post(`/prep/mock/${sessionId}/turns/${turnId}`, { answer, speech });
    return response.data.data;
}

export async function finishMockSessionAPI(id) {
    const response = await api.post(`/prep/mock/${id}/finish`);
    return response.data.data;
}

// Story bank
export async function listStoriesAPI() {
    const response = await api.get("/prep/stories");
    return response.data.data;
}

export async function createStoryAPI(story) {
    const response = await api.post("/prep/stories", story);
    return response.data.data;
}

export async function updateStoryAPI(id, story) {
    const response = await api.put(`/prep/stories/${id}`, story);
    return response.data.data;
}

export async function deleteStoryAPI(id) {
    await api.delete(`/prep/stories/${id}`);
}

// Prepare for a job: a portal listing id or pasted job text, plus an optional resume file (read, never stored)
export async function jobMatchAPI({ internshipId, jobText, resume }) {
    const form = new FormData();
    if (internshipId) form.append("internshipId", internshipId);
    if (jobText) form.append("jobText", jobText);
    if (resume) form.append("resume", resume);
    const response = await api.post("/prep/job-match", form, { headers: { "Content-Type": undefined } });
    return response.data.data;
}

// Timed aptitude / online tests
export async function startAptitudeTestAPI(settings) {
    const response = await api.post("/prep/aptitude", settings);
    return response.data.data;
}

export async function submitAptitudeTestAPI(id, answers) {
    const response = await api.post(`/prep/aptitude/${id}/submit`, { answers });
    return response.data.data;
}

export async function getAptitudeTestAPI(id) {
    const response = await api.get(`/prep/aptitude/${id}`);
    return response.data.data;
}

export async function listAptitudeTestsAPI() {
    const response = await api.get("/prep/aptitude");
    return response.data.data;
}

// Interview experiences
// Pasted text plus optional PDFs and photos (read on the server, never stored)
export async function extractExperienceAPI(text, company, files = []) {
    const form = new FormData();
    form.append("text", text || "");
    form.append("company", company || "");
    files.forEach((file) => form.append("files", file));
    const response = await api.post("/prep/experiences/extract", form, { headers: { "Content-Type": undefined } });
    return response.data.data;
}

export async function saveExperienceAPI(experience) {
    const response = await api.post("/prep/experiences", experience);
    return response.data.data;
}

export async function listExperiencesAPI() {
    const response = await api.get("/prep/experiences");
    return response.data.data;
}

export async function getExperienceAPI(id) {
    const response = await api.get(`/prep/experiences/${id}`);
    return response.data.data;
}

export async function deleteExperienceAPI(id) {
    const response = await api.delete(`/prep/experiences/${id}`);
    return response.data.data;
}

// Resume builder
export async function importResumeAPI(file) {
    const form = new FormData();
    form.append("resume", file);
    const response = await api.post("/prep/resumes/import", form, { headers: { "Content-Type": undefined } });
    return response.data.data;
}

export async function listResumesAPI() {
    const response = await api.get("/prep/resumes");
    return response.data.data;
}

export async function getResumeAPI(id) {
    const response = await api.get(`/prep/resumes/${id}`);
    return response.data.data;
}

export async function createResumeAPI(resume) {
    const response = await api.post("/prep/resumes", resume);
    return response.data.data;
}

export async function updateResumeAPI(id, resume) {
    const response = await api.put(`/prep/resumes/${id}`, resume);
    return response.data.data;
}

export async function deleteResumeAPI(id) {
    const response = await api.delete(`/prep/resumes/${id}`);
    return response.data.data;
}

// Returns the rendered file as a Blob, plus the page count for PDFs
export async function renderResumeAPI(resume, format = "pdf") {
    const response = await api.post(`/prep/resumes/render?format=${format}`, resume, { responseType: "blob" });
    const disposition = response.headers["content-disposition"] || "";
    const fileName = disposition.match(/filename="([^"]+)"/)?.[1] || `resume.${format}`;
    let trimmed = [];
    try { trimmed = JSON.parse(decodeURIComponent(response.headers["x-resume-trimmed"] || "[]")); } catch { trimmed = []; }
    return { blob: response.data, fileName, pages: Number(response.headers["x-resume-pages"]) || null, trimmed };
}

// Compares a saved resume with a job and returns a tailored draft (nothing is saved)
export async function tailorResumeAPI(payload) {
    const response = await api.post("/prep/resumes/tailor", payload);
    return response.data.data;
}

// AI: a summary written for one job from a saved resume (checked on the server before it is returned)
export async function aiResumeSummaryAPI(payload) {
    const response = await api.post("/prep/resumes/ai/summary", payload);
    return response.data.data;
}

// AI: stronger wording for a few resume points; each suggestion is checked on the server
export async function aiResumeBulletsAPI(payload) {
    const response = await api.post("/prep/resumes/ai/bullets", payload);
    return response.data.data;
}

// ---- Job workspace plans ----
export const createPlanAPI = async (payload) => (await api.post("/prep/plans", payload)).data.data;
export const listPlansAPI = async () => (await api.get("/prep/plans")).data.data;
export const getPlanAPI = async (id) => (await api.get(`/prep/plans/${id}`)).data.data;
export const updatePlanAPI = async (id, payload) => (await api.patch(`/prep/plans/${id}`, payload)).data.data;
export const toggleTaskAPI = async (id, taskId, done) => (await api.patch(`/prep/plans/${id}/tasks/${taskId}`, { done })).data.data;
export const deletePlanAPI = async (id) => (await api.delete(`/prep/plans/${id}`)).data.data;

export const getCompanyAPI = async (slug) => (await api.get(`/prep/companies/${slug}`)).data.data;

export async function getCompanyInsightsAPI(company, role = "") {
    const response = await api.get("/prep/company-insights", { params: { company, role } });
    return response.data.data;
}

export async function buildCompanyInsightsAPI(company, role = "", refresh = false) {
    const response = await api.post("/prep/company-insights", { company, role, refresh }, { timeout: 180000 });
    return response.data.data;
}

export async function getCommTodayAPI(day, skip = 0) {
    const response = await api.get("/prep/comm/today", { params: { day, skip } });
    return response.data.data;
}

export async function getCommSummaryAPI(day) {
    const response = await api.get("/prep/comm/summary", { params: { day } });
    return response.data.data;
}

export async function saveCommEntryAPI(payload) {
    const response = await api.post("/prep/comm/entries", payload);
    return response.data.data;
}

export async function deleteCommEntryAPI(id) {
    await api.delete(`/prep/comm/entries/${id}`);
}

export async function getCommAnswersAPI(promptId) {
    const response = await api.get(`/prep/comm/answers/${encodeURIComponent(promptId)}`);
    return response.data.data;
}

export async function saveCommOwnAnswerAPI(promptId, text) {
    const response = await api.put(`/prep/comm/answers/${encodeURIComponent(promptId)}`, { text });
    return response.data.data;
}

export async function deleteCommOwnAnswerAPI(promptId) {
    await api.delete(`/prep/comm/answers/${encodeURIComponent(promptId)}`);
}

export async function getInternsAPI() {
    const response = await api.get("/prep/interns");
    return response.data.data;
}

export async function saveInternAPI(targetId, fields) {
    const response = await api.put(`/prep/interns/${encodeURIComponent(targetId)}`, fields);
    return response.data.data;
}

export async function addCustomInternAPI(fields) {
    const response = await api.post("/prep/interns", fields);
    return response.data.data;
}

export async function removeInternAPI(targetId) {
    await api.delete(`/prep/interns/${encodeURIComponent(targetId)}`);
}
