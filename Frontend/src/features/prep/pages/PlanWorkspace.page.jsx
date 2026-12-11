import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getPlanAPI, updatePlanAPI, toggleTaskAPI, deletePlanAPI, getResumeAPI } from "../services/prep.api";
import { PROMPTS } from "../promptBuilder";
import { getErrorMessage } from "../../services/api";
import { localDate } from "../localDate";
import "../plan.scss";

const TYPE_LABEL = {
    revise: "Revise", practise: "Practise", voice: "Voice", review: "Redo", aptitude: "Aptitude", mock: "Mock",
    resume: "Resume", project: "Project", projectQs: "Projects", stories: "Stories", hr: "HR", final: "Final",
};
const SHOW = { found: "On your resume", profile: "In your profile only", missing: "Not shown yet" };

const niceDate = (s) => new Date(`${s}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const daysLeft = (s) => Math.round((new Date(`${s}T00:00:00`) - new Date(`${localDate()}T00:00:00`)) / 864e5);

const Ring = ({ score, label }) => (
    <div className="pw-ring" role="img" aria-label={`Readiness ${score} out of 100, ${label}`}
        style={{ background: `conic-gradient(#2453a6 ${score * 3.6}deg, #e2e8f0 0)` }}>
        <div><strong>{score}</strong><span>{label}</span></div>
    </div>
);

const PlanWorkspace = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [plan, setPlan] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [tab, setTab] = useState("plan");
    const [newDate, setNewDate] = useState({ label: "", date: "" });
    const [resume, setResume] = useState(null);
    const [promptKey, setPromptKey] = useState("mock");
    const [copied, setCopied] = useState(false);
    const resumeId = plan?.resumeId;

    useEffect(() => {
        getPlanAPI(id).then(setPlan).catch((e) => setError(getErrorMessage(e, "Could not open this plan")));
    }, [id]);

    useEffect(() => {
        if (resumeId) getResumeAPI(resumeId).then(setResume).catch(() => setResume(null));
    }, [resumeId]);

    const run = async (fn) => {
        setBusy(true); setError("");
        try { setPlan(await fn()); } catch (e) { setError(getErrorMessage(e, "Something went wrong")); }
        setBusy(false);
    };

    const today = localDate();
    const byDay = useMemo(() => {
        const map = new Map();
        (plan?.tasks || []).forEach((t) => { if (!map.has(t.day)) map.set(t.day, { date: t.date, tasks: [] }); map.get(t.day).tasks.push(t); });
        return [...map.entries()].sort((a, b) => a[0] - b[0]);
    }, [plan]);

    if (error && !plan) return <div className="pl-page"><p className="alert alert-error" role="alert">{error}</p><Link to="/student/plans" className="pl-link">Back to plans</Link></div>;
    if (!plan) return <div className="pl-page"><p className="muted">Loading your plan...</p></div>;

    const toggleConfident = (topic) => {
        const next = plan.confidentTopics.includes(topic) ? plan.confidentTopics.filter((t) => t !== topic) : [...plan.confidentTopics, topic];
        run(() => updatePlanAPI(id, { confidentTopics: next, today }));
    };
    const addDate = (e) => {
        e.preventDefault();
        const custom = plan.keyDates.filter((d) => d.custom).map(({ label, date }) => ({ label, date }));
        run(() => updatePlanAPI(id, { customDates: [...custom, newDate] })).then(() => setNewDate({ label: "", date: "" }));
    };
    const removeDate = (d) => {
        const custom = plan.keyDates.filter((x) => x.custom && !(x.label === d.label && x.date === d.date)).map(({ label, date }) => ({ label, date }));
        run(() => updatePlanAPI(id, { customDates: custom }));
    };
    const remove = async () => {
        if (!window.confirm("Delete this plan?")) return;
        try { await deletePlanAPI(id); navigate("/student/plans"); } catch (e) { setError(getErrorMessage(e, "Could not delete")); }
    };

    const left = daysLeft(plan.targetDate);
    const done = plan.tasks.filter((t) => t.done).length;
    const q = plan.expectedQuestions;
    const topicsSorted = [...plan.topicStats].sort((a, b) => (a.average ?? -1) - (b.average ?? -1));

    return (
        <div className="pl-page">
            <header className="pl-top">
                <div>
                    <h1>{plan.title || "Job plan"}{plan.company ? ` at ${plan.company}` : ""}</h1>
                    <p className="muted">
                        {left > 0 ? `${left} day${left === 1 ? "" : "s"} to go` : left === 0 ? "Today is the day" : "The date has passed"} · target {niceDate(plan.targetDate)} · {plan.hoursPerDay} hour{plan.hoursPerDay === 1 ? "" : "s"} a day
                        {plan.crash && " · short on time, so this is a crash plan"}
                    </p>
                </div>
                <span className="pl-links">
                    <Link to="/student/plans" className="pl-link">All plans</Link>
                    <button type="button" className="pl-ghost" onClick={remove}>Delete plan</button>
                </span>
            </header>
            {error && <p className="alert alert-error" role="alert">{error}</p>}

            <section className="pl-card pw-summary" aria-label="Readiness">
                <Ring score={plan.readiness.score} label={plan.readiness.label} />
                <div>
                    <h2>Readiness</h2>
                    <ul className="pw-parts">
                        {plan.readiness.parts.map((p) => (
                            <li key={p.key}>
                                <span>{p.label}</span>
                                <span className="pw-bar" aria-hidden="true"><i style={{ width: `${p.value}%` }} /></span>
                                <b>{p.value}%</b>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="pw-topics">
                    <h3>Topics for this job</h3>
                    <ul>
                        {topicsSorted.map((t) => (
                            <li key={t.topic}>
                                <label>
                                    <input type="checkbox" disabled={busy} checked={plan.confidentTopics.includes(t.topic)} onChange={() => toggleConfident(t.topic)} />
                                    <span>{t.topic}</span>
                                </label>
                                <span className="muted small">{t.questions ? `${t.average}% over ${t.questions} questions` : "not tried"}</span>
                            </li>
                        ))}
                    </ul>
                    <p className="pl-hint">Tick a topic you are already confident in. It gets much less time in the plan.</p>
                </div>
            </section>

            <div className="pw-tabs" role="tablist">
                {[["plan", "Day-by-day plan"], ["checklist", "Job checklist"], ["dates", "Key dates"], ["questions", "Questions to expect"], ["claude", "Ask Claude"]].map(([key, label]) => (
                    <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "is-on" : ""} onClick={() => setTab(key)}>{label}</button>
                ))}
            </div>

            {tab === "plan" && (
                <section className="pl-card" aria-label="Day-by-day plan">
                    <div className="pw-planbar">
                        <h2>{done} of {plan.tasks.length} tasks done</h2>
                        <span className="pw-actions">
                            <label className="pw-hours">Hours a day
                                <select value={plan.hoursPerDay} disabled={busy} onChange={(e) => run(() => updatePlanAPI(id, { hoursPerDay: Number(e.target.value), today }))}>
                                    {[1, 2, 3, 4].map((h) => <option key={h} value={h}>{h}</option>)}
                                </select>
                            </label>
                            <button type="button" className="pl-secondary" disabled={busy} onClick={() => run(() => updatePlanAPI(id, { replan: true, today }))}>Re-plan from today</button>
                        </span>
                    </div>
                    <p className="pl-hint">Re-plan after you practise: topics you have improved get less time, weak ones get more. Tasks you ticked stay ticked.</p>
                    {plan.skipped > 0 && <p className="pw-warn">With this much time, {plan.skipped} smaller task{plan.skipped === 1 ? "" : "s"} did not fit. Increase hours a day or choose a later date to include them.</p>}
                    <ol className="pw-days">
                        {byDay.map(([day, d]) => {
                            const isToday = d.date === today;
                            const minutes = d.tasks.reduce((n, t) => n + t.minutes, 0);
                            return (
                                <li key={day} className={`pw-day${isToday ? " is-today" : ""}${d.date < today ? " is-past" : ""}`}>
                                    <h3>Day {day + 1} · {niceDate(d.date)}{isToday && <em>Today</em>} <span className="muted small">about {Math.round(minutes / 6) / 10} h</span></h3>
                                    <ul>
                                        {d.tasks.map((t) => (
                                            <li key={t.id} className={t.done ? "is-done" : ""}>
                                                <input type="checkbox" checked={t.done} disabled={busy} aria-label={`Done: ${t.title}`} onChange={(e) => run(() => toggleTaskAPI(id, t.id, e.target.checked))} />
                                                <div>
                                                    <span className={`pw-tag pw-tag--${t.type}`}>{TYPE_LABEL[t.type] || t.type}</span>
                                                    {t.link ? <Link to={t.link} className="pw-task">{t.title}</Link> : <span className="pw-task">{t.title}</span>}
                                                    <span className="muted small"> {t.minutes} min</span>
                                                    <p className="muted small">{t.detail}</p>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            );
                        })}
                    </ol>
                </section>
            )}

            {tab === "checklist" && (
                <section className="pl-card" aria-label="Job checklist">
                    <h2>What this job asks for</h2>
                    <p className="pl-hint">Taken from the job text and checked against your resume{plan.resumeTitle ? ` "${plan.resumeTitle}"` : ""}. Tick &quot;I can talk about this&quot; for things you really know. Nothing here is added to your resume.</p>
                    <ul className="pw-terms">
                        {plan.terms.map((t) => (
                            <li key={t.key} className={`pw-term pw-term--${t.ready ? "found" : t.status}`}>
                                <div>
                                    <strong>{t.label}</strong>{t.must && <span className="pw-must">must have</span>}
                                    <span className="muted small"> {t.ready ? "You say you are ready" : SHOW[t.status]}{t.where?.length ? ` · ${t.where.join(", ")}` : ""}</span>
                                </div>
                                {t.status !== "found" && (
                                    <label className="small"><input type="checkbox" disabled={busy} checked={t.ready} onChange={(e) => run(() => updatePlanAPI(id, { termKey: t.key, ready: e.target.checked }))} /> I can talk about this</label>
                                )}
                            </li>
                        ))}
                    </ul>
                    <Link to={`/student/resumes/tailor${plan.internshipId ? `?listing=${plan.internshipId}` : ""}`} className="pl-link">Tailor my resume for this job</Link>
                </section>
            )}

            {tab === "dates" && (
                <section className="pl-card" aria-label="Key dates">
                    <h2>Key dates</h2>
                    <ul className="pw-dates">
                        {plan.keyDates.map((d, i) => (
                            <li key={`${d.label}${d.date}${i}`} className={d.date < today ? "is-past" : ""}>
                                <strong>{niceDate(d.date)}</strong><span>{d.label}</span>
                                <span className="muted small">{daysLeft(d.date) === 0 ? "today" : daysLeft(d.date) > 0 ? `in ${daysLeft(d.date)} days` : "passed"}</span>
                                {d.custom && <button type="button" className="pl-x" onClick={() => removeDate(d)} aria-label={`Remove ${d.label}`}>✕</button>}
                            </li>
                        ))}
                    </ul>
                    <form className="pw-adddate" onSubmit={addDate}>
                        <input placeholder="Add a date, e.g. Aptitude test" maxLength={80} value={newDate.label} onChange={(e) => setNewDate({ ...newDate, label: e.target.value })} aria-label="Label" />
                        <input type="date" value={newDate.date} onChange={(e) => setNewDate({ ...newDate, date: e.target.value })} aria-label="Date" />
                        <button type="submit" className="pl-secondary" disabled={busy || !newDate.label.trim() || !newDate.date}>Add</button>
                    </form>
                </section>
            )}

            {tab === "claude" && (() => {
                const chosen = PROMPTS.find((p) => p.key === promptKey);
                const text = chosen.build(plan, resume);
                const copy = async () => {
                    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); }
                    catch { setError("Could not copy. Select the text and copy it yourself."); }
                };
                return (
                    <section className="pl-card" aria-label="Ask Claude">
                        <h2>Copy a prompt for Claude</h2>
                        <p className="pl-hint">Pick what you want help with, copy the prompt, and paste it into Claude (or any chat AI). It already holds the job, your plan{resume ? " and your resume" : ""}. Nothing is sent from here. Your phone, email and links are left out.</p>
                        <div className="pw-prompts" role="radiogroup" aria-label="Prompt type">
                            {PROMPTS.map((p) => (
                                <label key={p.key} className={promptKey === p.key ? "is-on" : ""}>
                                    <input type="radio" name="pw-prompt" checked={promptKey === p.key} onChange={() => setPromptKey(p.key)} />
                                    <strong>{p.label}</strong><span className="muted small">{p.hint}</span>
                                </label>
                            ))}
                        </div>
                        {!resume && ["mock", "resume", "projects", "intro"].includes(promptKey) && <p className="pw-warn">This plan has no resume, so this prompt only has the job. Make a plan with a resume for better help.</p>}
                        <textarea className="pw-prompt-text" readOnly rows={12} value={text} aria-label="Prompt text" onFocus={(e) => e.target.select()} />
                        <div className="pw-actions">
                            <button type="button" className="pl-primary" onClick={copy}>{copied ? "Copied!" : "Copy prompt"}</button>
                            <span className="pl-hint">{text.length} characters. Your resume goes only where you paste it.</span>
                        </div>
                    </section>
                );
            })()}

            {tab === "questions" && (
                <section className="pl-card" aria-label="Questions to expect">
                    <h2>Questions to expect</h2>
                    {q.project.length > 0 && (
                        <>
                            <h3>About your own projects</h3>
                            <p className="pl-hint">Interviewers read your resume and ask about it. Practise these out loud.</p>
                            <ul className="pw-qs">{q.project.map((x, i) => <li key={i}><span>{x.text}</span><span className="muted small">{x.why}</span></li>)}</ul>
                        </>
                    )}
                    {q.requirements.length > 0 && (
                        <>
                            <h3>About what the job asks for</h3>
                            <ul className="pw-qs">{q.requirements.map((x, i) => <li key={i}><span>{x.text}</span><span className="muted small">{x.why}</span></li>)}</ul>
                        </>
                    )}
                    {q.bank.length > 0 && (
                        <>
                            <h3>Technical questions on the job&apos;s topics</h3>
                            <p className="pl-hint">Ones you have not tried come first. Open the topic to answer them and get feedback.</p>
                            <ul className="pw-qs">
                                {q.bank.map((x, i) => (
                                    <li key={i}>
                                        <span>{x.text}</span>
                                        <span className="muted small">{x.topic} · {x.difficulty}{x.tried ? " · tried" : ""} · <Link to={`/student/prep?track=${x.track}&topic=${encodeURIComponent(x.topic)}`}>Practise</Link></span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                    {!q.project.length && <p className="muted">Add a resume to this plan to get questions about your projects. Make a new plan and pick a resume.</p>}
                    <Link to="/student/prep?track=hr" className="pl-link">Practise HR questions</Link>
                </section>
            )}
        </div>
    );
};

export default PlanWorkspace;
