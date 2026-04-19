import { useEffect, useState } from "react";
import { useProfile } from "../hooks/profile.hook";
import "../profile.scss"


const ProfilePage = () => {

    const { user, updateUserProfile } = useProfile();

    const [cgpa, setCgpa] = useState("");
    const [branch, setBranch] = useState("");
    const[skills, setSkills] = useState("");

    useEffect(() => {
        if(user){
            setCgpa(user.cgpa || "");
            setBranch(user.branch || "");
            setSkills(user.skills ? user.skills.join(", ") : "")
        }
    }, [user])

    const handleSubmit = (e) => {
        e.preventDefault();
        updateUserProfile({
            cgpa: Number(cgpa),
            branch,
            skills: skills.split(",").map((s) => s.trim()).filter(Boolean)
        });

        alert("Profile updated successfully!")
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
                            <label htmlFor="branch">Branch</label>
                            <input
                                id="branch"
                                value={branch}
                                onChange={(e) => setBranch(e.target.value)}
                                placeholder="CSE"
                            />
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
