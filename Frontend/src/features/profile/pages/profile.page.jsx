import { useEffect, useState } from "react";
import ResumeImport from "../components/ResumeImport";
import { useProfile } from "../hooks/profile.hook";
import "../profile.scss"
import { BRANCHES } from "../../../constants";


const ProfilePage = () => {

    const { user, updateUserProfile } = useProfile();

    const [cgpa, setCgpa] = useState("");
    const [rollNumber, setRollNumber] = useState("");
    const [branch, setBranch] = useState("");
    const[skills, setSkills] = useState("");
    const [message, setMessage] = useState(null);

    useEffect(() => {
        if(user){
            setCgpa(user.cgpa || "");
            setRollNumber(user.rollNumber || "");
            setBranch(user.branch || "");
            setSkills(user.skills ? user.skills.join(", ") : "")
        }
    }, [user])

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage(null);

        if (cgpa === "" || Number.isNaN(Number(cgpa))) {
            setMessage({ type: "error", text: "Enter a valid CGPA between 0 and 10" });
            return;
        }

        const ok = await updateUserProfile({
            cgpa: Number(cgpa),
            branch,
            skills: skills.split(",").map((s) => s.trim()).filter(Boolean)
        });

        setMessage(ok
            ? { type: "success", text: "Profile updated successfully" }
            : { type: "error", text: "Could not update your profile. Check the values and try again." });
    };

    const calculateCompletion = (user) => {

        if(!user) return 0;

        let total = 3; // Total fields to fill
        let filled = 0;

        if(user.cgpa) filled++;
        if(user.branch) filled++;
        if(user.skills && user.skills.length > 0) filled++;

        return Math.round((filled / total) * 100);
    }

    const completion = calculateCompletion(user);

    const getSuggestions = (user) => {
        if(!user) return [];
        const suggestions = [];

        if(!user.cgpa) suggestions.push("Add your CGPA to increase profile completeness.");
        if(!user.branch) suggestions.push("Specify your branch to help with eligibility checks.");
        if(!user.skills || user.skills.length === 0) suggestions.push("List your skills to attract more opportunities.");

        return suggestions;
    }

    const suggestions = getSuggestions(user);

    return (
        <main className="profile-page">
            <div className="profile-shell">
                <div className="profile-breadcrumb">Settings / Profile</div>
                <header className="profile-header">
                    <div>
                        <h1>My Profile</h1>
                        <p className="profile-subtitle">Keep your academic profile up to date for eligibility checks.</p>
                    </div>
                    <button className="profile-primary" type="button" onClick={handleSubmit}>Update Profile</button>
                </header>

                {message && (
                    <p className={`alert ${message.type === "success" ? "alert--success" : "alert--error"}`}>
                        {message.text}
                    </p>
                )}

                <section className="profile-cards">
                    <div className="profile-info-card">
                        <span className="info-label">Email</span>
                        <strong className="info-value">{user?.email || "Not available"}</strong>
                    </div>
                    <div className="profile-info-card">
                        <span className="info-label">Completion</span>
                        <strong className={`info-value ${completion === 100 ? "is-complete" : ""}`}>{completion}%</strong>
                    </div>
                    <div className="profile-info-card">
                        <span className="info-label">Branch</span>
                        <strong className="info-value">{user?.branch || "Not available"}</strong>
                    </div>
                </section>

                <ResumeImport
                    onApply={async (newSkills) => {
                        const existing = skills.split(",").map((s) => s.trim()).filter(Boolean);
                        const seen = new Set(existing.map((s) => s.toLowerCase()));
                        const merged = [...existing];
                        newSkills.forEach((skill) => {
                            if (!seen.has(skill.toLowerCase())) { seen.add(skill.toLowerCase()); merged.push(skill); }
                        });
                        setSkills(merged.join(", "));
                        // Save straight away so the skills are not lost if "Update Profile" is not pressed
                        const ok = await updateUserProfile({ skills: merged });
                        setMessage(ok
                            ? { type: "success", text: `Saved ${merged.length} skills to your profile` }
                            : { type: "error", text: "Could not save your skills. Try again." });
                    }}
                />

                <section className="profile-card">
                    <div className="profile-progress">
                        <div className="profile-progress__header">
                            <span>Profile Completion</span>
                            <strong>{completion}%</strong>
                        </div>
                        <div className="profile-progress__bar">
                            <div style={{ width: `${completion}%` }} />
                        </div>
                    </div>

                    {suggestions.length > 0 && (
                        <div className="profile-suggestions">
                            <h2>Suggestions</h2>
                            <ul>
                                {suggestions.map((s, index) => (
                                    <li key={index}>{s}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="profile-form">
                        <div className="form-row">
                            <label htmlFor="cgpa">CGPA</label>
                            <input
                                id="cgpa"
                                type="number"
                                step="0.01"
                                value={cgpa}
                                onChange={(e) => setCgpa(e.target.value)}
                                placeholder="8.5"
                            />
                        </div>

                        <div className="form-row">
                            <label htmlFor="rollNumber">Roll number</label>
                            <input id="rollNumber" value={rollNumber} readOnly aria-describedby="rollNumberHint" />
                            <span id="rollNumberHint" className="hint">Taken from your college email and used to match shortlists.</span>
                        </div>

                        <div className="form-row">
                            <label htmlFor="branch">Branch</label>
                            <select id="branch" value={branch} onChange={(e) => setBranch(e.target.value)}>
                                <option value="">Select branch</option>
                                {BRANCHES.map((b) => <option key={b} value={b}>{b}</option>)}
                            </select>
                        </div>

                        <div className="form-row">
                            <label htmlFor="skills">Skills</label>
                            <input
                                id="skills"
                                value={skills}
                                onChange={(e) => setSkills(e.target.value)}
                                placeholder="Node, React, SQL"
                            />
                        </div>

                        <div className="form-actions">
                            <button className="profile-primary" type="submit">Update Profile</button>
                        </div>
                    </form>
                </section>
            </div>
        </main>
    ) 
}


export default ProfilePage;
