import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import logo from "../assets/logo.png";
import "../features/public/public.scss";

// Navbar for visitors who are not logged in. Collapses to a menu on small screens.
const PublicNavbar = () => {
    const [open, setOpen] = useState(false);
    const location = useLocation();

    // Close the mobile menu after navigation
    useEffect(() => setOpen(false), [location.pathname]);

    return (
        <header className="site-header">
            <div className="site-header__inner">
                <Link className="brand" to="/">
                    <img src={logo} alt="NIT Agartala logo" />
                    <span className="brand__text">
                        <strong>NIT Agartala</strong>
                        <small>Training &amp; Placement Cell</small>
                    </span>
                </Link>

                <button
                    type="button"
                    className="site-header__toggle"
                    aria-expanded={open}
                    aria-label="Toggle menu"
                    onClick={() => setOpen((v) => !v)}
                >
                    <span /><span /><span />
                </button>

                <nav className={`site-nav ${open ? "is-open" : ""}`}>
                    <NavLink to="/notices">Notices</NavLink>
                    <NavLink to="/placements">Placements</NavLink>
                    <NavLink to="/login" className="site-nav__login">Log in</NavLink>
                    <NavLink to="/register" className="btn btn--primary btn--sm">Register</NavLink>
                </nav>
            </div>
        </header>
    );
};

export default PublicNavbar;
