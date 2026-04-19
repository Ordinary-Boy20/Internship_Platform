import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import "./sidebar.scss";

const AdminSidebar = () => {
    const navigate = useNavigate();
    const { handleLogout } = useAuth();

    const onLogout = async () => {
        await handleLogout();
        navigate("/login");
    };

    return (
        <aside className="app-sidebar">
            <div className="app-sidebar__brand">Admin Portal</div>
            <nav className="app-sidebar__nav">
                <NavLink to="/admin/dashboard">Dashboard</NavLink>
                <NavLink to="/admin/create-internship">Create Internship</NavLink>
            </nav>
            <button className="app-sidebar__logout" type="button" onClick={onLogout}>Logout</button>
        </aside>
    );
};

export default AdminSidebar;
