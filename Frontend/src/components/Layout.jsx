import { Outlet, useLocation } from "react-router-dom";
import StudentNavbar from "./StudentNavbar";
import AdminNavbar from "./AdminNavbar";
import PublicNavbar from "./PublicNavbar";
import PublicFooter from "./PublicFooter";
import { useAuth } from "../features/auth/hooks/useAuth";

const Layout = () => {
    const location = useLocation();
    const { user } = useAuth();
    const hideNavbar = location.pathname === "/login" || location.pathname === "/register";

    if (user?.role === "admin") {
        return (<>{!hideNavbar && <AdminNavbar />}<Outlet /></>);
    }
    if (user) {
        return (<>{!hideNavbar && <StudentNavbar />}<Outlet /></>);
    }

    return (
        <>
            {!hideNavbar && <PublicNavbar />}
            <Outlet />
            {!hideNavbar && <PublicFooter />}
        </>
    );
};

export default Layout;
