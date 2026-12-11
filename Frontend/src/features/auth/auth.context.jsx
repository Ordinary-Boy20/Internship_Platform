import { useEffect, useState } from "react";
import { getCurrentUser } from "./services/auth.api";
import { AuthContext } from "./authContext";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [authError, setAuthError] = useState("");
    // false until we have asked the server whether a session cookie exists
    const [sessionChecked, setSessionChecked] = useState(false);

    // Restore the user after a page refresh, so guards and eligibility keep working
    useEffect(() => {
        let active = true;

        getCurrentUser()
            .then((response) => {
                if (active) setUser(response?.data ?? null);
            })
            .catch(() => {
                if (active) setUser(null);
            })
            .finally(() => {
                if (active) setSessionChecked(true);
            });

        return () => {
            active = false;
        };
    }, []);

    return (
        <AuthContext.Provider
            value={{ user, setUser, loading, setLoading, authError, setAuthError, sessionChecked }}
        >
            {children}
        </AuthContext.Provider>
    );
};
