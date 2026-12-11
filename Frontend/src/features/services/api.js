import axios from "axios";

// Single axios instance for the whole app. Set VITE_API_URL in Frontend/.env to change the backend.
const api = axios.create({
    // A production build is served by the backend itself, so "/api" on the same site;
    // in development the backend runs separately on port 3000.
    baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api" : "http://localhost:3000/api"),
    withCredentials: true
});

export const getErrorMessage = (err, fallback) =>
    err?.response?.data?.message || err?.message || fallback;

export default api;
