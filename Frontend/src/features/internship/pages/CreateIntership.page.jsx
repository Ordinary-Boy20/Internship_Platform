import { useState } from "react";
import { useCreateInternship } from "../hooks/createInternship.hook";
import "../createInternship.scss";


const CreateInternshipPage = () => {
    
    const { handleCreateInternship, loading, error, createdInternship } = useCreateInternship();

    const[title, setTitle] = useState("");
    const[companyName, setCompanyName] = useState("");
    const[description, setDescription] = useState("");
    const[deadline, setDeadline] = useState("");
    const[fieldKey, setFieldKey] = useState("why_hire_you");
    const[fieldLabel, setFieldLabel] = useState("Why should we hire you?");
    const[fieldType, setFieldType] = useState("text");
    const[fieldRequired, setFieldRequired] = useState(true);
    const[minCgpa, setMinCgpa] = useState("0");
    const[branches, setBranches] = useState([]);
    const[preferredSkills, setPreferredSkills] = useState("");
    const[stipend, setStipend] = useState("");
    const[location, setLocation] = useState("");
    const[type, setType] = useState("On-site");


    const handleSubmit = (e) => {
        e.preventDefault();

        handleCreateInternship({
            title,
            companyName,
            description,
            eligibility: {
                minCgpa: Number(minCgpa),
                branches,
                preferredSkills: preferredSkills
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
            },
            deadline,
            formFields: [
                { 
                    key: fieldKey,
                    label: fieldLabel,
                    type: fieldType,
                    required: fieldRequired
                }
            ],
            stipend,
            location,
            type
        })

    }    

    return (
        <main className="create-internship-page">
            <div className="create-internship-card">
                <header className="create-internship-header">
                    <p className="create-internship-eyebrow">Daily Ops</p>
                    <h1>Create Internship</h1>
                    <p className="create-internship-subtitle">
                        Keep it quick: capture role, company, and one screening question.
                    </p>
                </header>

                {createdInternship && (
                    <p className="alert alert--success">Internship created successfully.</p>
                )}
                {error && <p className="create-internship-error">{error}</p>}

                <form onSubmit={handleSubmit} className="create-internship-form">
                    <div className="form-grid">
                        <div className="form-field">
                            <label>Title</label>
                            <input type="text" name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
                        </div>
                        <div className="form-field">
                            <label>Company</label>
                            <input type="text" name="companyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                        </div>
                    </div>

                    <div className="form-field">
                        <label>Description</label>
                        <textarea name="description" value={description} onChange={(e) => setDescription(e.target.value)} />
                    </div>

                    <div className="form-grid">
                    <div className="form-field">
                        <label>Field Label</label>
                        <input type="text" name="fieldLabel" value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} />
                    </div>
                    <div className="form-field">
                        <label>Field Key</label>
                        <input type="text" name="fieldKey" value={fieldKey} onChange={(e) => setFieldKey(e.target.value)} />
                    </div>
                </div>
                <div className="form-grid">
                    <div className="form-field">
                        <label>Field Type</label>
                        <select name="fieldType" value={fieldType} onChange={(e) => setFieldType(e.target.value)}>
                            <option value="text">Text</option>
                            <option value="number">Number</option>
                            <option value="url">URL</option>
                            <option value="file">File</option>
                        </select>
                    </div>
                    <div className="form-field">
                        <label className="checkbox-label">
                            <input
                                type="checkbox"
                                checked={fieldRequired}
                                onChange={(e) => setFieldRequired(e.target.checked)}
                            />
                            Required
                        </label>
                    </div>
                </div>

                <div className="form-grid">
                    <div className="form-field">
                        <label>Minimum CGPA</label>
                        <input
                            type="number"
                            min="0"
                            max="10"
                            step="0.01"
                            value={minCgpa}
                            onChange={(e) => setMinCgpa(e.target.value)}
                        />
                    </div>
                    <div className="form-field">
                        <label>Preferred Skills (comma separated)</label>
                        <input
                            type="text"
                            value={preferredSkills}
                            onChange={(e) => setPreferredSkills(e.target.value)}
                        />
                    </div>
                </div>

                <div className="form-field">
                    <label>Eligible Branches</label>
                    <div className="branch-grid">
                        {["CSE", "EE", "ME", "Civil", "ECE", "Other"].map((branch) => (
                            <label key={branch} className="checkbox-label">
                                <input
                                    type="checkbox"
                                    checked={branches.includes(branch)}
                                    onChange={(e) => {
                                        setBranches((prev) =>
                                            e.target.checked
                                                ? [...prev, branch]
                                                : prev.filter((b) => b !== branch)
                                        );
                                    }}
                                />
                                {branch}
                            </label>
                        ))}
                    </div>
                </div>

                <div className="form-grid">
                    <div className="form-field">
                        <label htmlFor="stipend">Stipend</label>
                        <input type="number" id="stipend" name="stipend" value={stipend} onChange={(e) => setStipend(e.target.value)} />
                    </div>
                    <div className="form-field">
                        <label htmlFor="location">Location</label>
                        <input type="text" id="location" name="location" value={location} onChange={(e) => setLocation(e.target.value)} />
                    </div>
                </div>

                <div className="form-grid">
                    <div className="form-field">
                        <label htmlFor="type">Type</label>
                        <select id="type" name="type" value={type} onChange={(e) => setType(e.target.value)}>
                            <option value="full-time">Full-time</option>
                            <option value="part-time">Part-time</option>
                            <option value="remote">Remote</option>
                        </select>
                    </div>
                </div>


                    <div className="form-grid">
                        <div className="form-field">
                            <label htmlFor="deadline">Deadline</label>
                            <input type="date" id="deadline" name="deadline" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                        </div>
                        <div className="form-field form-field--status">
                            <label>Status</label>
                            <p>{loading ? "Creating..." : "Ready to submit"}</p>
                        </div>
                    </div>

                    <button type="submit" disabled={loading} className="create-internship-submit">
                        {loading ? "Creating..." : "Create Internship"}
                    </button>
                </form>
            </div>
        </main>
    )
}

export default CreateInternshipPage;
