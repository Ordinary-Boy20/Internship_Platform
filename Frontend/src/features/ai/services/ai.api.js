import api from "../../services/api";

// Is the AI assistant configured on the server?
export async function getAiStatus() {
    const { data } = await api.get("/ai/status");
    return data.data;
}

// Student: draft an answer to one application question
export async function draftAnswerAPI({ internshipId, question }) {
    const { data } = await api.post("/ai/draft-answer", { internshipId, question });
    return data.data;
}

// Admin: AI screening insight for one applicant. Returns { aiInsight, match }
export async function applicantSummaryAPI(applicationId) {
    const { data } = await api.post("/ai/applicant-summary", { applicationId });
    return data.data;
}
