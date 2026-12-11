import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getAllInternship } from "../../internship/services/internship.api";
import { listResumesAPI, tailorResumeAPI, createResumeAPI, aiResumeSummaryAPI } from "../services/prep.api";
import { getAiStatus } from "../../ai/services/ai.api";
import { getErrorMessage } from "../../services/api";
import "../tailor.scss";

const MIN_JOB_TEXT = 80;
const SHOW = { found: "On your resume", profile: "In your profile only", missing: "Not on your resume" };

const Term = ({ term, checked, onToggle }) => (
    <li className={`tl-term tl-term--${term.status}`}>
        <span className="tl-mark" aria-hidden="true">{term.status === "found" ? "✓" : term.status === "profile" ? "!" : "✗"}</span>
        <span className="tl-term__main">
            <strong>{term.label}</strong>
            <span className="tl-term__meta">
                {SHOW[term.status]}{term.where?.length ? `: ${term.where.join(", ")}` : ""}
            </span>
            {term.status !== "found" && (
                <label className="tl-confirm">
                    <input type="checkbox" checked={checked} onChange={onToggle} />
                    I really have this, add it
                </label>
            )}
        </span>
    </li>
);

const TailorResume = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const [resumes, setResumes] = useState([]);
    const [listings, setListings] = useState([]);
    const [resumeId, setResumeId] = useState(params.get("resume") || "");
    const [source, setSource] = useState(params.get("listing") ? "listing" : "paste");
    const [internshipId, setInternshipId] = useState(params.get("listing") || "");
    const [jobText, setJobText] = useState("");
    const [jobTitle, setJobTitle] = useState("");
    const [company, setCompany] = useState("");
    const [confirmed, setConfirmed] = useState([]);
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const requestId = useRef(0);
    const [aiOn, setAiOn] = useState(false);
    const [aiSummary, setAiSummary] = useState(null); // { text, model } once the student asks for one
    const [useAi, setUseAi] = useState(false);
    const [aiBusy, setAiBusy] = useState(false);
    const [aiError, setAiError] = useState("");

    useEffect(() => {
        listResumesAPI().then((list) => {
            setResumes(list);
            setResumeId((current) => current || list[0]?._id || "");
        }).catch((err) => setError(getErrorMessage(err, "Could not load your resumes")));
        getAllInternship().then((res) => setListings(res.data || [])).catch(() => {});
        getAiStatus().then((s) => setAiOn(Boolean(s.enabled))).catch(() => {});
    }, []);

    const canRun = Boolean(resumeId) && (source === "listing" ? Boolean(internshipId) : jobText.trim().length >= MIN_JOB_TEXT);

    const payload = (keys) => ({
        resumeId,
        internshipId: source === "listing" ? internshipId : "",
        jobText: source === "paste" ? jobText : "",
        jobTitle: source === "paste" ? jobTitle : "",
        company: source === "paste" ? company : "",
        confirmedSkills: keys,
    });

    const run = async (keys, label = "analyse") => {
        const id = ++requestId.current;
        setBusy(label); setError("");
        try {
            const data = await tailorResumeAPI(payload(keys));
            if (id !== requestId.current) return; // a newer request finished first
            setResult(data);
        } catch (err) {
            if (id === requestId.current) setError(getErrorMessage(err, "Could not analyse"));
        } finally {
            if (id === requestId.current) setBusy("");
        }
    };

    const analyse = (e) => {
        e.preventDefault();
        if (!canRun) return;
        setConfirmed([]);
        setAiSummary(null); setUseAi(false); setAiError("");
        run([]);
    };

    const toggle = (key) => {
        const next = confirmed.includes(key) ? confirmed.filter((k) => k !== key) : [...confirmed, key];
        setConfirmed(next);
        run(next, "update");
    };

    const askAi = async () => {
        setAiBusy(true); setAiError("");
        try {
            const data = await aiResumeSummaryAPI({ ...payload(confirmed) });
            setAiSummary({ text: data.summary, model: data.model });
            setUseAi(true);
        } catch (err) {
            setAiError(getErrorMessage(err, "The AI could not write a summary"));
        } finally {
            setAiBusy(false);
        }
    };

    // The tailored resume with the AI summary swapped in, if the student chose it
    const withSummary = (resume) => {
        if (!useAi || !aiSummary) return resume;
        const sections = resume.sections.map((s) => ({ ...s }));
        const at = sections.findIndex((s) => s.type === "text" && /summary|objective|profile|about/i.test(s.title));
        if (at >= 0) sections[at].text = aiSummary.text;
        else sections.unshift({ type: "text", title: "Professional Summary", text: aiSummary.text });
        return { ...resume, sections };
    };

    const create = async () => {
        setBusy("create"); setError("");
        try {
            const saved = await createResumeAPI({ ...withSummary(result.tailored), forJob: result.forJob });
            navigate(`/student/resumes?open=${saved._id}`);
        } catch (err) {
            setError(getErrorMessage(err, "Could not save the tailored resume"));
            setBusy("");
        }
    };

    const groups = useMemo(() => {
        if (!result) return null;
        const core = result.terms.filter((t) => t.kind !== "keyword");
        return {
            must: core.filter((t) => t.must),
            nice: core.filter((t) => !t.must),
            keywords: result.terms.filter((t) => t.kind === "keyword"),
        };
    }, [result]);

    const summaryOf = (resume) => resume?.sections.find((s) => s.type === "text" && /summary|objective|profile/i.test(s.title))?.text;
    const fixes = result?.issues.filter((i) => i.severity === "fix") || [];
    const tips = result?.issues.filter((i) => i.severity === "tip") || [];

    return (
        <div className="tl-page">
            <header className="tl-top">
                <div>
                    <h1>Tailor a resume for a job</h1>
                    <p className="muted">Pick a saved resume and a job. You get what the job asks for, what your resume is missing, what to fix, and a one-page version built for that job. It only reorders and rewords what is true: skills you do not have are never added unless you say so.</p>
                </div>
                <span className="tl-links">
                    <Link to="/student/resumes" className="tl-link">My resumes</Link>
                    <Link to="/student/job-prep" className="tl-link">Prepare for a job</Link>
                </span>
            </header>

            {error && <p className="alert alert-error" role="alert">{error}</p>}

            <form className="tl-card tl-form" onSubmit={analyse}>
                {resumes.length === 0 ? (
                    <p>You have no saved resume yet. <Link to="/student/resumes">Upload your old resume</Link> first, then come back.</p>
                ) : (
                    <label>
                        Resume to start from
                        <select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                            {resumes.map((r) => <option key={r._id} value={r._id}>{r.title}{r.forJob ? ` (for ${r.forJob})` : ""}</option>)}
                        </select>
                    </label>
                )}

                <div className="tl-source" role="radiogroup" aria-label="Job source">
                    <label><input type="radio" name="tl-source" checked={source === "listing"} onChange={() => setSource("listing")} /> A job from the portal</label>
                    <label><input type="radio" name="tl-source" checked={source === "paste"} onChange={() => setSource("paste")} /> Paste a job description</label>
                </div>

                {source === "listing" ? (
                    <label>
                        Listing
                        <select value={internshipId} onChange={(e) => setInternshipId(e.target.value)}>
                            <option value="">Choose a listing</option>
                            {listings.map((l) => <option key={l._id} value={l._id}>{l.title} · {l.companyName}</option>)}
                        </select>
                    </label>
                ) : (
                    <>
                        <div className="tl-row">
                            <label>Job title (optional)<input value={jobTitle} maxLength={80} placeholder="Graduate Engineer Trainee" onChange={(e) => setJobTitle(e.target.value)} /></label>
                            <label>Company (optional)<input value={company} maxLength={80} placeholder="Tata Power" onChange={(e) => setCompany(e.target.value)} /></label>
                        </div>
                        <label>
                            Job description
                            <span className="tl-hint">Paste the full text: responsibilities and requirements. Lines under &quot;Good to have&quot; or &quot;Preferred&quot; count as nice-to-have.</span>
                            <textarea rows={8} value={jobText} maxLength={20000} onChange={(e) => setJobText(e.target.value)} />
                            <span className="tl-hint">{jobText.trim().length < MIN_JOB_TEXT ? `At least ${MIN_JOB_TEXT} characters` : `${jobText.length} characters`}</span>
                        </label>
                    </>
                )}
                <button type="submit" className="tl-primary" disabled={!canRun || Boolean(busy)}>{busy === "analyse" ? "Analysing..." : "Compare and tailor"}</button>
            </form>

            {result && groups && (
                <>
                    <section className="tl-card tl-score" aria-label="Match score">
                        <div>
                            <h2>{result.job.title || "This job"}{result.job.company ? ` at ${result.job.company}` : ""}</h2>
                            <p className="muted">How much of what the job asks for (skills and topics) your resume shows, with must-haves counting more.</p>
                        </div>
                        <div className="tl-meter" role="img" aria-label={`Match ${result.coverageBefore ?? 0} percent now`}>
                            <span className="tl-meter__num">{result.coverageBefore ?? 0}%</span>
                            <span className="muted small">now</span>
                            {confirmed.length > 0 && (
                                <>
                                    <span className="tl-arrow">→</span>
                                    <span className="tl-meter__num tl-meter__num--after">{result.coverageAfter ?? 0}%</span>
                                    <span className="muted small">with your {confirmed.length} added</span>
                                </>
                            )}
                        </div>
                    </section>

                    <div className="tl-columns">
                        <section className="tl-card">
                            <h2>What the job asks for</h2>
                            {groups.must.length === 0 && groups.nice.length === 0 && (
                                <p className="muted">No specific skills were recognised in this text. Paste more of the description.</p>
                            )}
                            {groups.must.length > 0 && (<><h3>Must have</h3><ul className="tl-terms">{groups.must.map((t) => <Term key={t.key} term={t} checked={confirmed.includes(t.key)} onToggle={() => toggle(t.key)} />)}</ul></>)}
                            {groups.nice.length > 0 && (<><h3>Nice to have</h3><ul className="tl-terms">{groups.nice.map((t) => <Term key={t.key} term={t} checked={confirmed.includes(t.key)} onToggle={() => toggle(t.key)} />)}</ul></>)}
                            {groups.keywords.length > 0 && (
                                <p className="tl-keywords"><strong>Words the job repeats:</strong> {groups.keywords.map((k) => (
                                    <span key={k.key} className={k.status === "found" ? "is-found" : "is-missing"}>{k.label}</span>
                                ))}<span className="muted small"> (green = already on your resume)</span></p>
                            )}
                            <p className="tl-honest">Tick a box only if it is true. If you cannot talk about it in an interview, leave it out and learn it first.</p>
                        </section>

                        <section className="tl-card">
                            <h2>Fix on your resume</h2>
                            {fixes.length === 0 && tips.length === 0 && <p className="muted">No problems found.</p>}
                            {fixes.length > 0 && (<><h3>Should fix ({fixes.length})</h3><ul className="tl-issues">{fixes.map((i, k) => <li key={k}><strong>{i.where}</strong> {i.message}</li>)}</ul></>)}
                            {tips.length > 0 && (
                                <details>
                                    <summary>Suggestions ({tips.length})</summary>
                                    <ul className="tl-issues">{tips.map((i, k) => <li key={k}><strong>{i.where}</strong> {i.message}</li>)}</ul>
                                </details>
                            )}
                        </section>
                    </div>

                    {result.projectIdeas?.length > 0 && (
                        <section className="tl-card tl-ideas" aria-label="Projects to build">
                            <h2>Projects that would close your gaps</h2>
                            <p className="muted">Your resume does not show some things this job asks for. Building one of these gives you real, honest points to add. Open-source references are there to learn from: understand them and write your own, do not copy.</p>
                            {result.projectIdeas.map((p) => (
                                <details key={p.id} className="tl-idea">
                                    <summary>
                                        <strong>{p.title}</strong>
                                        <span className="tl-idea__meta">{p.level} · about {p.time}</span>
                                        <span className="tl-idea__closes">Closes: {p.closes.map((c) => c.label).join(", ")}</span>
                                    </summary>
                                    <p>{p.summary}</p>
                                    <h3>How to build it</h3>
                                    <ol>{p.steps.map((st, i) => <li key={i}>{st}</li>)}</ol>
                                    <h3>What to have at the end</h3>
                                    <ul>{p.deliver.map((d, i) => <li key={i}>{d}</li>)}</ul>
                                    <h3>Resume points to write afterwards</h3>
                                    <p className="tl-hint">Fill the [brackets] with your real numbers. Only add them once you have actually built and measured it.</p>
                                    <ul>{p.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
                                    <h3>Questions an interviewer may ask</h3>
                                    <ul>{p.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
                                    <h3>References on GitHub</h3>
                                    {p.references.length > 0 ? (
                                        <ul className="tl-refs">
                                            {p.references.map((r) => (
                                                <li key={r.name}>
                                                    <a href={r.url} target="_blank" rel="noopener noreferrer">{r.name}</a>
                                                    <span className="tl-hint"> ★{r.stars} · licence {r.license} · checked {r.checked}</span>
                                                    <span className="tl-refs__why">{r.why}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : <p className="tl-hint">{p.refNote || "No reference recommended."}</p>}
                                </details>
                            ))}
                        </section>
                    )}

                    <section className="tl-card tl-result">
                        <h2>The tailored resume</h2>
                        <p className="muted">It stays on one page. If the job needs it, the least relevant points are left out of the download, and your original is never changed.</p>
                        <h3>What changes</h3>
                        <ul className="tl-changes">{result.changes.map((c, i) => <li key={i}>{c}</li>)}</ul>
                        <div className="tl-compare">
                            <div>
                                <h3>Summary before</h3>
                                <p>{summaryOf(result.tailored) === undefined ? "No summary." : "Your current summary is replaced on the new copy."}</p>
                            </div>
                            <div>
                                <h3>Summary for this job</h3>
                                <p className="tl-summary">{(useAi && aiSummary ? aiSummary.text : (summaryOf(result.tailored) || "")).replace(/\*\*/g, "")}</p>
                                {aiOn && (
                                    <div className="tl-ai">
                                        <button type="button" className="tl-secondary" disabled={aiBusy || Boolean(busy)} onClick={askAi}>
                                            {aiBusy ? "Writing..." : aiSummary ? "✨ Write another with AI" : "✨ Write this summary with AI"}
                                        </button>
                                        {aiSummary && (
                                            <label className="tl-confirm">
                                                <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} />
                                                Use the AI summary in my new resume
                                            </label>
                                        )}
                                        {aiSummary && <span className="tl-hint">Written by AI ({aiSummary.model}) from your own resume only, and checked so it names no skill you have not shown or confirmed. Read it before you use it.</span>}
                                        {aiError && <span className="tl-ai__err" role="alert">{aiError}</span>}
                                    </div>
                                )}
                            </div>
                        </div>
                        <button type="button" className="tl-primary" disabled={Boolean(busy)} onClick={create}>
                            {busy === "create" ? "Saving..." : "Create this resume and open it"}
                        </button>
                        <p className="muted small">It opens in the resume editor as a new version, with a live preview and PDF, LaTeX and Overleaf downloads. Fix the items on the left there if you like.</p>
                    </section>
                </>
            )}
        </div>
    );
};

export default TailorResume;
