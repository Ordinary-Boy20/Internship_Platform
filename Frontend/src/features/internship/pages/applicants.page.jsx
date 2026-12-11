import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useApplicantsForInternship } from "../hooks/applicants.hook";
import { STAGES, STAGE_LABEL } from "../../../constants";
import "../applicants.scss";
import "../../ai/ai.scss";

// Stages the coordinator can set by hand, in pipeline order
const MOVE_TO = STAGES.map((s) => s.value).filter((v) => v !== "applied");

const matchTone = (score) => (score >= 70 ? "is-high" : score >= 40 ? "is-mid" : "is-low");

const ApplicantsPage = () => {
    const { id } = useParams();
    const {
        applicants, loading, error, actionError, success, insightLoadingId,
        updateStatus, generateInsight, bulkMove
    } = useApplicantsForInternship(id);

    const [filter, setFilter] = useState("all");
    const [rollText, setRollText] = useState("");
    const [bulkStage, setBulkStage] = useState("shortlisted");
    const [bulkResult, setBulkResult] = useState(null);

    const counts = useMemo(() => {
        const c = { all: applicants.length };
        STAGES.forEach((s) => { c[s.value] = applicants.filter((a) => a.status === s.value).length; });
        c.rejected = applicants.filter((a) => a.status === "rejected").length;
        return c;
    }, [applicants]);

    const visible = filter === "all" ? applicants : applicants.filter((a) => a.status === filter);

    const handleBulk = async (e) => {
        e.preventDefault();
        // Accept rolls separated by commas, spaces or new lines (copied from a PDF or WhatsApp)
        const rolls = rollText.split(/[\s,;]+/).map((r) => r.trim()).filter(Boolean);
        if (rolls.length === 0) return;
        const result = await bulkMove(rolls, bulkStage);
        if (result) {
            setBulkResult(result);
            setRollText("");
        }
    };

    if (loading) return <div className="applicants-status"><div className="spinner" /></div>;
    if (error) return <h2 className="applicants-status applicants-status--error">{error}</h2>;

    return (
        <main className="applicants-page">
            <header className="applicants-header">
                <p className="applicants-eyebrow">Internship coordinator</p>
                <h2>Applicants</h2>
                <p className="applicants-subtitle">
                    Students record their applications from the Google Form. Paste roll numbers from the shortlist PDF to move them forward.
                </p>
            </header>

            <section className="pipeline-bar" aria-label="Applicants by stage">
                <button type="button" className={filter === "all" ? "is-active" : ""} onClick={() => setFilter("all")}>
                    All <b>{counts.all}</b>
                </button>
                {STAGES.map((s) => (
                    <button key={s.value} type="button" className={filter === s.value ? "is-active" : ""} onClick={() => setFilter(s.value)}>
                        {s.label} <b>{counts[s.value]}</b>
                    </button>
                ))}
                <button type="button" className={filter === "rejected" ? "is-active" : ""} onClick={() => setFilter("rejected")}>
                    Not selected <b>{counts.rejected}</b>
                </button>
            </section>

            <form className="bulk-panel" onSubmit={handleBulk}>
                <div>
                    <h3>Move by roll number</h3>
                    <p className="muted">Paste roll numbers separated by commas, spaces or new lines.</p>
                    <textarea
                        rows={3}
                        value={rollText}
                        onChange={(e) => setRollText(e.target.value)}
                        placeholder="EE2023001, EE2023014, EE2023022"
                    />
                </div>
                <div className="bulk-panel__actions">
                    <label>
                        Move to
                        <select value={bulkStage} onChange={(e) => setBulkStage(e.target.value)}>
                            {MOVE_TO.map((v) => <option key={v} value={v}>{STAGE_LABEL[v]}</option>)}
                            <option value="rejected">Not selected</option>
                        </select>
                    </label>
                    <button type="submit" className="btn-primary" disabled={!rollText.trim()}>Apply to list</button>
                </div>
                {bulkResult && (
                    <p className={bulkResult.notFound.length ? "alert alert--error" : "alert alert--success"}>
                        Moved {bulkResult.updated} applicant(s) to {STAGE_LABEL[bulkResult.stage]}.
                        {bulkResult.notFound.length > 0 && ` No application found for: ${bulkResult.notFound.join(", ")}.`}
                    </p>
                )}
            </form>

            {success && <p className="alert alert--success">{success}</p>}
            {actionError && <p className="alert alert--error">{actionError}</p>}

            {visible.length === 0 ? (
                <p className="applicants-empty">No applicants in this stage yet.</p>
            ) : (
                <section className="applicants-grid">
                    {visible.map((app) => (
                        <article key={app._id} className="applicant-card">
                            <div className="applicant-head">
                                <div>
                                    <h3>{app.studentId?.name || "Unknown student"}</h3>
                                    <p className="muted roll">{app.studentId?.rollNumber || "No roll number"} · {app.branch} · CGPA {app.cgpa ?? "N/A"}</p>
                                </div>
                                <span className={`applicant-status applicant-status--${app.status}`}>{STAGE_LABEL[app.status] || app.status}</span>
                            </div>

                            {app.match && (
                                <span className={`match-chip ${matchTone(app.match.score)}`}>{app.match.score}% match{app.match.eligible ? "" : " · not eligible"}</span>
                            )}
                            {app.source === "google_form" && <span className="source-tag">Google Form</span>}

                            {app.resumeUrl && (
                                <a className="resume-link" href={app.resumeUrl} target="_blank" rel="noopener noreferrer">View resume</a>
                            )}

                            {app.answers?.map((ans, index) => (
                                <div key={ans._id || index} className="applicant-answer">
                                    <span>{ans.fieldKey}</span>
                                    <p>{ans.answer}</p>
                                </div>
                            ))}

                            <div>
                                <button type="button" className="ai-insight-btn" disabled={insightLoadingId === app._id} onClick={() => generateInsight(app._id)}>
                                    {insightLoadingId === app._id ? "Analysing..." : "AI screening"}
                                </button>
                            </div>

                            {app.aiInsight?.summary && (
                                <div className="ai-insight">
                                    <h4>
                                        <span className="ai-badge">AI</span> Screening
                                        {app.aiInsight.recommendation && <span className={`recommendation ${app.aiInsight.recommendation}`}>{app.aiInsight.recommendation}</span>}
                                    </h4>
                                    <p>{app.aiInsight.summary}</p>
                                    <p className="ai-hint">{app.aiInsight.source === "ai" ? "Written by Claude" : "Rule-based (AI not configured)"}</p>
                                </div>
                            )}

                            <div className="applicant-actions">
                                {MOVE_TO.map((v) => (
                                    <button key={v} type="button" disabled={app.status === v} onClick={() => updateStatus(app._id, v)}>
                                        {STAGE_LABEL[v]}
                                    </button>
                                ))}
                                <button type="button" className="danger" disabled={app.status === "rejected"} onClick={() => updateStatus(app._id, "rejected")}>
                                    Not selected
                                </button>
                            </div>
                        </article>
                    ))}
                </section>
            )}
        </main>
    );
};

export default ApplicantsPage;
