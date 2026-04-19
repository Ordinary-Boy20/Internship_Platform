import { Outlet, useLocation } from "react-router-dom";
import StudentNavbar from "./StudentNavbar";
import AdminNavbar from "./AdminNavbar";

const Layout = () => {
    const location = useLocation();
    const hideNavbar =
        location.pathname === "/login" ||
        location.pathname === "/register";
    const isAdmin = location.pathname.startsWith("/admin");

    return (
        <>
            {!hideNavbar && (isAdmin ? <AdminNavbar /> : <StudentNavbar />)}
            <Outlet />
        </>
    );
};

export default Layout;
