import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApply, useInternshipDetails } from "../hooks/apply.hook";
import { getAiStatus, draftAnswerAPI } from "../../ai/services/ai.api";
import "../apply.scss";
import "../../ai/ai.scss";

const ApplyPage = () => {
    const { id } = useParams();
    const { apply, loading: submitting, error: submitError } = useApply();
    const { internship, loading, error } = useInternshipDetails(id);

    const [answers, setAnswers] = useState({});
    const [resumeUrl, setResumeUrl] = useState("");
    const [validationError, setValidationError] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [aiEnabled, setAiEnabled] = useState(false);
    const [draftingKey, setDraftingKey] = useState(null);
    const [draftError, setDraftError] = useState("");

    useEffect(() => {
        getAiStatus()
            .then((status) => setAiEnabled(Boolean(status?.enabled)))
            .catch(() => setAiEnabled(false));
    }, []);

    const questions = internship?.formFields || [];
    const notEligible = internship?.match && !internship.match.eligible;

    const handleChange = (key, value) => setAnswers((prev) => ({ ...prev, [key]: value }));

    const handleDraft = async (field) => {
        setDraftingKey(field.key);
        setDraftError("");
        try {
            const result = await draftAnswerAPI({ internshipId: id, question: field.label });
            handleChange(field.key, result.answer);
        } catch (err) {
            setDraftError(err?.response?.data?.message || "AI draft failed. Please write your answer manually.");
        } finally {
            setDraftingKey(null);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationError("");

        if (!/^https?:\/\//i.test(resumeUrl.trim())) {
            setValidationError("Enter a valid resume link starting with http:// or https://");
            return;
        }

        const missing = questions.find((f) => f.required && !String(answers[f.key] || "").trim());
        if (missing) {
            setValidationError(`"${missing.label}" is required`);
            return;
        }

        const result = await apply({
            internshipId: id,
            resumeUrl: resumeUrl.trim(),
            answers: questions
                .map((f) => ({ fieldKey: f.key, answer: String(answers[f.key] || "").trim() }))
                .filter((a) => a.answer)
        });

        if (result) setSubmitted(true);
    };

    if (loading) {
        return <div className="apply-status"><div className="spinner" /></div>;
    }

    if (error || !internship) {
        return (
            <main className="apply-page">
                <h2 className="apply-status apply-status--error">{error || "Internship not found"}</h2>
                <p><Link to="/internships">Back to internships</Link></p>
            </main>
        );
    }

    // Google Form internships: the student fills the company's form, then records it here
    if (internship.applyMode === "google_form") {
        const recorded = submitted;
        return (
            <main className="apply-page">
                <div className="apply-card">
                    <h1 className="apply-title">{internship.title}</h1>
                    <p className="apply-subtitle">{internship.companyName}</p>

                    {notEligible && (
                        <p className="alert alert--error">
                            You are not eligible for this internship: {internship.match.reasons.join(". ")}
                        </p>
                    )}

                    <ol className="gform-steps">
                        <li>Open the company's Google Form and submit it with your details.</li>
                        <li>Come back here and record it, so the placement cell can see your application.</li>
                    </ol>

                    <a
                        className="apply-button gform-open"
                        href={internship.formLink}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Open Google Form ↗
                    </a>

                    {recorded ? (
                        <p className="alert alert--success">
                            Recorded. Your application for {internship.title} is now visible to the placement cell.
                            <br />
                            <Link to="/student/myApplication">Track your applications</Link>
                        </p>
                    ) : (
                        <button
                            type="button"
                            className="apply-button apply-button--secondary"
                            disabled={submitting || notEligible}
                            onClick={async () => {
                                const result = await apply({ internshipId: id, source: "google_form" });
                                if (result) setSubmitted(true);
                            }}
                        >
                            {submitting ? "Recording..." : "I have submitted the form"}
                        </button>
                    )}

                    {submitError && <p className="apply-error">{submitError}</p>}
                </div>
            </main>
        );
    }

    if (submitted) {
        return (
            <main className="apply-page">
                <div className="apply-card">
                    <h1 className="apply-title">Application submitted</h1>
                    <p className="alert alert--success">
                        Your application for {internship.title} at {internship.companyName} was received.
                    </p>
                    <p><Link to="/student/myApplication">Track your applications</Link></p>
                </div>
            </main>
        );
    }

    return (
        <main className="apply-page">
            <div className="apply-card">
                <h1 className="apply-title">{internship.title}</h1>
                <p className="apply-subtitle">{internship.companyName}</p>

                {notEligible && (
                    <p className="alert alert--error">
                        You are not eligible for this internship: {internship.match.reasons.join(". ")}
                    </p>
                )}

                <form className="apply-form" onSubmit={handleSubmit}>
                    {questions.map((field) => (
                        <div className="apply-field" key={field.key}>
                            <label htmlFor={field.key}>
                                {field.label} {field.required && <span aria-hidden="true">*</span>}
                            </label>

                            {field.type === "text" ? (
                                <textarea
                                    id={field.key}
                                    rows={4}
                                    value={answers[field.key] || ""}
                                    onChange={(e) => handleChange(field.key, e.target.value)}
                                />
                            ) : (
                                <input
                                    id={field.key}
                                    type={field.type === "number" ? "number" : "text"}
                                    placeholder={field.type === "url" || field.type === "file" ? "Paste a link" : ""}
                                    value={answers[field.key] || ""}
                                    onChange={(e) => handleChange(field.key, e.target.value)}
                                />
                            )}

                            {field.type === "text" && (
                                <>
                                    <button
                                        type="button"
                                        className="ai-draft-btn"
                                        disabled={!aiEnabled || draftingKey !== null}
                                        onClick={() => handleDraft(field)}
                                    >
                                        {draftingKey === field.key ? "Drafting..." : "Draft with AI"}
                                    </button>
                                    {!aiEnabled && <p className="ai-hint">AI assistant is not configured on the server.</p>}
                                </>
                            )}
                        </div>
                    ))}

                    <div className="apply-field">
                        <label htmlFor="resumeUrl">Resume URL</label>
                        <input
                            id="resumeUrl"
                            type="url"
                            placeholder="https://drive.google.com/..."
                            value={resumeUrl}
                            onChange={(e) => setResumeUrl(e.target.value)}
                        />
                    </div>

                    <button className="apply-button" type="submit" disabled={submitting || notEligible}>
                        {submitting ? "Submitting..." : "Submit Application"}
                    </button>
                </form>

                {draftError && <p className="apply-error">{draftError}</p>}
                {validationError && <p className="apply-error">{validationError}</p>}
                {submitError && <p className="apply-error">{submitError}</p>}
            </div>
        </main>
    );
};

export default ApplyPage;
