import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getRegisterOptions, sendRegisterCode } from "../services/auth.api";
import { getErrorMessage } from "../../services/api";
import logo from "../../../assets/logo.png";
import { BRANCHES } from "../../../constants";
import "../auth.page.scss";

const Register = () => {
    const navigate = useNavigate();
    const { loading, authError, handleRegister } = useAuth();

    const [role, setRole] = useState("student");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [cgpa, setCgpa] = useState("");
    const [branch, setBranch] = useState("");
    const [skillsText, setSkillsText] = useState("");
    const [adminCode, setAdminCode] = useState("");
    const [localError, setLocalError] = useState("");
    // Email code step, used for students when the server can send email
    const [codeRequired, setCodeRequired] = useState(false);
    const [code, setCode] = useState("");
    const [codeSentTo, setCodeSentTo] = useState("");
    const [notice, setNotice] = useState("");
    const [sending, setSending] = useState(false);
    const [waitSeconds, setWaitSeconds] = useState(0);

    useEffect(() => {
        let active = true;
        getRegisterOptions().then((o) => { if (active) setCodeRequired(o.codeRequired); }).catch(() => {});
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (waitSeconds <= 0) return undefined;
        const timer = setTimeout(() => setWaitSeconds((s) => s - 1), 1000);
        return () => clearTimeout(timer);
    }, [waitSeconds]);

    const needsCode = codeRequired && role === "student";
    // A code belongs to one address: editing the email hides the code box until a new code is sent
    const codeStep = needsCode && codeSentTo !== "" && codeSentTo === email.trim().toLowerCase();

    // Students: NAME_ENROLLMENT@ug.nita.ac.in, e.g. ANKIT_24UEE053@ug.nita.ac.in
    const COLLEGE_EMAIL = /^([A-Z]+)_(\d{2}[A-Z]{1,3}\d{3})@ug\.nita\.ac\.in$/i;
    const enrollment = (COLLEGE_EMAIL.exec(email.trim())?.[2] || "").toUpperCase();

    const validate = () => {
        if (password.length < 6) return "Password must be at least 6 characters";
        if (role === "student") {
            if (!COLLEGE_EMAIL.test(email.trim())) {
                return "Use your college email, e.g. ANKIT_24UEE053@ug.nita.ac.in";
            }
            const value = Number(cgpa);
            if (cgpa === "" || Number.isNaN(value) || value < 0 || value > 10) return "Enter a CGPA between 0 and 10";
            if (!branch) return "Select your branch";
        }
        return "";
    };

    const requestCode = async () => {
        setSending(true);
        setLocalError("");
        setNotice("");
        try {
            const data = await sendRegisterCode(email.trim());
            setCodeSentTo(email.trim().toLowerCase());
            setCode("");
            setNotice(data.message);
            setWaitSeconds(60);
        } catch (err) {
            setLocalError(getErrorMessage(err, "Could not send the code"));
        } finally {
            setSending(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const problem = validate();
        setLocalError(problem);
        if (problem) return;

        // First press: the form is fine, so email the code. Second press: create the account with it.
        if (needsCode && !codeStep) {
            await requestCode();
            return;
        }
        if (needsCode && !/^\d{6}$/.test(code)) {
            setLocalError("Enter the 6-digit code from your email");
            return;
        }
        setNotice("");

        const user = await handleRegister({
            name: name.trim(),
            email: email.trim(),
            password,
            role,
            code: needsCode ? code : undefined,
            adminCode: role === "admin" ? adminCode : undefined,
            cgpa: role === "student" ? cgpa : undefined,
            branch: role === "student" ? branch : undefined,
            skills: role === "student"
                ? skillsText.split(",").map((s) => s.trim()).filter(Boolean)
                : undefined
        });

        if (user) navigate(user.role === "admin" ? "/admin/dashboard" : "/student/profile", { replace: true });
    };

    return (
        <main className="auth-page">
            <div className="auth-card">
                <aside className="auth-aside">
                    <img src={logo} alt="NIT Agartala logo" />
                    <h1>Create your account</h1>
                    <p>Takes about two minutes. Your profile is used to check eligibility for every internship.</p>
                    <ul>
                        <li>Apply to partner company internships</li>
                        <li>Check your match before you apply</li>
                        <li>Track each application</li>
                    </ul>
                    <Link to="/">← Back to home</Link>
                </aside>

                <section className="auth-main">
                    <h2>Register</h2>
                    <p className="sub">Students need a CGPA and branch. Admin accounts need the placement cell code.</p>

                    <form className="auth-form" onSubmit={handleSubmit}>
                        <div className="segmented" role="group" aria-label="Account type">
                            <button type="button" className={role === "student" ? "is-active" : ""} onClick={() => setRole("student")}>Student</button>
                            <button type="button" className={role === "admin" ? "is-active" : ""} onClick={() => setRole("admin")}>Placement cell</button>
                        </div>

                        <label>
                            Full name
                            <input value={name} autoComplete="name" onChange={(e) => setName(e.target.value)} required />
                        </label>

                        <label>
                            {role === "student" ? "College email" : "Email"}
                            <input
                                type="email"
                                value={email}
                                autoComplete="email"
                                placeholder={role === "student" ? "ANKIT_24UEE053@ug.nita.ac.in" : "you@nita.ac.in"}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                            {role === "student" && (
                                <span className="hint">
                                    Format: NAME_ENROLLMENT@ug.nita.ac.in
                                    {enrollment && <> · Roll number: <strong>{enrollment}</strong></>}
                                </span>
                            )}
                        </label>

                        <label>
                            Password
                            <span className="password-field">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    autoComplete="new-password"
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                                <button type="button" onClick={() => setShowPassword((v) => !v)}>{showPassword ? "Hide" : "Show"}</button>
                            </span>
                            <span className="hint">At least 6 characters</span>
                        </label>

                        {role === "student" && (
                            <>
                                <div className="field-row">
                                    <label>
                                        CGPA (out of 10)
                                        <input type="number" min="0" max="10" step="0.01" value={cgpa} onChange={(e) => setCgpa(e.target.value)} required />
                                    </label>
                                    <label>
                                        Branch
                                        <select value={branch} onChange={(e) => setBranch(e.target.value)} required>
                                            <option value="">Select branch</option>
                                            {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
                                        </select>
                                    </label>
                                </div>
                                <label>
                                    Skills
                                    <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} placeholder="React, Python, SQL" />
                                    <span className="hint">Separate with commas. You can change these later in your profile.</span>
                                </label>
                            </>
                        )}

                        {role === "admin" && (
                            <label>
                                Placement cell code
                                <input type="password" value={adminCode} onChange={(e) => setAdminCode(e.target.value)} required />
                                <span className="hint">Ask the Training &amp; Placement Cell for this code.</span>
                            </label>
                        )}

                        {codeStep && (
                            <label>
                                Code from your email
                                <input
                                    value={code}
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    placeholder="6 digits"
                                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                                />
                                <span className="hint">
                                    {notice}{" "}
                                    <button type="button" className="resend" onClick={requestCode} disabled={sending || waitSeconds > 0}>
                                        {waitSeconds > 0 ? `Send again in ${waitSeconds}s` : "Send again"}
                                    </button>
                                </span>
                            </label>
                        )}

                        {(localError || authError) && <p className="auth-error" role="alert">{localError || authError}</p>}

                        <button className="auth-submit" type="submit" disabled={loading || sending}>
                            {loading ? "Creating account..." : sending ? "Sending code..." : needsCode && !codeStep ? "Send code" : "Create account"}
                        </button>
                    </form>

                    <p className="auth-footer">
                        Already registered? <Link to="/login">Log in</Link>
                    </p>
                </section>
            </div>
        </main>
    );
};

export default Register;
