import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import logo from "../../../assets/logo.png";
import "../auth.page.scss";

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { loading, authError, handleLogin } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const user = await handleLogin({ email: email.trim(), password });
        if (!user) return;

        // Return to the page the user was trying to open, if any
        const from = location.state?.from;
        if (from && from !== "/login") {
            navigate(from, { replace: true });
            return;
        }
        navigate(user.role === "admin" ? "/admin/dashboard" : "/internships", { replace: true });
    };

    return (
        <main className="auth-page">
            <div className="auth-card">
                <aside className="auth-aside">
                    <img src={logo} alt="NIT Agartala logo" />
                    <h1>Internship Portal</h1>
                    <p>Sign in to see internships you are eligible for and track every application.</p>
                    <ul>
                        <li>Match score for each internship</li>
                        <li>Live application status</li>
                        <li>Notices from the placement cell</li>
                    </ul>
                    <Link to="/">← Back to home</Link>
                </aside>

                <section className="auth-main">
                    <h2>Welcome back</h2>
                    <p className="sub">Log in with your college email or admin account.</p>

                    <form className="auth-form" onSubmit={handleSubmit} noValidate={false}>
                        <label>
                            Email
                            <input
                                type="email"
                                name="email"
                                autoComplete="email"
                                placeholder="you@nita.ac.in"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </label>

                        <label>
                            Password
                            <span className="password-field">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    autoComplete="current-password"
                                    placeholder="Your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                                <button type="button" onClick={() => setShowPassword((v) => !v)}>
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </span>
                        </label>

                        {authError && <p className="auth-error" role="alert">{authError}</p>}

                        <button className="auth-submit" type="submit" disabled={loading}>
                            {loading ? "Signing in..." : "Log in"}
                        </button>
                    </form>

                    <p className="auth-footer">
                        New here? <Link to="/register">Create an account</Link>
                    </p>
                </section>
            </div>
        </main>
    );
};

export default Login;
