import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    getPrepCatalogAPI, startAptitudeTestAPI, submitAptitudeTestAPI, getAptitudeTestAPI, listAptitudeTestsAPI,
} from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import "../aptitude.scss";

const LETTERS = ["A", "B", "C", "D", "E"];
const formatTime = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(sec, 0) % 60).padStart(2, "0")}`;
const storageKey = (id) => `aptitude-${id}`;

function loadSaved(id) {
    try {
        return JSON.parse(localStorage.getItem(storageKey(id))) || {};
    } catch {
        return {};
    }
}

const Aptitude = () => {
    const [phase, setPhase] = useState("setup"); // setup | test | result
    const [sectionsInfo, setSectionsInfo] = useState([]);
    const [settings, setSettings] = useState({ sections: ["quant", "logical", "electrical"], count: 20, secondsPerQuestion: 60 });
    const [history, setHistory] = useState({ tests: [], sections: [] });
    const [test, setTest] = useState(null);
    const [current, setCurrent] = useState(0);
    const [answers, setAnswers] = useState({});
    const [marked, setMarked] = useState({});
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [result, setResult] = useState(null);
    const [reviewFilter, setReviewFilter] = useState("all");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const deadlineRef = useRef(0);
    const enteredAtRef = useRef(0);
    const timesRef = useRef({});
    const submitRef = useRef(null);

    const sectionName = useCallback((key) => sectionsInfo.find((s) => s.key === key)?.name || key, [sectionsInfo]);

    const loadHistory = () => listAptitudeTestsAPI().then(setHistory).catch(() => {});

    useEffect(() => {
        getPrepCatalogAPI().then((c) => setSectionsInfo(c.aptitudeSections || [])).catch(() => {});
        loadHistory();
    }, []);

    // Adds the time spent on the question being left to its total
    const recordTime = useCallback((questionId) => {
        if (!questionId) return;
        const now = Date.now();
        timesRef.current[questionId] = (timesRef.current[questionId] || 0) + (now - enteredAtRef.current) / 1000;
        enteredAtRef.current = now;
    }, []);

    const openTest = (data, saved = {}) => {
        timesRef.current = saved.times || {};
        setTest(data);
        setAnswers(saved.answers || {});
        setMarked(saved.marked || {});
        setCurrent(0);
        deadlineRef.current = Date.now() + data.remainingSec * 1000;
        enteredAtRef.current = Date.now();
        setSecondsLeft(data.remainingSec);
        setPhase("test");
    };

    const showResult = (data) => {
        setResult(data);
        setReviewFilter("all");
        setPhase("result");
        window.scrollTo({ top: 0 });
    };

    const handleStart = async () => {
        setBusy(true);
        setError("");
        try {
            openTest(await startAptitudeTestAPI(settings));
        } catch (err) {
            setError(getErrorMessage(err, "Could not start the test"));
        } finally {
            setBusy(false);
        }
    };

    const submit = useCallback(async (auto = false) => {
        if (!test) return;
        if (!auto) {
            const left = test.questions.length - Object.keys(answers).length;
            if (left > 0 && !window.confirm(`${left} question(s) are unanswered. Submit anyway?`)) return;
        }
        recordTime(test.questions[current]?._id);
        setBusy(true);
        setError("");
        try {
            const payload = test.questions.map((q) => ({
                questionId: q._id,
                choice: answers[q._id] ?? null,
                timeSec: Math.round(timesRef.current[q._id] || 0),
            }));
            const data = await submitAptitudeTestAPI(test._id, payload);
            localStorage.removeItem(storageKey(test._id));
            setTest(null);
            showResult(data);
            loadHistory();
        } catch (err) {
            setError(getErrorMessage(err, "Could not submit the test. Check your connection and try again."));
        } finally {
            setBusy(false);
        }
    }, [test, answers, current, recordTime]);

    useEffect(() => {
        submitRef.current = submit;
    }, [submit]);

    // Countdown; submits automatically when time runs out
    useEffect(() => {
        if (phase !== "test") return undefined;
        const timer = setInterval(() => {
            const left = Math.round((deadlineRef.current - Date.now()) / 1000);
            setSecondsLeft(Math.max(left, 0));
            if (left <= 0) {
                clearInterval(timer);
                submitRef.current?.(true);
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [phase]);

    // Keep answers in the browser so a refresh does not lose them
    useEffect(() => {
        if (phase !== "test" || !test) return;
        localStorage.setItem(storageKey(test._id), JSON.stringify({ answers, marked, times: timesRef.current }));
    }, [phase, test, answers, marked, current]);

    const goTo = (index) => {
        recordTime(test.questions[current]._id);
        setCurrent(index);
    };

    const choose = (questionId, index) => setAnswers((prev) => ({ ...prev, [questionId]: index }));
    const clearChoice = (questionId) => setAnswers((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
    });
    const toggleMark = (questionId) => setMarked((prev) => ({ ...prev, [questionId]: !prev[questionId] }));

    const openPast = async (item) => {
        setBusy(true);
        setError("");
        try {
            const data = await getAptitudeTestAPI(item._id);
            if (data.status === "completed") {
                showResult(data);
            } else if (data.remainingSec > 0) {
                openTest(data, loadSaved(data._id));
            } else {
                // Time ran out while away: submit what was saved
                const saved = loadSaved(data._id);
                const payload = data.questions.map((q) => ({ questionId: q._id, choice: saved.answers?.[q._id] ?? null, timeSec: Math.round(saved.times?.[q._id] || 0) }));
                const done = await submitAptitudeTestAPI(data._id, payload);
                localStorage.removeItem(storageKey(data._id));
                showResult(done);
                loadHistory();
            }
        } catch (err) {
            setError(getErrorMessage(err, "Could not open the test"));
        } finally {
            setBusy(false);
        }
    };

    const toggleSection = (key) => setSettings((prev) => ({
        ...prev,
        sections: prev.sections.includes(key) ? prev.sections.filter((s) => s !== key) : [...prev.sections, key],
    }));

    // ---------- Test ----------
    if (phase === "test" && test) {
        const q = test.questions[current];
        const answeredCount = Object.keys(answers).length;
        return (
            <main className="apt-page">
                <div className={`apt-bar ${secondsLeft <= 60 ? "is-urgent" : ""}`}>
                    <span>Question {current + 1} of {test.questions.length}</span>
                    <span>{answeredCount} answered</span>
                    <span className="apt-timer" aria-live="off">Time left {formatTime(secondsLeft)}</span>
                    <button type="button" className="apt-primary" onClick={() => submit(false)} disabled={busy}>
                        {busy ? "Submitting..." : "Submit test"}
                    </button>
                </div>
                {error && <p className="alert alert--error">{error}</p>}

                <div className="apt-test">
                    <section className="apt-card apt-question">
                        <p className="apt-meta">{sectionName(q.section)} · {q.topic}</p>
                        <h2>{q.text}</h2>
                        <div className="apt-options" role="radiogroup" aria-label="Options">
                            {q.options.map((option, i) => (
                                <label key={option} className={`apt-option ${answers[q._id] === i ? "is-chosen" : ""}`}>
                                    <input type="radio" name={`q-${q._id}`} checked={answers[q._id] === i} onChange={() => choose(q._id, i)} />
                                    <span className="apt-letter">{LETTERS[i]}</span>
                                    <span>{option}</span>
                                </label>
                            ))}
                        </div>
                        <div className="apt-nav">
                            <button type="button" className="apt-secondary" onClick={() => goTo(current - 1)} disabled={current === 0}>Previous</button>
                            <button type="button" className="apt-secondary" onClick={() => clearChoice(q._id)} disabled={answers[q._id] === undefined}>Clear</button>
                            <button type="button" className={`apt-secondary ${marked[q._id] ? "is-marked" : ""}`} onClick={() => toggleMark(q._id)}>
                                {marked[q._id] ? "Unmark" : "Mark for review"}
                            </button>
                            <button type="button" className="apt-primary" onClick={() => goTo(current + 1)} disabled={current === test.questions.length - 1}>Next</button>
                        </div>
                    </section>

                    <aside className="apt-card apt-palette" aria-label="Question palette">
                        <h3>Questions</h3>
                        <div className="apt-grid">
                            {test.questions.map((item, i) => (
                                <button key={item._id} type="button" onClick={() => goTo(i)}
                                    className={`apt-dot ${i === current ? "is-current" : ""} ${answers[item._id] !== undefined ? "is-answered" : ""} ${marked[item._id] ? "is-marked" : ""}`}
                                    aria-label={`Question ${i + 1}${answers[item._id] !== undefined ? ", answered" : ""}${marked[item._id] ? ", marked" : ""}`}>
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                        <ul className="apt-legend">
                            <li><span className="apt-dot is-answered" aria-hidden="true" /> Answered</li>
                            <li><span className="apt-dot is-marked" aria-hidden="true" /> Marked</li>
                            <li><span className="apt-dot" aria-hidden="true" /> Not answered</li>
                        </ul>
                        <p className="muted small">Real online tests rarely let you go back between sections. Practise answering in one pass and use marks sparingly.</p>
                    </aside>
                </div>
            </main>
        );
    }

    // ---------- Result ----------
    if (phase === "result" && result) {
        const s = result.summary;
        const shown = result.questions
            .map((item, i) => ({ ...item, number: i + 1 }))
            .filter((item) => (reviewFilter === "wrong" ? item.choice !== null && !item.correct : reviewFilter === "skipped" ? item.choice === null : true));
        const slowest = [...result.questions].map((item, i) => ({ ...item, number: i + 1 })).sort((a, b) => b.timeSec - a.timeSec).slice(0, 3).filter((x) => x.timeSec >= 60);
        return (
            <main className="apt-page">
                <header className="apt-header">
                    <div>
                        <h1>Test result</h1>
                        <p className="muted">{result.sections.map(sectionName).join(", ")} · {new Date(result.createdAt).toLocaleString()}</p>
                    </div>
                    <button type="button" className="apt-secondary" onClick={() => setPhase("setup")}>Back to tests</button>
                </header>
                {result.overtime && <p className="alert alert--error">This test was submitted after the time limit.</p>}

                <div className="apt-summary">
                    <div className="apt-stat"><span>{s.score}%</span><small>score ({s.correct} of {s.total} correct)</small></div>
                    <div className="apt-stat"><span>{s.accuracy}%</span><small>accuracy on the {s.attempted} you attempted</small></div>
                    <div className="apt-stat"><span>{s.total - s.attempted}</span><small>left unanswered</small></div>
                    <div className="apt-stat"><span>{formatTime(s.timeUsedSec)}</span><small>time used of {formatTime(result.timeLimitSec)}</small></div>
                </div>

                <section className="apt-card">
                    <h3>By section</h3>
                    <ul className="apt-sections">
                        {s.bySection.map((sec) => (
                            <li key={sec.section}>
                                <span>{sectionName(sec.section)}</span>
                                <div className="apt-meter" aria-hidden="true"><div style={{ width: `${sec.total ? (sec.correct / sec.total) * 100 : 0}%` }} /></div>
                                <span>{sec.correct}/{sec.total} correct, {sec.attempted} attempted</span>
                            </li>
                        ))}
                    </ul>
                    {slowest.length > 0 && <p className="muted small">Slowest: {slowest.map((x) => `Q${x.number} (${x.timeSec}s)`).join(", ")}. These took over a minute. In a real test, skip a question that passes about 1.5 minutes and come back to it.</p>}
                    {s.attempted > 0 && s.accuracy < 60 && <p className="muted small">Accuracy is under 60%. Many online tests have negative marking, so guessing can cost you. Slow down on the topics you know.</p>}
                </section>

                <section className="apt-card">
                    <div className="apt-review-head">
                        <h3>Review answers</h3>
                        <div className="apt-filters">
                            {[["all", "All"], ["wrong", "Wrong"], ["skipped", "Skipped"]].map(([key, label]) => (
                                <button key={key} type="button" className={`apt-filter ${reviewFilter === key ? "is-on" : ""}`} onClick={() => setReviewFilter(key)}>{label}</button>
                            ))}
                        </div>
                    </div>
                    {shown.length === 0 && <p className="muted small">Nothing to show here.</p>}
                    <ol className="apt-review">
                        {shown.map((item) => (
                            <li key={item._id} className={item.correct ? "is-right" : item.choice === null ? "is-skipped" : "is-wrong"}>
                                <p className="apt-meta">Q{item.number} · {sectionName(item.section)} · {item.topic} · {item.timeSec}s · {item.correct ? "Correct" : item.choice === null ? "Not answered" : "Wrong"}</p>
                                <p className="apt-review__q">{item.text}</p>
                                <ul className="apt-review__options">
                                    {item.options.map((option, i) => (
                                        <li key={option} className={`${i === item.correctIndex ? "is-correct" : ""} ${i === item.choice && !item.correct ? "is-picked" : ""}`}>
                                            {LETTERS[i]}. {option}
                                            {i === item.correctIndex && " (correct answer)"}
                                            {i === item.choice && !item.correct && " (your answer)"}
                                        </li>
                                    ))}
                                </ul>
                                {item.explanation && <p className="apt-explain">{item.explanation}</p>}
                            </li>
                        ))}
                    </ol>
                </section>
            </main>
        );
    }

    // ---------- Setup ----------
    const totalMinutes = Math.round((settings.count * settings.secondsPerQuestion) / 60);
    return (
        <main className="apt-page">
            <header className="apt-header">
                <div>
                    <h1>Aptitude and online tests</h1>
                    <p className="muted">Timed multiple-choice tests like the first round of most placement drives. Answers and explanations appear after you submit.</p>
                </div>
                <Link to="/student/prep" className="apt-link">Back to practice</Link>
            </header>
            {error && <p className="alert alert--error">{error}</p>}

            <section className="apt-card apt-setup">
                <fieldset>
                    <legend>Sections</legend>
                    <div className="apt-checks">
                        {sectionsInfo.map((s) => (
                            <label key={s.key}>
                                <input type="checkbox" checked={settings.sections.includes(s.key)} onChange={() => toggleSection(s.key)} /> {s.name}
                            </label>
                        ))}
                    </div>
                </fieldset>
                <div className="apt-row">
                    <label>
                        Questions
                        <select value={settings.count} onChange={(e) => setSettings((p) => ({ ...p, count: Number(e.target.value) }))}>
                            {[10, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </label>
                    <label>
                        Time per question
                        <select value={settings.secondsPerQuestion} onChange={(e) => setSettings((p) => ({ ...p, secondsPerQuestion: Number(e.target.value) }))}>
                            <option value={45}>45 seconds (hard)</option>
                            <option value={60}>1 minute (typical)</option>
                            <option value={90}>1.5 minutes (relaxed)</option>
                        </select>
                    </label>
                    <p className="apt-total">Total time: {totalMinutes} min</p>
                </div>
                <button type="button" className="apt-primary" onClick={handleStart} disabled={busy || settings.sections.length === 0}>
                    {busy ? "Starting..." : "Start test"}
                </button>
                <p className="muted small">Once started, the timer keeps running even if you leave the page, just like a real online test.</p>
            </section>

            {history.sections.length > 0 && (
                <section className="apt-card">
                    <h3>Your accuracy by section</h3>
                    <ul className="apt-sections">
                        {history.sections.map((sec) => (
                            <li key={sec.section}>
                                <span>{sectionName(sec.section)}</span>
                                <div className="apt-meter" aria-hidden="true"><div style={{ width: `${sec.accuracy}%` }} /></div>
                                <span>{sec.attempted ? `${sec.accuracy}% of ${sec.attempted} attempted` : "None attempted"}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {history.tests.length > 0 && (
                <section className="apt-card">
                    <h3>Recent tests</h3>
                    <ul className="apt-history">
                        {history.tests.map((t) => (
                            <li key={t._id}>
                                <span>{new Date(t.createdAt).toLocaleString()}</span>
                                <span>{t.sections.map(sectionName).join(", ")}</span>
                                <span>{t.status === "completed" ? `${t.summary.score}% (${t.summary.correct}/${t.summary.total})` : "Not submitted"}</span>
                                <button type="button" className="apt-secondary" onClick={() => openPast(t)} disabled={busy}>
                                    {t.status === "completed" ? "Review" : "Resume"}
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </main>
    );
};

export default Aptitude;
