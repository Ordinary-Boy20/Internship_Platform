import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import "./adminNavbar.scss";

const AdminNavbar = () => {
    const navigate = useNavigate();
    const { handleLogout } = useAuth();

    const onLogout = async () => {
        await handleLogout();
        navigate("/login");
    };

    return (
        <nav className="admin-navbar">
            <div className="admin-navbar__brand">Admin Portal</div>
            <div className="admin-navbar__links">
                <Link to="/admin/dashboard">Dashboard</Link>
                <Link to="/admin/create-internship">Create Internship</Link>
                <Link to="/admin/notices">Notices</Link>
                <Link to="/placements">Placements</Link>
                <button type="button" onClick={onLogout}>Logout</button>
            </div>
        </nav>
    );
};

export default AdminNavbar;
