import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getTrackTestAPI, submitTrackTestAPI } from "../services/tracks.api";
import { getErrorMessage } from "../../services/api";
import QuestionText from "../components/QuestionText";
import "../../prep/prep.scss";
import "../tracks.scss";

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const saved = (id) => {
    try {
        return JSON.parse(sessionStorage.getItem(`track-test-${id}`)) || {};
    } catch {
        return {};
    }
};

const Review = ({ test }) => {
    const sections = [...new Set(test.questions.map((q) => q.section))].map((name) => {
        const list = test.questions.filter((q) => q.section === name);
        return { name, total: list.length, right: list.filter((q) => q.chosen === q.answer).length };
    });

    return (
        <main className="prep-page">
            <header className="prep-header">
                <div>
                    <Link to={`/student/tracks?track=${test.track}`} className="small">← Career tracks</Link>
                    <h1>{test.name}: {test.score} / {test.total}</h1>
                    {test.late && <p className="muted">Submitted after the time limit.</p>}
                </div>
            </header>
            <section className="prep-progress">
                <h3>By section</h3>
                <ul>
                    {sections.map((s) => (
                        <li key={s.name}>
                            <span>{s.name}</span>
                            <span className="prep-bar"><span style={{ width: `${(100 * s.right) / s.total}%` }} /></span>
                            <b>{s.right}/{s.total}</b>
                        </li>
                    ))}
                </ul>
            </section>
            {test.questions.map((q, i) => (
                <article className="prep-card" key={q.key}>
                    <p className="prep-meta">{i + 1} · {q.section} · {q.chosen === q.answer ? "Correct" : q.chosen < 0 ? "Skipped" : "Wrong"}</p>
                    <QuestionText text={q.text} />
                    <div className="track-options">
                        {q.options.map((option, n) => (
                            <div key={n} className={`track-option ${n === q.answer ? "is-right" : n === q.chosen ? "is-wrong" : ""}`}>
                                <b>{String.fromCharCode(65 + n)}</b> <span>{option}{n === q.chosen ? " (your answer)" : ""}</span>
                            </div>
                        ))}
                    </div>
                    <p>{q.explanation}</p>
                    {q.note && <p className="track-note">{q.note}</p>}
                </article>
            ))}
        </main>
    );
};

const Running = ({ test, onDone }) => {
    const [answers, setAnswers] = useState(() => test.questions.map((_, i) => saved(test._id)[i] ?? -1));
    const [index, setIndex] = useState(0);
    const [left, setLeft] = useState(test.secondsLeft);
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [endsAt] = useState(() => Date.now() + test.secondsLeft * 1000);
    const latest = useRef(answers);
    const sent = useRef(false);

    useEffect(() => {
        latest.current = answers;
        // Kept in the tab so a reload does not lose the answers
        sessionStorage.setItem(`track-test-${test._id}`, JSON.stringify({ ...answers }));
    }, [answers, test._id]);

    const submit = useCallback(async () => {
        if (sent.current) return;
        sent.current = true;
        setBusy(true);
        setError("");
        try {
            onDone(await submitTrackTestAPI(test._id, latest.current));
            sessionStorage.removeItem(`track-test-${test._id}`);
        } catch (err) {
            sent.current = false;
            setBusy(false);
            setError(getErrorMessage(err, "Could not submit the test. Try again."));
        }
    }, [test._id, onDone]);

    useEffect(() => {
        const timer = setInterval(() => {
            const now = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
            setLeft(now);
            if (now === 0) {
                clearInterval(timer);
                submit();
            }
        }, 500);
        return () => clearInterval(timer);
    }, [endsAt, submit]);

    const q = test.questions[index];
    const answered = answers.filter((a) => a >= 0).length;
    const choose = (n) => setAnswers((list) => list.map((a, i) => (i === index ? n : a)));

    return (
        <main className="prep-page">
            <header className="prep-header">
                <div>
                    <h1>{test.name}</h1>
                    <p className="muted">{answered} of {test.total} answered</p>
                </div>
                <span className={`track-clock ${left < 120 ? "is-low" : ""}`} role="timer">{clock(left)}</span>
            </header>
            {error && (
                <p className="alert alert--error" role="alert">{error} <button type="button" className="prep-chip" onClick={submit}>Submit again</button></p>
            )}

            <article className="prep-work">
                <p className="prep-meta">Question {index + 1} of {test.total} · {q.section}</p>
                <QuestionText text={q.text} />
                <div className="track-options" role="radiogroup" aria-label="Options">
                    {q.options.map((option, n) => (
                        <button type="button" role="radio" aria-checked={answers[index] === n} key={n}
                            className={`track-option ${answers[index] === n ? "is-picked" : ""}`} onClick={() => choose(n)}>
                            <b>{String.fromCharCode(65 + n)}</b> <span>{option}</span>
                        </button>
                    ))}
                </div>
                <div className="prep-actions">
                    <button type="button" className="prep-secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
                    <button type="button" className="prep-secondary" disabled={index === test.total - 1} onClick={() => setIndex(index + 1)}>Next</button>
                    <button type="button" className="prep-chip" disabled={answers[index] < 0} onClick={() => choose(-1)}>Clear answer</button>
                </div>
            </article>

            <section className="prep-card">
                <div className="track-palette">
                    {test.questions.map((item, i) => (
                        <button type="button" key={item.key} onClick={() => setIndex(i)}
                            className={`${answers[i] >= 0 ? "is-done" : ""} ${i === index ? "is-current" : ""}`}>{i + 1}</button>
                    ))}
                </div>
                {!confirming
                    ? <button type="button" className="prep-submit track-start" onClick={() => setConfirming(true)}>Submit test</button>
                    : (
                        <div className="prep-actions">
                            <span>Submit with {test.total - answered} unanswered?</span>
                            <button type="button" className="prep-submit" disabled={busy} onClick={submit}>{busy ? "Submitting..." : "Yes, submit"}</button>
                            <button type="button" className="prep-secondary" onClick={() => setConfirming(false)}>Keep going</button>
                        </div>
                    )}
            </section>
        </main>
    );
};

const TrackTest = () => {
    const { id } = useParams();
    const [test, setTest] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        getTrackTestAPI(id).then(setTest).catch((err) => setError(getErrorMessage(err, "Could not load the test")));
    }, [id]);

    if (!test || test._id !== id) {
        return (
            <main className="prep-page">
                {error ? <p className="alert alert--error" role="alert">{error}</p> : <p className="muted">Loading...</p>}
            </main>
        );
    }

    return test.finished ? <Review test={test} /> : <Running key={test._id} test={test} onDone={setTest} />;
};

export default TrackTest;
