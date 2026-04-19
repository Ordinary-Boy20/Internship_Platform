import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import "./sidebar.scss";

const StudentSidebar = () => {
    const navigate = useNavigate();
    const { handleLogout } = useAuth();

    const onLogout = async () => {
        await handleLogout();
        navigate("/login");
    };

    return (
        <aside className="app-sidebar">
            <div className="app-sidebar__brand">Internship Portal</div>
            <nav className="app-sidebar__nav">
                <NavLink to="/student/dashboard">Dashboard</NavLink>
                <NavLink to="/student/myApplication">My Applications</NavLink>
                <NavLink to="/student/profile">Profile</NavLink>
            </nav>
            <button className="app-sidebar__logout" type="button" onClick={onLogout}>Logout</button>
        </aside>
    );
};

export default StudentSidebar;
