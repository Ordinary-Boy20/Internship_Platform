import { useState } from "react";
import { parseResumeAPI } from "../services/user.api";
import { getErrorMessage } from "../../services/api";

// Reads skills from an uploaded resume. The student picks which ones to keep,
// then they are added to the skills and saved.
const ResumeImport = ({ onApply }) => {
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [found, setFound] = useState([]);
    const [selected, setSelected] = useState([]);
    const [applied, setApplied] = useState(0);

    const handleRead = async () => {
        if (!file) return;
        setLoading(true);
        setError("");
        setApplied(0);
        try {
            const result = await parseResumeAPI(file);
            setFound(result.skills);
            setSelected(result.skills);
            if (result.skills.length === 0) {
                setError("No known skills were found in this resume. You can still add skills by hand below.");
            }
        } catch (err) {
            setFound([]);
            setSelected([]);
            setError(getErrorMessage(err, "Could not read the resume"));
        } finally {
            setLoading(false);
        }
    };

    const toggle = (skill) =>
        setSelected((prev) => (prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]));

    const handleApply = async () => {
        const count = selected.length;
        setFound([]);
        setSelected([]);
        setFile(null);
        await onApply(selected);
        setApplied(count);
    };

    return (
        <div className="profile-card resume-import">
            <div className="resume-import__head">
                <div>
                    <h2>Fill skills from your resume</h2>
                    <p className="muted">PDF, Word (.docx) or text, up to 5 MB. The file is read and not stored.</p>
                </div>
            </div>

            <div className="resume-import__row">
                <input
                    type="file"
                    accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    onChange={(e) => { setFile(e.target.files?.[0] || null); setFound([]); setError(""); }}
                />
                <button type="button" className="profile-primary" onClick={handleRead} disabled={!file || loading}>
                    {loading ? "Reading..." : "Read resume"}
                </button>
            </div>

            {error && <p className="alert alert--error">{error}</p>}
            {applied > 0 && <p className="alert alert--success">Added and saved {applied} skill(s).</p>}

            {found.length > 0 && (
                <div className="resume-import__found">
                    <p className="resume-import__label">Found in your resume. Untick any you don't want.</p>
                    <div className="resume-import__chips">
                        {found.map((skill) => {
                            const on = selected.includes(skill);
                            return (
                                <button
                                    key={skill}
                                    type="button"
                                    className={`skill-chip ${on ? "is-on" : ""}`}
                                    aria-pressed={on}
                                    onClick={() => toggle(skill)}
                                >
                                    {on ? "✓ " : ""}{skill}
                                </button>
                            );
                        })}
                    </div>
                    <button type="button" className="profile-primary" onClick={handleApply} disabled={selected.length === 0}>
                        Add and save {selected.length} skills
                    </button>
                </div>
            )}
        </div>
    );
};

export default ResumeImport;
