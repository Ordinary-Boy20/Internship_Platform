import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../features/auth/hooks/useAuth";
import logo from "../assets/logo.png";
import "./studentNavbar.scss";

const StudentNavbar = () => {
    const navigate = useNavigate();
    const { handleLogout } = useAuth();

    const onLogout = async () => {
        await handleLogout();
        navigate("/login");
    };

    return (
        <nav className="student-navbar">
            <div className="student-navbar__brand">
                <img className="nit-logo" src={logo} alt="NIT Agartala logo" />
                <div className="student-navbar__brand-copy">
                    <strong>NIT AGARTALA</strong>
                    <span>Training &amp; Placement Cell</span>
                </div>
            </div>
            <div className="student-navbar__links">
                <NavLink to="/student/dashboard">Dashboard</NavLink>
                <NavLink to="/notices">Notices</NavLink>
                <NavLink to="/placements">Placements</NavLink>
                <NavLink to="/student/myApplication">My Applications</NavLink>
                <NavLink to="/student/prep">Practice</NavLink>
                <NavLink to="/student/communication">Communication</NavLink>
                <NavLink to="/student/internships">Internships</NavLink>
                <NavLink to="/student/tracks">Career tracks</NavLink>
                <NavLink to="/student/profile">Profile</NavLink>
                <button type="button" onClick={onLogout}>Logout</button>
            </div>
        </nav>
    );
};

export default StudentNavbar;
