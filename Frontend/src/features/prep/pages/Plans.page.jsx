import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { getAllInternship } from "../../internship/services/internship.api";
import { listResumesAPI, listPlansAPI, createPlanAPI, deletePlanAPI, getPrepCatalogAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import { localDate } from "../localDate";
import "../plan.scss";

const MIN_JOB_TEXT = 80;
const MAX_TOPICS = 6;

const Plans = () => {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const [plans, setPlans] = useState([]);
    const [listings, setListings] = useState([]);
    const [resumes, setResumes] = useState([]);
    const [source, setSource] = useState(params.get("listing") ? "listing" : "paste");
    const [internshipId, setInternshipId] = useState(params.get("listing") || "");
    const [jobText, setJobText] = useState("");
    const [jobTitle, setJobTitle] = useState("");
    const [company, setCompany] = useState("");
    const [targetDate, setTargetDate] = useState(localDate(14));
    const [hoursPerDay, setHoursPerDay] = useState(2);
    const [aptitude, setAptitude] = useState(false);
    const [hr, setHr] = useState(true);
    const [resumeId, setResumeId] = useState("");
    const [topicList, setTopicList] = useState([]);
    const [topics, setTopics] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        getPrepCatalogAPI().then((c) => setTopicList([...(c.topicsByTrack?.core || []), ...(c.topicsByTrack?.tech || [])])).catch(() => {});
        listPlansAPI().then(setPlans).catch((e) => setError(getErrorMessage(e, "Could not load your plans")));
        getAllInternship().then((res) => setListings(res.data || [])).catch(() => {});
        listResumesAPI().then((list) => { setResumes(list); setResumeId(list[0]?._id || ""); }).catch(() => {});
    }, []);

    const canMake = (source === "listing" ? Boolean(internshipId) : jobText.trim().length >= MIN_JOB_TEXT) && Boolean(targetDate);

    const submit = async (e) => {
        e.preventDefault();
        if (!canMake) return;
        setBusy(true); setError("");
        try {
            const plan = await createPlanAPI({
                internshipId: source === "listing" ? internshipId : "",
                jobText: source === "paste" ? jobText : "", jobTitle, company,
                targetDate, hoursPerDay, resumeId, topics, rounds: { aptitude, hr }, today: localDate(),
            });
            navigate(`/student/plans/${plan._id}`);
        } catch (err) {
            setError(getErrorMessage(err, "Could not make the plan"));
            setBusy(false);
        }
    };

    const remove = async (id) => {
        if (!window.confirm("Delete this plan and its ticks?")) return;
        try { await deletePlanAPI(id); setPlans((list) => list.filter((p) => p._id !== id)); }
        catch (err) { setError(getErrorMessage(err, "Could not delete")); }
    };

    return (
        <div className="pl-page">
            <header className="pl-top">
                <div>
                    <h1>Job plans</h1>
                    <p className="muted">Pick a job and the day of your test or interview. You get a checklist of what the job needs, a day-by-day plan, key dates, a readiness score and the questions to expect.</p>
                </div>
                <span className="pl-links">
                    <Link to="/student/job-prep" className="pl-link">Prepare for a job</Link>
                    <Link to="/student/company-research" className="pl-link">Company research</Link>
                    <Link to="/student/resumes/tailor" className="pl-link">Tailor a resume</Link>
                </span>
            </header>
            {error && <p className="alert alert-error" role="alert">{error}</p>}

            {plans.length > 0 && (
                <section className="pl-card" aria-label="My plans">
                    <h2>My plans</h2>
                    <ul className="pl-list">
                        {plans.map((p) => (
                            <li key={p._id}>
                                <Link to={`/student/plans/${p._id}`} className="pl-list__main">
                                    <strong>{p.title || "Job plan"}{p.company ? ` at ${p.company}` : ""}</strong>
                                    <span className="muted small">Target {p.targetDate} · {p.done} of {p.total} tasks done</span>
                                </Link>
                                <button type="button" className="pl-x" onClick={() => remove(p._id)} aria-label="Delete plan">✕</button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <form className="pl-card pl-form" onSubmit={submit}>
                <h2>Make a new plan</h2>
                <div className="pl-source" role="radiogroup" aria-label="Job source">
                    <label><input type="radio" name="pl-source" checked={source === "listing"} onChange={() => setSource("listing")} /> A job from the portal</label>
                    <label><input type="radio" name="pl-source" checked={source === "paste"} onChange={() => setSource("paste")} /> Paste a job description</label>
                </div>
                {source === "listing" ? (
                    <label>Listing
                        <select value={internshipId} onChange={(e) => setInternshipId(e.target.value)}>
                            <option value="">Choose a listing</option>
                            {listings.map((l) => <option key={l._id} value={l._id}>{l.title} · {l.companyName}</option>)}
                        </select>
                    </label>
                ) : (
                    <>
                        <div className="pl-row">
                            <label>Job title (optional)<input value={jobTitle} maxLength={120} onChange={(e) => setJobTitle(e.target.value)} placeholder="Graduate Engineer Trainee" /></label>
                            <label>Company (optional)<input value={company} maxLength={120} onChange={(e) => setCompany(e.target.value)} placeholder="Tata Power" /></label>
                        </div>
                        <label>Job description
                            <span className="pl-hint">Paste the full text. Put each requirement on its own line, and lines under &quot;Good to have&quot; count as nice-to-have.</span>
                            <textarea rows={7} value={jobText} maxLength={20000} onChange={(e) => setJobText(e.target.value)} />
                            <span className="pl-hint">{jobText.trim().length < MIN_JOB_TEXT ? `At least ${MIN_JOB_TEXT} characters` : `${jobText.length} characters`}</span>
                        </label>
                    </>
                )}
                <div className="pl-row">
                    <label>Date of your test or interview
                        <input type="date" value={targetDate} min={localDate()} max={localDate(120)} onChange={(e) => setTargetDate(e.target.value)} />
                    </label>
                    <label>Time you can study each day
                        <select value={hoursPerDay} onChange={(e) => setHoursPerDay(Number(e.target.value))}>
                            <option value={1}>1 hour</option><option value={2}>2 hours</option><option value={3}>3 hours</option><option value={4}>4 hours</option>
                        </select>
                    </label>
                </div>
                {topicList.length > 0 && (
                    <fieldset className="pl-rounds">
                        <legend>Topics (optional, up to {MAX_TOPICS})</legend>
                        <span className="pl-hint">We pick topics from the job text. Choose yours if the text has few clear keywords, or to add one we missed.</span>
                        {topicList.map((t) => (
                            <label key={t}>
                                <input type="checkbox" checked={topics.includes(t)} disabled={!topics.includes(t) && topics.length >= MAX_TOPICS}
                                    onChange={(e) => setTopics(e.target.checked ? [...topics, t] : topics.filter((x) => x !== t))} /> {t}
                            </label>
                        ))}
                    </fieldset>
                )}
                <fieldset className="pl-rounds">
                    <legend>Which rounds does the selection have?</legend>
                    <label><input type="checkbox" checked={aptitude} onChange={(e) => setAptitude(e.target.checked)} /> Aptitude test</label>
                    <label><input type="checkbox" checked disabled /> Technical interview</label>
                    <label><input type="checkbox" checked={hr} onChange={(e) => setHr(e.target.checked)} /> HR interview</label>
                </fieldset>
                <label>Resume to use
                    <select value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
                        <option value="">None (use my profile skills only)</option>
                        {resumes.map((r) => <option key={r._id} value={r._id}>{r.title}</option>)}
                    </select>
                    <span className="pl-hint">With a resume you also get resume fixes, a project suggestion and questions about your own projects.</span>
                </label>
                <button type="submit" className="pl-primary" disabled={!canMake || busy}>{busy ? "Making your plan..." : "Make my plan"}</button>
            </form>
        </div>
    );
};

export default Plans;
