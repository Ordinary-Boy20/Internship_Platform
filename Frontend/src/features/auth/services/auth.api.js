import api from "../../services/api";

export async function register({ name, email, password, role, cgpa, branch, skills, adminCode, code }) {
    const { data } = await api.post("/auth/register", {
        name, email, password, role, cgpa, branch, skills, adminCode, code
    });
    return data;
}

export async function getRegisterOptions() {
    const { data } = await api.get("/auth/register/options");
    return data.data;
}

export async function sendRegisterCode(email) {
    const { data } = await api.post("/auth/register/code", { email });
    return data;
}

export async function login({ email, password }) {
    const { data } = await api.post("/auth/login", { email, password });
    return data;
}

export async function logout() {
    const { data } = await api.post("/auth/logout");
    return data;
}

// Returns the logged-in user from the session cookie (used on page load)
export async function getCurrentUser() {
    const { data } = await api.get("/auth/me");
    return data;
}
