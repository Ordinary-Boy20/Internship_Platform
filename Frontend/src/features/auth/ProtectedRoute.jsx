import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";

// Guards a route: logged-out users go to /login, wrong-role users go to their own home.
const ProtectedRoute = ({ children, role }) => {
    const { user, sessionChecked } = useAuth();
    const location = useLocation();

    if (!sessionChecked) {
        return (
            <div style={{ display: "grid", placeItems: "center", minHeight: "50vh" }}>
                <div className="spinner" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    if (role && user.role !== role) {
        return <Navigate to={user.role === "admin" ? "/admin/dashboard" : "/internships"} replace />;
    }

    return children;
};

export default ProtectedRoute;
