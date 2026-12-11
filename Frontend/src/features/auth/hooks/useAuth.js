import { useContext } from "react";
import { AuthContext } from "../authContext";
import { login, register, logout } from "../services/auth.api";
import { getErrorMessage } from "../../services/api";

export const useAuth = () => {
    const { user, setUser, loading, setLoading, authError, setAuthError, sessionChecked } = useContext(AuthContext);

    const handleLogin = async ({ email, password }) => {
        setLoading(true);
        setAuthError("");
        try {
            const data = await login({ email, password });
            const userData = data?.data ?? null;
            setUser(userData);
            return userData;
        } catch (err) {
            setAuthError(getErrorMessage(err, "Login failed"));
            return null;
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async (payload) => {
        setLoading(true);
        setAuthError("");
        try {
            const data = await register(payload);
            const userData = data?.data ?? null;
            setUser(userData);
            return userData;
        } catch (err) {
            setAuthError(getErrorMessage(err, "Registration failed"));
            return null;
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        setLoading(true);
        try {
            await logout();
        } catch {
            // Even if the request fails, clear the local session
        } finally {
            setUser(null);
            setAuthError("");
            setLoading(false);
        }
    };

    return { user, loading, authError, sessionChecked, handleRegister, handleLogin, handleLogout };
};
