import api from "../../services/api";

export async function register({ name, email, password, role, cgpa, branch, skills, adminCode }) {
    const { data } = await api.post("/auth/register", {
        name, email, password, role, cgpa, branch, skills, adminCode
    });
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
