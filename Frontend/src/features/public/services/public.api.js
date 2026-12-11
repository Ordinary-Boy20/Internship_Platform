import api from "../../services/api";

export async function getPublicStats() {
    const { data } = await api.get("/stats");
    return data.data;
}

export async function getNotices(category) {
    const { data } = await api.get("/notices", { params: category ? { category } : {} });
    return data.data;
}

export async function createNoticeAPI(payload) {
    const { data } = await api.post("/notices", payload);
    return data.data;
}

export async function deleteNoticeAPI(id) {
    await api.delete(`/notices/${id}`);
}

export async function getFeaturedInternships() {
    const { data } = await api.get("/stats/featured");
    return data.data;
}
