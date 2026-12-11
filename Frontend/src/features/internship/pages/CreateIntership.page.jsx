import { useState } from "react";
import { useCreateInternship } from "../hooks/createInternship.hook";
import "../createInternship.scss";
import { BRANCHES } from "../../../constants";

const BRANCH_OPTIONS = BRANCHES;
const TYPE_OPTIONS = [
    { value: "full-time", label: "Full-time" },
    { value: "part-time", label: "Part-time" },
    { value: "remote", label: "Remote" }
];
const QUESTION_TYPES = [
    { value: "text", label: "Text" },
    { value: "number", label: "Number" },
    { value: "url", label: "URL" },
    { value: "file", label: "File link" }
];

const newQuestion = (label = "") => ({ label, type: "text", required: true });

const CreateInternshipPage = () => {
    const { handleCreateInternship, loading, error } = useCreateInternship();

    const [title, setTitle] = useState("");
    const [companyName, setCompanyName] = useState("");
    const [description, setDescription] = useState("");
    const [deadline, setDeadline] = useState("");
    const [questions, setQuestions] = useState([newQuestion("Why should we hire you?")]);
    const [minCgpa, setMinCgpa] = useState("0");
    const [branches, setBranches] = useState([]);
    const [preferredSkills, setPreferredSkills] = useState("");
    const [stipend, setStipend] = useState("");
    const [location, setLocation] = useState("");
    const [type, setType] = useState("full-time");
    const [applyMode, setApplyMode] = useState("google_form");
    const [formLink, setFormLink] = useState("");
    const [formError, setFormError] = useState("");

    const updateQuestion = (index, patch) =>
        setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));

    const removeQuestion = (index) =>
        setQuestions((prev) => prev.filter((_, i) => i !== index));

    const handleSubmit = (e) => {
        e.preventDefault();
        setFormError("");

        if (!title.trim() || !companyName.trim() || !deadline) {
            setFormError("Title, company and deadline are required");
            return;
        }
        if (applyMode === "google_form" && !/^https?:\/\//i.test(formLink.trim())) {
            setFormError("Paste the Google Form link students should open");
            return;
        }
        if (applyMode === "portal" && (questions.length === 0 || questions.some((q) => !q.label.trim()))) {
            setFormError("Every application question needs a label (or remove it)");
            return;
        }

        handleCreateInternship({
            title: title.trim(),
            companyName: companyName.trim(),
            description: description.trim(),
            eligibility: {
                minCgpa: Number(minCgpa) || 0,
                branches,
                preferredSkills: preferredSkills
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
            },
            deadline,
            applyMode,
            formLink: applyMode === "google_form" ? formLink.trim() : "",
            formFields: applyMode === "portal" ? questions.map((q) => ({
                label: q.label.trim(),
                type: q.type,
                required: q.required
            })) : [],
            stipend: Number(stipend) || 0,
            location: location.trim(),
            type
        });
    };

    const today = new Date().toISOString().split("T")[0];

    return (
        <main className="create-internship-page">
            <div className="create-internship-card">
                <header className="create-internship-header">
                    <p className="create-internship-eyebrow">Admin</p>
                    <h1>Create Internship</h1>
                    <p className="create-internship-subtitle">
                        Add the role, eligibility rules and the questions applicants must answer.
                    </p>
                </header>

                {error && <p className="create-internship-error">{error}</p>}
                {formError && <p className="create-internship-error">{formError}</p>}

                <form onSubmit={handleSubmit} className="create-internship-form">
                    <div className="form-grid">
                        <div className="form-field">
                            <label htmlFor="title">Title</label>
                            <input id="title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
                        </div>
                        <div className="form-field">
                            <label htmlFor="companyName">Company</label>
                            <input id="companyName" type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                        </div>
                    </div>

                    <div className="form-field">
                        <label htmlFor="description">Description</label>
                        <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>

                    <fieldset className="form-field apply-mode">
                        <legend>How do students apply?</legend>
                        <label className="checkbox-label">
                            <input type="radio" name="applyMode" value="google_form" checked={applyMode === "google_form"} onChange={() => setApplyMode("google_form")} />
                            Google Form (most company drives). Students fill the form, then record it here.
                        </label>
                        <label className="checkbox-label">
                            <input type="radio" name="applyMode" value="portal" checked={applyMode === "portal"} onChange={() => setApplyMode("portal")} />
                            In the portal (questions and resume below)
                        </label>
                    </fieldset>

                    {applyMode === "google_form" && (
                        <div className="form-field">
                            <label htmlFor="formLink">Google Form link</label>
                            <input id="formLink" type="url" placeholder="https://forms.gle/..." value={formLink} onChange={(e) => setFormLink(e.target.value)} />
                        </div>
                    )}

                    {applyMode === "portal" && <div className="form-field">
                        <label>Application questions</label>
                        {questions.map((q, index) => (
                            <div className="form-grid" key={index}>
                                <div className="form-field">
                                    <input
                                        type="text"
                                        placeholder="e.g. Why do you want this role?"
                                        value={q.label}
                                        onChange={(e) => updateQuestion(index, { label: e.target.value })}
                                    />
                                </div>
                                <div className="form-field">
                                    <select value={q.type} onChange={(e) => updateQuestion(index, { type: e.target.value })}>
                                        {QUESTION_TYPES.map((t) => (
                                            <option key={t.value} value={t.value}>{t.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <label className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={q.required}
                                        onChange={(e) => updateQuestion(index, { required: e.target.checked })}
                                    />
                                    Required
                                </label>
                                <button type="button" className="danger" onClick={() => removeQuestion(index)}>
                                    Remove
                                </button>
                            </div>
                        ))}
                        <button type="button" onClick={() => setQuestions((prev) => [...prev, newQuestion()])}>
                            + Add question
                        </button>
                    </div>}

                    <div className="form-grid">
                        <div className="form-field">
                            <label htmlFor="minCgpa">Minimum CGPA</label>
                            <input id="minCgpa" type="number" min="0" max="10" step="0.01" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} />
                        </div>
                        <div className="form-field">
                            <label htmlFor="preferredSkills">Preferred skills (comma separated)</label>
                            <input id="preferredSkills" type="text" value={preferredSkills} onChange={(e) => setPreferredSkills(e.target.value)} />
                        </div>
                    </div>

                    <div className="form-field">
                        <label>Eligible branches (none selected = all branches)</label>
                        <div className="branch-grid">
                            {BRANCH_OPTIONS.map((branch) => (
                                <label key={branch} className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        checked={branches.includes(branch)}
                                        onChange={(e) =>
                                            setBranches((prev) =>
                                                e.target.checked ? [...prev, branch] : prev.filter((b) => b !== branch)
                                            )
                                        }
                                    />
                                    {branch}
                                </label>
                            ))}
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-field">
                            <label htmlFor="stipend">Stipend</label>
                            <input id="stipend" type="number" min="0" value={stipend} onChange={(e) => setStipend(e.target.value)} />
                        </div>
                        <div className="form-field">
                            <label htmlFor="location">Location</label>
                            <input id="location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} />
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-field">
                            <label htmlFor="type">Type</label>
                            <select id="type" value={type} onChange={(e) => setType(e.target.value)}>
                                {TYPE_OPTIONS.map((t) => (
                                    <option key={t.value} value={t.value}>{t.label}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-field">
                            <label htmlFor="deadline">Deadline</label>
                            <input id="deadline" type="date" min={today} value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className="create-internship-submit">
                        {loading ? "Creating..." : "Create Internship"}
                    </button>
                </form>
            </div>
        </main>
    );
};

export default CreateInternshipPage;
