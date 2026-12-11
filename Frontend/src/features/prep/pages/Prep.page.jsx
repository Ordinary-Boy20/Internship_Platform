import { useCallback, useEffect, useMemo, useState } from "react";
import { getPrepCatalogAPI, getPrepQuestionsAPI, submitPrepAnswerAPI, getPrepAttemptsAPI, getPrepProgressAPI, listStoriesAPI } from "../services/prep.api";
import { updateUserProfileAPI, getUserProfileAPI } from "../../profile/services/user.api";
import { Link, useSearchParams } from "react-router-dom";
import { getErrorMessage } from "../../services/api";
import { useSpeechAnswer, paceHint } from "../hooks/useSpeechAnswer";
import StudyList from "../components/StudyList";
import StoryHints from "../components/StoryHints";
import "../prep.scss";

const TRACK_LABEL = { core: "Core (electrical)", tech: "Tech (software)", hr: "HR and behavioural" };
const TRACKS = ["core", "tech"];

const Prep = () => {
    const [catalog, setCatalog] = useState({ companies: [], topicsByTrack: { core: [], tech: [] }, studyByTopic: {} });
    const [revealedAnswer, setRevealedAnswer] = useState("");
    const [activeTrack, setActiveTrack] = useState("core");
    const [profile, setProfile] = useState({ tracks: ["core"], targetCompanies: [] });
    const [questions, setQuestions] = useState([]);
    const [topic, setTopic] = useState("");
    const [company, setCompany] = useState("");
    const [selected, setSelected] = useState(null);
    const [answer, setAnswer] = useState("");
    const [result, setResult] = useState(null);
    const [history, setHistory] = useState([]);
    const [stories, setStories] = useState([]);
    const [progress, setProgress] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [loaded, setLoaded] = useState(false);
    // Links such as "Practise Protection" from the job page open here with ?track=&topic=&company=
    const [searchParams] = useSearchParams();

    // Spoken words are appended to the answer box, so students can speak, then fix the text by hand
    const appendSpoken = useCallback((text) => {
        setAnswer((prev) => (prev.trim() ? `${prev.trimEnd()} ${text}` : text));
    }, []);
    const speech = useSpeechAnswer(appendSpoken);
    const { reset: resetSpeech } = speech;

    const loadProgress = () => getPrepProgressAPI().then(setProgress).catch(() => {});

    useEffect(() => {
        Promise.all([getPrepCatalogAPI(), getUserProfileAPI()])
            .then(([cat, me]) => {
                setCatalog(cat);
                const tracks = me.tracks?.length ? me.tracks : ["core"];
                setProfile({ tracks, targetCompanies: me.targetCompanies || [] });
                const linkTrack = searchParams.get("track");
                const linkTopic = searchParams.get("topic");
                const linkCompany = searchParams.get("company");
                const startTrack = cat.topicsByTrack[linkTrack] ? linkTrack : tracks[0];
                setActiveTrack(startTrack);
                if (linkTopic && cat.topicsByTrack[startTrack]?.includes(linkTopic)) setTopic(linkTopic);
                if (linkCompany && cat.companies.some((c) => c.slug === linkCompany)) setCompany(linkCompany);
                setLoaded(true);
            })
            .catch((err) => setError(getErrorMessage(err, "Could not load the prep page")));
        listStoriesAPI().then(setStories).catch(() => {});
        loadProgress();
        // Read the link only once, when the page opens
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switching track clears a topic that belongs to another track
    useEffect(() => {
        setTopic((current) => (catalog.topicsByTrack[activeTrack]?.includes(current) ? current : ""));
    }, [activeTrack, catalog]);

    useEffect(() => {
        getPrepQuestionsAPI({ track: activeTrack, topic, company })
            .then((data) => {
                setQuestions(data);
                setSelected((current) => (data.some((q) => q._id === current?._id) ? current : null));
            })
            .catch((err) => setError(getErrorMessage(err, "Could not load questions")));
    }, [activeTrack, topic, company]);

    useEffect(() => {
        resetSpeech();
        if (!selected) { setHistory([]); return; }
        setAnswer("");
        setResult(null);
        setRevealedAnswer("");
        getPrepAttemptsAPI(selected._id).then(setHistory).catch(() => setHistory([]));
    }, [selected, resetSpeech]);

    const grouped = useMemo(() => {
        const map = {};
        questions.forEach((q) => { (map[q.topic] ||= []).push(q); });
        return Object.entries(map);
    }, [questions]);

    const saveProfile = async (next) => {
        setMessage("");
        setError("");
        try {
            await updateUserProfileAPI(next);
            setProfile((prev) => ({ ...prev, ...next }));
            setMessage("Preferences saved");
        } catch (err) {
            setError(getErrorMessage(err, "Could not save preferences"));
        }
    };

    const toggleTrack = (track) => {
        const has = profile.tracks.includes(track);
        const tracks = has ? profile.tracks.filter((t) => t !== track) : [...profile.tracks, track];
        if (tracks.length === 0) { setError("Keep at least one track"); return; }
        saveProfile({ tracks });
    };

    const toggleTarget = (slug) => {
        const has = profile.targetCompanies.includes(slug);
        const targetCompanies = has ? profile.targetCompanies.filter((c) => c !== slug) : [...profile.targetCompanies, slug];
        saveProfile({ targetCompanies });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selected) return;
        if (speech.listening) speech.stop();
        setBusy(true);
        setError("");
        try {
            const data = await submitPrepAnswerAPI(selected._id, answer, speech.metrics || undefined);
            setResult(data.attempt);
            setRevealedAnswer(data.question?.modelAnswer || "");
            // The numbers are saved with this attempt; start the next attempt fresh
            resetSpeech();
            getPrepAttemptsAPI(selected._id).then(setHistory).catch(() => {});
            loadProgress();
        } catch (err) {
            setError(getErrorMessage(err, "Could not score your answer"));
        } finally {
            setBusy(false);
        }
    };

    if (error && !loaded) {
        return <main className="prep-page"><p className="alert alert--error">{error}</p></main>;
    }

    return (
        <main className="prep-page">
            <header className="prep-header">
                <div>
                    <h1>Interview practice</h1>
                    <p className="muted">Answer out loud or in writing, then see which expected points you covered. Your answers are saved so you can track progress.</p>
                </div>
                <div className="prep-header__links">
                    <Link to="/student/aptitude" className="prep-story-link">Aptitude tests</Link>
                    <Link to="/student/experiences" className="prep-story-link">Interview experiences</Link>
                    <Link to="/student/job-prep" className="prep-story-link">Prepare for a job</Link>
                    <Link to="/student/plans" className="prep-story-link">Job plans</Link>
                    <Link to="/student/resumes" className="prep-story-link">Resume builder</Link>
                    <Link to="/student/stories" className="prep-story-link">My story bank</Link>
                    <Link to="/student/mock" className="prep-mock-link">Take a mock interview</Link>
                </div>
            </header>

            <section className="prep-settings">
                <div>
                    <h3>My tracks</h3>
                    <div className="prep-chips">
                        {["core", "tech"].map((t) => (
                            <button key={t} type="button" className={`prep-chip ${profile.tracks.includes(t) ? "is-on" : ""}`} onClick={() => toggleTrack(t)}>
                                {TRACK_LABEL[t]}
                            </button>
                        ))}
                    </div>
                    <p className="muted small">Choose which track to practise below.</p>
                </div>
                <div>
                    <h3>Target companies</h3>
                    <div className="prep-chips">
                        {catalog.companies.map((c) => (
                            <button key={c.slug} type="button" className={`prep-chip ${profile.targetCompanies.includes(c.slug) ? "is-on" : ""}`} onClick={() => toggleTarget(c.slug)} title={c.focus}>
                                {c.name}
                            </button>
                        ))}
                    </div>
                </div>
                {message && <p className="alert alert--success">{message}</p>}
                {error && <p className="alert alert--error">{error}</p>}
            </section>

            {progress && progress.totalAttempts > 0 && (
                <section className="prep-progress" aria-label="Progress by topic">
                    <h3>Your progress ({progress.totalAttempts} answers)</h3>
                    <ul>
                        {progress.topics.map((t) => (
                            <li key={t.topic}>
                                <span>{t.topic}</span>
                                <span className="prep-bar"><span style={{ width: `${t.averageScore ?? 0}%` }} /></span>
                                <b>{t.averageScore === null ? "Self" : `${t.averageScore}%`}</b>
                                <small className="muted">{t.attempts} answer(s)</small>
                            </li>
                        ))}
                    </ul>
                    <p className="muted small">Lowest topics are listed first. Practise those next.</p>
                    {progress.speaking && (
                        <p className="prep-speaking-summary">
                            <b>Speaking:</b> {progress.speaking.spokenAnswers} spoken answer(s) · average pace {progress.speaking.averageWpm} words/min
                            · {progress.speaking.averageFillers} filler words per answer · {progress.speaking.averagePauses} long pauses per answer
                        </p>
                    )}
                </section>
            )}

            <div className="prep-layout">
                <aside className="prep-list">
                    <div className="prep-tabs" role="tablist" aria-label="Practice track">
                        {[...TRACKS.filter((t) => profile.tracks.includes(t) || t === activeTrack), "hr"].map((t) => (
                            <button key={t} type="button" role="tab" aria-selected={activeTrack === t}
                                className={`prep-tab ${activeTrack === t ? "is-active" : ""}`} onClick={() => setActiveTrack(t)}>
                                {TRACK_LABEL[t]}
                            </button>
                        ))}
                    </div>
                    <div className="prep-filters">
                        <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Filter by topic">
                            <option value="">All topics</option>
                            {(catalog.topicsByTrack[activeTrack] || []).map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <select value={company} onChange={(e) => setCompany(e.target.value)} aria-label="Filter by company">
                            <option value="">General and all companies</option>
                            {catalog.companies.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                        </select>
                    </div>
                    {grouped.length === 0 && <p className="muted">No questions match these filters.</p>}
                    {grouped.map(([name, items]) => (
                        <div key={name} className="prep-group">
                            <h4>{name}</h4>
                            {items.map((q) => (
                                <button key={q._id} type="button" className={`prep-question ${selected?._id === q._id ? "is-active" : ""}`} onClick={() => setSelected(q)}>
                                    {q.text}
                                    <span className="prep-difficulty">{q.own ? "yours" : q.difficulty}</span>
                                </button>
                            ))}
                        </div>
                    ))}
                </aside>

                <section className="prep-work">
                    {!selected && <p className="muted">Choose a question to start.</p>}
                    {selected && (
                        <>
                            {selected.own && <p className="prep-own">From your interview experiences: {selected.source?.replace("Interview experience: ", "")}</p>}
                            <p className="prep-meta">{selected.topic} · {selected.difficulty}{selected.companies.length ? ` · relevant to ${selected.companies.map((slug) => catalog.companies.find((c) => c.slug === slug)?.name || slug).join(", ")}` : ""}</p>
                            <h2>{selected.text}</h2>
                            {selected.storyTags?.length > 0 && <StoryHints stories={stories} tags={selected.storyTags} />}
                            <form onSubmit={handleSubmit} className="prep-form">
                                <div className="prep-form__head">
                                    <label htmlFor="answer">Your answer</label>
                                    {speech.supported ? (
                                        <button type="button" className={`prep-voice ${speech.listening ? "is-live" : ""}`}
                                            onClick={speech.listening ? speech.stop : speech.start} aria-pressed={speech.listening}>
                                            {speech.listening ? "Stop recording" : "Answer by voice"}
                                        </button>
                                    ) : (
                                        <span className="muted small">Voice answers work in Chrome or Edge.</span>
                                    )}
                                </div>
                                {speech.listening && (
                                    <p className="prep-live" aria-live="polite">
                                        <span className="prep-live__dot" aria-hidden="true" /> Listening. Speak as you would to the interviewer.
                                        {speech.interim && <em> {speech.interim}</em>}
                                    </p>
                                )}
                                {speech.error && <p className="alert alert--error">{speech.error}</p>}
                                <textarea id="answer" rows={8} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Explain it in your own words, as you would in the interview." />
                                {speech.metrics && !speech.listening && (
                                    <div className="prep-delivery" aria-label="How you spoke">
                                        <span><b>{speech.metrics.wpm}</b> words/min</span>
                                        <span><b>{speech.metrics.durationSec}s</b> spoken</span>
                                        <span><b>{speech.metrics.fillers}</b> filler words</span>
                                        <span><b>{speech.metrics.longPauses}</b> long pauses</span>
                                        <p className="muted small">
                                            {paceHint(speech.metrics.wpm)}
                                            {Object.keys(speech.metrics.fillerWords).length > 0 && ` Fillers heard: ${Object.entries(speech.metrics.fillerWords).map(([w, n]) => `"${w}" ×${n}`).join(", ")}.`}
                                            {" "}Fix any words the browser misheard before scoring.
                                        </p>
                                    </div>
                                )}
                                <div className="prep-form__row">
                                    <span className="muted small">{answer.trim().length} characters</span>
                                    <button type="submit" className="prep-submit" disabled={busy || answer.trim().length < 20}>
                                        {busy ? "Scoring..." : "Score my answer"}
                                    </button>
                                </div>
                            </form>

                            {result && result.feedback?.source === "self" && (
                                <div className="prep-result" role="status">
                                    <h3>Answer saved for self-review</h3>
                                    {result.speech && (
                                        <p className="prep-source">
                                            Spoken answer: {result.speech.wpm} words/min, {result.speech.fillers} filler words, {result.speech.longPauses} long pauses. {paceHint(result.speech.wpm)}
                                        </p>
                                    )}
                                    <p className="muted small">This question came from an interview experience you added, so there is no automatic score. Check your answer against your notes, a textbook or a senior, then say it again out loud.</p>
                                    {revealedAnswer && (
                                        <details className="prep-model" open>
                                            <summary>Your notes</summary>
                                            <p>{revealedAnswer}</p>
                                        </details>
                                    )}
                                </div>
                            )}

                            {result && result.feedback?.source !== "self" && (
                                <div className="prep-result" role="status">
                                    <h3>Score: {result.score}%</h3>
                                    {result.speech && (
                                        <p className="prep-source">
                                            Spoken answer: {result.speech.wpm} words/min, {result.speech.fillers} filler words, {result.speech.longPauses} long pauses. {paceHint(result.speech.wpm)}
                                        </p>
                                    )}
                                    <p className="prep-source">
                                        {result.feedback?.source === "ai" ? "Judged by AI coach" : "Keyword check only (AI feedback is off)"}
                                    </p>
                                    {result.feedback?.source === "ai" ? (
                                        <>
                                            {result.feedback.strengths.length > 0 && (
                                                <>
                                                    <p className="label">What you got right</p>
                                                    <ul>{result.feedback.strengths.map((p) => <li key={p}>{p}</li>)}</ul>
                                                </>
                                            )}
                                            {result.feedback.gaps.length > 0 && (
                                                <>
                                                    <p className="label">What to add or fix</p>
                                                    <ul>{result.feedback.gaps.map((p) => <li key={p}>{p}</li>)}</ul>
                                                </>
                                            )}
                                            {result.feedback.tip && <p className="prep-tip"><b>Tip:</b> {result.feedback.tip}</p>}
                                        </>
                                    ) : (
                                        <>
                                            {result.covered.length > 0 && (
                                                <>
                                                    <p className="label">Covered</p>
                                                    <ul>{result.covered.map((p) => <li key={p}>{p}</li>)}</ul>
                                                </>
                                            )}
                                            {result.missed.length > 0 && (
                                                <>
                                                    <p className="label">Missing</p>
                                                    <ul>{result.missed.map((p) => <li key={p}>{p}</li>)}</ul>
                                                </>
                                            )}
                                        </>
                                    )}
                                    {(result.feedback?.modelAnswer || revealedAnswer) && (
                                        <details className="prep-model">
                                            <summary>Show a model answer</summary>
                                            <p>{result.feedback?.source === "ai" && result.feedback.modelAnswer ? result.feedback.modelAnswer : revealedAnswer}</p>
                                        </details>
                                    )}
                                    <p className="muted small">Compare your answer with the model answer, then say it again out loud in your own words. The score is a guide, not an exam result.</p>
                                </div>
                            )}

                            <StudyList topic={selected.topic} resources={catalog.studyByTopic?.[selected.topic]} />

                            {history.length > 0 && (
                                <div className="prep-history">
                                    <h4>Your previous answers</h4>
                                    <ul>
                                        {history.map((h) => (
                                            <li key={h._id}>
                                                <b>{h.score === null ? "Self-review" : `${h.score}%`}</b> <span className="muted small">{new Date(h.createdAt).toLocaleDateString()}{h.speech ? ` · spoken, ${h.speech.wpm} words/min, ${h.speech.fillers} fillers` : ""}</span>
                                                <p className="small">{h.answer.slice(0, 160)}{h.answer.length > 160 ? "..." : ""}</p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </main>
    );
};

export default Prep;
