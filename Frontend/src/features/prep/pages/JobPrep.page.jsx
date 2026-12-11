import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getAllInternship } from "../../internship/services/internship.api";
import { getPrepCatalogAPI, jobMatchAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import StudyList from "../components/StudyList";
import "../job.scss";

const MIN_JOB_TEXT = 80;

const Chips = ({ items, tone }) => (
    <ul className={`job-chips job-chips--${tone}`}>
        {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
);

const JobPrep = () => {
    const [searchParams] = useSearchParams();
    const [source, setSource] = useState(searchParams.get("internship") ? "listing" : "paste");
    const [listings, setListings] = useState([]);
    const [internshipId, setInternshipId] = useState(searchParams.get("internship") || "");
    const [jobText, setJobText] = useState("");
    const [resume, setResume] = useState(null);
    const [catalog, setCatalog] = useState({ companies: [], studyByTopic: {} });
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        getAllInternship().then((res) => setListings(res.data || [])).catch(() => {});
        getPrepCatalogAPI().then(setCatalog).catch(() => {});
    }, []);

    const canAnalyse = source === "listing" ? Boolean(internshipId) : jobText.trim().length >= MIN_JOB_TEXT;

    const handleAnalyse = async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        setResult(null);
        try {
            const data = await jobMatchAPI({
                internshipId: source === "listing" ? internshipId : "",
                jobText: source === "paste" ? jobText : "",
                resume,
            });
            setResult(data);
        } catch (err) {
            setError(getErrorMessage(err, "Could not analyse this job"));
        } finally {
            setBusy(false);
        }
    };

    const companyName = result?.company && catalog.companies.find((c) => c.slug === result.company)?.name;
    const skills = result?.skills;
    const skillPercent = skills?.job.length ? Math.round((skills.matched.length / skills.job.length) * 100) : null;
    const keywordPercent = result?.keywords?.job.length ? Math.round((result.keywords.present.length / result.keywords.job.length) * 100) : null;

    return (
        <main className="job-page">
            <header className="job-header">
                <div>
                    <h1>Prepare for a job</h1>
                    <p className="muted">
                        Pick a listing or paste any job description. You'll see which skills you match, what your resume is missing and which topics to practise.
                    </p>
                </div>
                <span className="job-links">
                    <Link to={internshipId ? `/student/resumes/tailor?listing=${internshipId}` : "/student/resumes/tailor"} className="job-link">Tailor my resume for this job</Link>
                    <Link to={internshipId ? `/student/plans?listing=${internshipId}` : "/student/plans"} className="job-link">Make a day-by-day plan</Link>
                    <Link to="/student/resumes" className="job-link">Resume builder</Link>
                    <Link to="/student/prep" className="job-link">Back to practice</Link>
                </span>
            </header>

            <form className="job-card job-form" onSubmit={handleAnalyse}>
                <div className="job-source" role="radiogroup" aria-label="Job source">
                    <label><input type="radio" name="source" checked={source === "paste"} onChange={() => setSource("paste")} /> Paste a job description</label>
                    <label><input type="radio" name="source" checked={source === "listing"} onChange={() => setSource("listing")} /> Use a portal listing</label>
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
                    <label>
                        Job description
                        <span className="job-hint">Copy the full text from LinkedIn, the company site or the placement cell mail. The more detail, the better.</span>
                        <textarea rows={8} value={jobText} maxLength={20000} onChange={(e) => setJobText(e.target.value)} />
                        <span className="job-hint">{jobText.trim().length < MIN_JOB_TEXT ? `At least ${MIN_JOB_TEXT} characters` : `${jobText.length} characters`}</span>
                    </label>
                )}

                <label>
                    Your resume (optional)
                    <span className="job-hint">PDF, Word (.docx) or text, up to 5 MB. It is only read for this check and never saved. Without it, your profile skills are used.</span>
                    <input type="file" accept=".pdf,.docx,.txt" onChange={(e) => setResume(e.target.files?.[0] || null)} />
                </label>

                <button type="submit" className="job-primary" disabled={!canAnalyse || busy}>
                    {busy ? "Analysing..." : "Analyse this job"}
                </button>
            </form>

            {error && <p className="alert alert--error">{error}</p>}

            {result && (
                <section className="job-report" aria-label="Job analysis">
                    {(result.job.title || result.job.company) && (
                        <h2>{result.job.title}{result.job.company ? ` · ${result.job.company}` : ""}</h2>
                    )}

                    <div className="job-summary">
                        {result.eligibility && (
                            <div className={`job-stat ${result.eligibility.eligible ? "is-good" : "is-bad"}`}>
                                <span>{result.eligibility.eligible ? "Eligible" : "Not eligible"}</span>
                                <small>{result.eligibility.score}% portal match</small>
                            </div>
                        )}
                        <div className="job-stat">
                            <span>{skillPercent === null ? "No listed skills" : `${skillPercent}%`}</span>
                            <small>{skillPercent === null ? "The description names no skills we recognise" : `skills matched (${skills.matched.length} of ${skills.job.length})`}</small>
                        </div>
                        {keywordPercent !== null && (
                            <div className="job-stat">
                                <span>{keywordPercent}%</span>
                                <small>of the job's key words appear in your resume</small>
                            </div>
                        )}
                        <div className="job-stat">
                            <span>{result.topics.length}</span>
                            <small>topics to practise</small>
                        </div>
                    </div>
                    {!result.resume.used && <p className="muted small">No resume uploaded, so this compares the job with your profile skills only. Upload your resume to check its wording too.</p>}
                    {result.eligibility?.reasons?.length > 0 && (
                        <ul className="job-reasons">{result.eligibility.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                    )}

                    <div className="job-grid">
                        <article className="job-card">
                            <h3>Skills</h3>
                            {skills.matched.length > 0 && <><p className="job-label">You have</p><Chips items={skills.matched} tone="good" /></>}
                            {skills.missing.length > 0 && <><p className="job-label">Missing</p><Chips items={skills.missing} tone="bad" /></>}
                            {skills.profileNotResume.length > 0 && <><p className="job-label">On your profile but not in your resume</p><Chips items={skills.profileNotResume} tone="warn" /></>}
                            {skills.job.length === 0 && <p className="muted small">Use the topics and key words below instead.</p>}
                        </article>

                        {result.keywords && (
                            <article className="job-card">
                                <h3>Key words in the job</h3>
                                <p className="muted small">Words the description repeats. Screening software often looks for them.</p>
                                {result.keywords.present.length > 0 && <><p className="job-label">In your resume</p><Chips items={result.keywords.present} tone="good" /></>}
                                {result.keywords.missing.length > 0 && <><p className="job-label">Not in your resume</p><Chips items={result.keywords.missing} tone="bad" /></>}
                                {result.keywords.job.length === 0 && <p className="muted small">The description is too short to pick out repeated words.</p>}
                            </article>
                        )}
                    </div>

                    <article className="job-card">
                        <h3>Topics to practise for this job</h3>
                        {result.topics.length === 0 && <p className="muted small">No practice topics were recognised in this description.</p>}
                        <ul className="job-topics">
                            {result.topics.map((t) => {
                                const params = new URLSearchParams({ track: t.track, topic: t.topic });
                                if (result.company) params.set("company", result.company);
                                return (
                                    <li key={t.topic}>
                                        <div className="job-topic__head">
                                            <div>
                                                <strong>{t.topic}</strong>
                                                <p className="muted small">Mentioned: {t.terms.join(", ")}</p>
                                            </div>
                                            <span className={`job-practice ${t.practice.average === null ? "is-none" : t.practice.average >= 70 ? "is-good" : "is-mid"}`}>
                                                {t.practice.average === null ? "Not practised yet" : `Your average ${t.practice.average}% (${t.practice.questions} question${t.practice.questions === 1 ? "" : "s"})`}
                                            </span>
                                            <Link className="job-secondary" to={`/student/prep?${params}`}>Practise</Link>
                                        </div>
                                        <StudyList topic={t.topic} resources={catalog.studyByTopic?.[t.topic]} />
                                    </li>
                                );
                            })}
                        </ul>
                        {companyName && (
                            <p className="job-company">
                                This job is at {companyName}. Practise <Link to={`/student/prep?track=hr&company=${result.company}`}>Why {companyName}?</Link> and the {companyName} questions, then run a mock interview.
                            </p>
                        )}
                    </article>

                    {(result.tips.length > 0 || result.bullets.length > 0) && (
                        <article className="job-card">
                            <h3>Improve your resume for this job</h3>
                            <ul className="job-tips">{result.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
                            {result.bullets.length > 0 && (
                                <>
                                    <p className="job-label">Bullet templates for skills you already have</p>
                                    <ul className="job-bullets">{result.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                                </>
                            )}
                            <p className="muted small">Only add what is true. Interviewers ask about every line on your resume.</p>
                        </article>
                    )}
                </section>
            )}
        </main>
    );
};

export default JobPrep;
