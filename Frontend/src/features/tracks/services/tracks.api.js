import api from "../../services/api";

const data = (response) => response.data.data;

export const getTracksAPI = () => api.get("/tracks").then(data);
export const getTrackModuleAPI = (track, module) => api.get(`/tracks/${track}/${module}`).then(data);
export const answerTrackItemAPI = (body) => api.post("/tracks/answer", body).then(data);
export const getTrackTablesAPI = (key) => api.get("/tracks/tables", { params: { key } }).then(data);
export const startTrackTestAPI = (track, test) => api.post("/tracks/tests", { track, test }).then(data);
export const getTrackTestAPI = (id) => api.get(`/tracks/tests/${id}`).then(data);
export const submitTrackTestAPI = (id, answers) => api.post(`/tracks/tests/${id}/submit`, { answers }).then(data);
