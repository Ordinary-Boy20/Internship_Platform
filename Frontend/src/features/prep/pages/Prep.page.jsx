import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getPrepCatalogAPI, getPrepQuestionsAPI, getPrepProgressAPI, listStoriesAPI } from "../services/prep.api";
import { getUserProfileAPI } from "../../profile/services/user.api";
import { getErrorMessage } from "../../services/api";
import QuestionWork from "../components/QuestionWork";
import { SET_SIZES, ORDERS, pickSet } from "../practiceSet";
import "../prep.scss";

const TRACK_LABEL = { core: "Core (electrical)", tech: "Tech (software)", hr: "HR and behavioural" };
const TRACKS = ["core", "tech", "hr"];

const Prep = () => {
    const [searchParams] = useSearchParams();
    const [catalog, setCatalog] = useState({ companies: [], topicsByTrack: { core: [], tech: [], hr: [] }, studyByTopic: {}, revisionByTopic: {} });
    const [progress, setProgress] = useState(null);
    const [stories, setStories] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [error, setError] = useState("");

    // What the student has chosen on the home screen
    const [track, setTrack] = useState("core");
    const [company, setCompany] = useState("");
    const [topic, setTopic] = useState("");
    const [count, setCount] = useState(10);
    const [order, setOrder] = useState("new");
    const [starting, setStarting] = useState(false);

    // view: "home" | "session" | "browse"
    const [view, setView] = useState("home");
    const [session, setSession] = useState(null);
    const [browse, setBrowse] = useState({ questions: [], selected: null });

    const loadProgress = () => getPrepProgressAPI().then(setProgress).catch(() => {});

    useEffect(() => {
        Promise.all([getPrepCatalogAPI(), getUserProfileAPI()])
            .then(([cat, me]) => {
                setCatalog(cat);
                const tracks = me.tracks?.length ? me.tracks : ["core"];
                // Links such as "Practise Protection" from the job page open here with ?track=&topic=&company=
                const linkTrack = searchParams.get("track");
                const linkTopic = searchParams.get("topic");
                const linkCompany = searchParams.get("company");
                const startTrack = cat.topicsByTrack[linkTrack] ? linkTrack : tracks[0];
                setTrack(startTrack);
                if (linkTopic && cat.topicsByTrack[startTrack]?.includes(linkTopic)) setTopic(linkTopic);
                if (linkCompany && cat.companies.some((c) => c.slug === linkCompany)) setCompany(linkCompany);
                setLoaded(true);
            })
            .catch((err) => setError(getErrorMessage(err, "Could not load the practice page")));
        listStoriesAPI().then(setStories).catch(() => {});
        loadProgress();
        // Read the link only once, when the page opens
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const cards = useMemo(() => (progress?.topicStats || []).filter((t) => t.track === track), [progress, track]);

    const chooseTrack = (t) => { setTrack(t); setTopic(""); };

    // The tried topic with the lowest average, or the first topic with questions if nothing has been tried
    const weakest = useMemo(() => {
        const all = progress?.topicStats || [];
        const tried = all.filter((t) => t.tried > 0 && t.average !== null).sort((a, b) => a.average - b.average);
        return tried[0] || all.find((t) => t.track === track && t.total > 0) || null;
    }, [progress, track]);

    const startSet = async (opts = {}) => {
        const useTrack = opts.track || track;
        const useTopic = opts.topic !== undefined ? opts.topic : topic;
        const useOrder = opts.order || order;
        setStarting(true);
        setError("");
        try {
            const questions = await getPrepQuestionsAPI({ track: useTrack, topic: useTopic, company });
            const picked = pickSet(questions, count, useOrder);
            if (picked.length === 0) { setError("No questions match this choice. Try another topic or company."); return; }
            setTrack(useTrack);
            setTopic(useTopic);
            setSession({ questions: picked, index: 0, scores: {}, label: useTopic || TRACK_LABEL[useTrack] });
            setView("session");
        } catch (err) {
            setError(getErrorMessage(err, "Could not load questions"));
        } finally {
            setStarting(false);
        }
    };

    const openBrowse = async () => {
        setError("");
        try {
            const questions = await getPrepQuestionsAPI({ track, topic, company });
            setBrowse({ questions, selected: null });
            setView("browse");
        } catch (err) {
            setError(getErrorMessage(err, "Could not load questions"));
        }
    };

    const backHome = () => { setView("home"); setSession(null); loadProgress(); };

    const onScored = (question, attempt) => {
        loadProgress();
        setSession((s) => (s ? { ...s, scores: { ...s.scores, [question._id]: attempt.score } } : s));
    };

    if (error && !loaded) return <main className="prep-page"><p className="alert alert--error">{error}</p></main>;

    // ---------------- Practice session: one question at a time ----------------
    if (view === "session" && session) {
        const total = session.questions.length;
        const finished = session.index >= total;
        const scored = Object.values(session.scores).filter((s) => s !== null && s !== undefined);
        if (finished) {
            const avg = scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : null;
            return (
                <main className="prep-page">
                    <section className="prep-card prep-done">
                        <h1>Set finished</h1>
                        <p>{Object.keys(session.scores).length} of {total} questions answered{avg !== null ? `, average score ${avg}%` : ""}.</p>
                        <ul className="prep-done__list">
                            {session.questions.map((q) => (
                                <li key={q._id}><span>{q.text}</span><b>{q._id in session.scores ? (session.scores[q._id] === null ? "Self-review" : `${session.scores[q._id]}%`) : "Skipped"}</b></li>
                            ))}
                        </ul>
                        <div className="prep-actions">
                            <button type="button" className="prep-submit" onClick={() => startSet({ order: "weak" })} disabled={starting}>Practise the weak ones again</button>
                            <button type="button" className="prep-secondary" onClick={backHome}>Back to practice</button>
                        </div>
                    </section>
                </main>
            );
        }
        const current = session.questions[session.index];
        const next = () => setSession((s) => ({ ...s, index: s.index + 1 }));
        const answered = current._id in session.scores;
        return (
            <main className="prep-page">
                <div className="prep-session-top">
                    <button type="button" className="prep-back" onClick={backHome}>← {session.label} · set of {total}</button>
                    <span className="muted small">Question {session.index + 1} of {total}</span>
                </div>
                <div className="prep-bar prep-bar--wide" aria-hidden="true"><span style={{ width: `${(session.index / total) * 100}%` }} /></div>
                <QuestionWork key={current._id} question={current} catalog={catalog} stories={stories} onScored={onScored}>
                    <button type="button" className={answered ? "prep-submit" : "prep-secondary"} onClick={next}>{answered ? (session.index + 1 === total ? "Finish set" : "Next question") : "Skip"}</button>
                </QuestionWork>
            </main>
        );
    }

    // ---------------- Browse all questions ----------------
    if (view === "browse") {
        const grouped = {};
        browse.questions.forEach((q) => { (grouped[q.topic] ||= []).push(q); });
        return (
            <main className="prep-page">
                <div className="prep-session-top">
                    <button type="button" className="prep-back" onClick={backHome}>← Back to practice</button>
                    <span className="muted small">{browse.questions.length} questions · {topic || TRACK_LABEL[track]}{company ? ` · ${catalog.companies.find((c) => c.slug === company)?.name}` : ""}</span>
                </div>
                <div className="prep-layout">
                    <aside className="prep-list">
                        {browse.questions.length === 0 && <p className="muted">No questions match these filters.</p>}
                        {Object.entries(grouped).map(([name, items]) => (
                            <div key={name} className="prep-group">
                                <h4>{name}</h4>
                                {items.map((q) => (
                                    <button key={q._id} type="button" className={`prep-question ${browse.selected?._id === q._id ? "is-active" : ""}`} onClick={() => setBrowse((b) => ({ ...b, selected: q }))}>
                                        {q.text}
                                        <span className="prep-difficulty">{q.own ? "yours" : q.difficulty}{q.best !== null && q.best !== undefined ? ` · ${q.best}%` : ""}</span>
                                    </button>
                                ))}
                            </div>
                        ))}
                    </aside>
                    {!browse.selected && <section className="prep-card"><p className="muted">Choose a question to start.</p></section>}
                    {browse.selected && <QuestionWork key={browse.selected._id} question={browse.selected} catalog={catalog} stories={stories} onScored={() => loadProgress()} />}
                </div>
            </main>
        );
    }

    // ---------------- Home ----------------
    const pct = progress && progress.totalQuestions ? Math.round((progress.triedQuestions / progress.totalQuestions) * 100) : 0;
    const needWork = (progress?.topicStats || []).filter((t) => t.tried > 0 && t.average !== null && t.average < 60).sort((a, b) => a.average - b.average).slice(0, 3);
    const untried = (progress?.topicStats || []).filter((t) => t.total > 0 && t.tried === 0 && t.track !== "hr").slice(0, 2);
    const selectedStat = cards.find((c) => c.topic === topic);
    const scopeLabel = topic || `All ${TRACK_LABEL[track]} topics`;

    return (
        <main className="prep-page">
            <header className="prep-header">
                <h1>Practice</h1>
                <nav className="prep-header__links" aria-label="More practice tools">
                    <Link to="/student/aptitude" className="prep-story-link">Aptitude tests</Link>
                    <Link to="/student/mock" className="prep-story-link">Mock interview</Link>
                    <Link to="/student/communication" className="prep-story-link">Daily communication</Link>
                    <Link to="/student/internships" className="prep-story-link">Internship tracker</Link>
                    <Link to="/student/stories" className="prep-story-link">Story bank</Link>
                    <Link to="/student/experiences" className="prep-story-link">Interview experiences</Link>
                    <Link to="/student/plans" className="prep-story-link">Job plans</Link>
                    <Link to="/student/job-prep" className="prep-story-link">Prepare for a job</Link>
                    <Link to="/student/resumes" className="prep-story-link">Resume builder</Link>
                </nav>
            </header>
            {error && <p className="alert alert--error" role="alert">{error}</p>}

            <section className="prep-card prep-board" aria-label="Your progress">
                <div className="prep-ring" role="img" aria-label={`${pct} percent of questions tried`} style={{ background: `conic-gradient(#2453a6 ${pct * 3.6}deg, #e2e8f0 0)` }}>
                    <div><b>{pct}%</b><span>tried</span></div>
                </div>
                <div className="prep-board__body">
                    <h2>Your progress</h2>
                    {progress && progress.totalAttempts > 0 ? (
                        <>
                            <p className="muted">
                                {progress.triedQuestions} of {progress.totalQuestions} questions tried · {progress.totalAttempts} answers
                                {progress.streak > 0 && ` · ${progress.streak}-day streak`}
                            </p>
                            <div className="prep-chips">
                                {needWork.map((t) => <span key={t.topic} className="prep-chip prep-chip--warn">Needs work: {t.topic} {t.average}%</span>)}
                                {needWork.length === 0 && untried.map((t) => <span key={t.topic} className="prep-chip">Not tried: {t.topic}</span>)}
                            </div>
                            {progress.speaking && (
                                <p className="muted small">Speaking: {progress.speaking.averageWpm} words/min, {progress.speaking.averageFillers} filler words per answer</p>
                            )}
                        </>
                    ) : (
                        <p className="muted">You have not answered anything yet. Pick a topic below and start a set of 10 questions.</p>
                    )}
                </div>
                {weakest && (
                    <div className="prep-board__cta">
                        <button type="button" className="prep-submit" disabled={starting} onClick={() => startSet({ track: weakest.track, topic: weakest.topic, order: "weak" })}>
                            {progress?.totalAttempts ? "Practise my weakest topic" : `Start with ${weakest.topic}`}
                        </button>
                        <span className="muted small">{weakest.topic} · {count} questions</span>
                    </div>
                )}
            </section>

            <section className="prep-card" aria-label="Choose what to practise">
                <div className="prep-choose__head">
                    <h2>Choose what to practise</h2>
                    <div className="prep-tabs" role="tablist" aria-label="Practice track">
                        {TRACKS.map((t) => (
                            <button key={t} type="button" role="tab" aria-selected={track === t} className={`prep-tab ${track === t ? "is-active" : ""}`} onClick={() => chooseTrack(t)}>
                                {TRACK_LABEL[t]}
                            </button>
                        ))}
                    </div>
                </div>
                {track !== "hr" && (
                    <div className="prep-company">
                        <span className="muted small">For a company:</span>
                        <button type="button" className={`prep-chip ${company === "" ? "is-on" : ""}`} onClick={() => setCompany("")}>Any</button>
                        {catalog.companies.map((c) => (
                            <button key={c.slug} type="button" className={`prep-chip ${company === c.slug ? "is-on" : ""}`} onClick={() => setCompany(c.slug)} title={c.focus}>{c.name}</button>
                        ))}
                        {company && <Link className="small" to={`/student/company/${company}`}>{catalog.companies.find((c) => c.slug === company)?.name} guide</Link>}
                    </div>
                )}
                <div className="prep-topics">
                    <button type="button" className={`prep-topic ${topic === "" ? "is-on" : ""}`} onClick={() => setTopic("")}>
                        <b>All topics</b>
                        <span className="muted small">A mixed set from this track</span>
                    </button>
                    {cards.map((t) => {
                        const share = t.total ? Math.round((t.tried / t.total) * 100) : 0;
                        const weak = t.average !== null && t.average < 60;
                        return (
                            <button key={t.topic} type="button" className={`prep-topic ${topic === t.topic ? "is-on" : ""}`} onClick={() => setTopic(t.topic)} disabled={t.total === 0}>
                                <b>{t.topic}</b>
                                <span className={`prep-bar${weak ? " prep-bar--weak" : ""}`} aria-hidden="true"><span style={{ width: `${share}%` }} /></span>
                                <span className="muted small">{t.tried === 0 ? `Not tried · ${t.total} questions` : `${t.tried} of ${t.total} tried${t.average !== null ? ` · ${t.average}%` : ""}`}</span>
                            </button>
                        );
                    })}
                </div>
            </section>

            <section className="prep-card prep-start" aria-label="Start a practice set">
                <div className="prep-start__head">
                    <h2>{scopeLabel}</h2>
                    {selectedStat && <span className="muted small">{selectedStat.total} questions in this topic</span>}
                </div>
                <div className="prep-options">
                    <div className="prep-option">
                        <span className="muted small">How many?</span>
                        {SET_SIZES.map((n) => <button key={n} type="button" className={`prep-chip ${count === n ? "is-on" : ""}`} onClick={() => setCount(n)}>{n}</button>)}
                        <button type="button" className={`prep-chip ${count === "all" ? "is-on" : ""}`} onClick={() => setCount("all")}>All</button>
                    </div>
                    <div className="prep-option">
                        <span className="muted small">Which ones?</span>
                        {ORDERS.map((o) => <button key={o.key} type="button" className={`prep-chip ${order === o.key ? "is-on" : ""}`} onClick={() => setOrder(o.key)}>{o.label}</button>)}
                    </div>
                </div>
                <div className="prep-actions">
                    <button type="button" className="prep-submit" disabled={starting} onClick={() => startSet()}>
                        {starting ? "Loading..." : `Start ${count === "all" ? "all questions" : `${count} questions`}`}
                    </button>
                    <button type="button" className="prep-secondary" onClick={openBrowse}>Browse all questions</button>
                </div>
            </section>
        </main>
    );
};

export default Prep;
