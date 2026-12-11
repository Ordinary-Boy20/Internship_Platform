import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    getPrepCatalogAPI, submitPrepAnswerAPI, createMockSessionAPI, listMockSessionsAPI,
    getMockSessionAPI, finishMockSessionAPI,
} from "../services/prep.api";
import { getUserProfileAPI } from "../../profile/services/user.api";
import { getErrorMessage } from "../../services/api";
import { useSpeechAnswer, paceHint } from "../hooks/useSpeechAnswer";
import { useAudioRecorder } from "../hooks/useAudioRecorder";
import { speakText, stopSpeaking, canSpeak } from "../hooks/speakText";
import StudyList from "../components/StudyList";
import "../prep.scss";
import "../mock.scss";

const TRACK_LABEL = { core: "Core (electrical)", tech: "Tech (software)", hr: "HR and behavioural" };
const MIN_CHARS_TO_SCORE = 20; // same rule as the server

const formatTime = (sec) => `${Math.floor(Math.max(sec, 0) / 60)}:${String(Math.max(sec, 0) % 60).padStart(2, "0")}`;

const Mock = () => {
    const [phase, setPhase] = useState("setup"); // setup | loading | asking | answering | saving | report
    const [tracks, setTracks] = useState(["core"]);
    const [companies, setCompanies] = useState([]);
    const [studyByTopic, setStudyByTopic] = useState({});
    const [settings, setSettings] = useState({ track: "core", company: "", count: 5, timeLimitSec: 90, readAloud: true });
    const [session, setSession] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [index, setIndex] = useState(0);
    const [remaining, setRemaining] = useState(0);
    const [transcript, setTranscript] = useState("");
    const [answers, setAnswers] = useState([]);
    const [report, setReport] = useState(null);
    const [pastSessions, setPastSessions] = useState([]);
    const [error, setError] = useState("");

    const finishingRef = useRef(false);
    const skipReadingRef = useRef(null);

    const appendSpoken = useCallback((text) => {
        setTranscript((prev) => (prev ? `${prev} ${text}` : text));
    }, []);
    const speech = useSpeechAnswer(appendSpoken);
    const audio = useAudioRecorder();
    const { start: startSpeech, stop: stopSpeech, reset: resetSpeech } = speech;
    const { start: startAudio, stop: stopAudio, release: releaseAudio, prepare: prepareAudio, clearRecordings } = audio;

    const loadPast = useCallback(() => listMockSessionsAPI().then(setPastSessions).catch(() => {}), []);

    useEffect(() => {
        Promise.all([getUserProfileAPI(), getPrepCatalogAPI()])
            .then(([me, catalog]) => {
                const own = me.tracks?.length ? me.tracks : ["core"];
                setTracks(own);
                setCompanies(catalog.companies);
                setStudyByTopic(catalog.studyByTopic || {});
                setSettings((prev) => ({ ...prev, track: own[0] }));
            })
            .catch((err) => setError(getErrorMessage(err, "Could not load your settings")));
        loadPast();
    }, [loadPast]);

    // Leaving the page mid-interview stops the voice and the microphone
    useEffect(() => () => stopSpeaking(), []);

    const endInterview = useCallback(async (sessionId) => {
        releaseAudio();
        stopSpeaking();
        try {
            const data = await finishMockSessionAPI(sessionId);
            setReport(data);
        } catch (err) {
            setError(getErrorMessage(err, "Could not finish the interview"));
        }
        setPhase("report");
        loadPast();
    }, [releaseAudio, loadPast]);

    const beginAnswer = useCallback(() => {
        resetSpeech();
        setTranscript("");
        startSpeech();
        startAudio();
        setRemaining(session?.timeLimitSec || 90);
        setPhase("answering");
    }, [resetSpeech, startSpeech, startAudio, session]);

    // Stops recording, saves the answer (or marks it skipped), then moves on.
    const finishAnswer = useCallback(async (endAll = false) => {
        if (finishingRef.current || !session) return;
        finishingRef.current = true;
        stopSpeaking();
        skipReadingRef.current = null;
        setPhase("saving");

        const [{ text, metrics }, audioUrl] = await Promise.all([stopSpeech(), stopAudio()]);
        const question = questions[index];
        const entry = { questionId: question._id, text, metrics, audioUrl, attempt: null, skipped: false, error: "" };
        if (text.trim().length >= MIN_CHARS_TO_SCORE) {
            try {
                const data = await submitPrepAnswerAPI(question._id, text, metrics || undefined, session._id);
                entry.attempt = data.attempt;
            } catch (err) {
                entry.error = getErrorMessage(err, "Could not save this answer");
            }
        } else {
            entry.skipped = true;
        }
        setAnswers((prev) => [...prev, entry]);
        finishingRef.current = false;

        if (endAll || index + 1 >= questions.length) {
            await endInterview(session._id);
        } else {
            setIndex((i) => i + 1);
            setPhase("asking");
        }
    }, [session, questions, index, stopSpeech, stopAudio, endInterview]);

    // Read the question aloud, then start the answer timer
    useEffect(() => {
        if (phase !== "asking" || !questions[index]) return undefined;
        let cancelled = false;
        const skip = new Promise((resolve) => { skipReadingRef.current = resolve; });
        const reading = settings.readAloud ? speakText(`Question ${index + 1}. ${questions[index].text}`) : Promise.resolve();
        Promise.race([reading, skip]).then(() => {
            if (!cancelled) {
                stopSpeaking();
                beginAnswer();
            }
        });
        return () => {
            cancelled = true;
            stopSpeaking();
        };
    }, [phase, index, questions, settings.readAloud, beginAnswer]);

    // Countdown while answering
    useEffect(() => {
        if (phase !== "answering") return undefined;
        const timer = setInterval(() => setRemaining((r) => r - 1), 1000);
        return () => clearInterval(timer);
    }, [phase]);

    useEffect(() => {
        if (phase === "answering" && remaining <= 0) finishAnswer();
    }, [phase, remaining, finishAnswer]);

    const startInterview = async () => {
        setError("");
        setPhase("loading");
        const micOk = await prepareAudio();
        if (!micOk && audio.supported) {
            setError("Allow microphone access in the browser to take a mock interview.");
            setPhase("setup");
            return;
        }
        try {
            const data = await createMockSessionAPI({
                track: settings.track,
                company: settings.company || undefined,
                count: Number(settings.count),
                timeLimitSec: Number(settings.timeLimitSec),
            });
            clearRecordings();
            setSession(data.session);
            setQuestions(data.questions);
            setAnswers([]);
            setReport(null);
            setIndex(0);
            setPhase("asking");
        } catch (err) {
            releaseAudio();
            setError(getErrorMessage(err, "Could not start the interview"));
            setPhase("setup");
        }
    };

    const openPast = async (id) => {
        setError("");
        try {
            const data = await getMockSessionAPI(id);
            setAnswers([]);
            setReport(data);
            setPhase("report");
        } catch (err) {
            setError(getErrorMessage(err, "Could not open that interview"));
        }
    };

    const backToSetup = () => {
        clearRecordings();
        setSession(null);
        setQuestions([]);
        setReport(null);
        setAnswers([]);
        setPhase("setup");
    };

    // ---------- Setup ----------
    if (phase === "setup" || phase === "loading") {
        return (
            <main className="mock-page">
                <header className="mock-header">
                    <div>
                        <h1>Mock interview</h1>
                        <p className="muted">Questions are read aloud one after another. Answer out loud before the timer runs out. You get a full report at the end, not during the interview.</p>
                    </div>
                    <Link to="/student/prep" className="mock-link">Back to practice</Link>
                </header>

                {!speech.supported && (
                    <p className="alert alert--error">Mock interviews need voice input, which works in Chrome or Edge. Open this page in one of those browsers.</p>
                )}
                {error && <p className="alert alert--error">{error}</p>}

                <section className="mock-card mock-setup">
                    <label>
                        Track
                        <select value={settings.track} onChange={(e) => setSettings({ ...settings, track: e.target.value })}>
                            {[...tracks, "hr"].map((t) => <option key={t} value={t}>{TRACK_LABEL[t]}</option>)}
                        </select>
                    </label>
                    <label>
                        Company focus
                        <select value={settings.company} onChange={(e) => setSettings({ ...settings, company: e.target.value })}>
                            <option value="">General</option>
                            {companies.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                        </select>
                    </label>
                    <label>
                        Questions
                        <select value={settings.count} onChange={(e) => setSettings({ ...settings, count: Number(e.target.value) })}>
                            {[3, 5, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </label>
                    <label>
                        Time per answer
                        <select value={settings.timeLimitSec} onChange={(e) => setSettings({ ...settings, timeLimitSec: Number(e.target.value) })}>
                            {[60, 90, 120, 180].map((n) => <option key={n} value={n}>{formatTime(n)} min</option>)}
                        </select>
                    </label>
                    <label className="mock-check">
                        <input type="checkbox" checked={settings.readAloud} disabled={!canSpeak()}
                            onChange={(e) => setSettings({ ...settings, readAloud: e.target.checked })} />
                        Read questions aloud
                    </label>
                    <button type="button" className="mock-primary" onClick={startInterview} disabled={!speech.supported || phase === "loading"}>
                        {phase === "loading" ? "Starting..." : "Start interview"}
                    </button>
                    <p className="muted small mock-note">
                        Chrome turns your speech into text using Google's service. Your voice recording for replay stays in this tab and is not uploaded.
                    </p>
                </section>

                {pastSessions.length > 0 && (
                    <section className="mock-card">
                        <h3>Past interviews</h3>
                        <ul className="mock-past">
                            {pastSessions.map((s) => (
                                <li key={s._id}>
                                    <span>{new Date(s.createdAt).toLocaleString()}</span>
                                    <span>{TRACK_LABEL[s.track]}</span>
                                    {s.status === "completed" ? (
                                        <span>{s.summary.answered}/{s.questionIds.length} answered · {s.summary.averageScore}% avg{s.summary.averageWpm ? ` · ${s.summary.averageWpm} words/min` : ""}</span>
                                    ) : (
                                        <span className="muted">Not finished</span>
                                    )}
                                    <button type="button" className="mock-secondary" onClick={() => openPast(s._id)}>View report</button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </main>
        );
    }

    // ---------- Report ----------
    if (phase === "report") {
        const summary = report?.session?.summary;
        const total = report?.items?.length || 0;
        const weakTopics = [...new Set((report?.items || [])
            .filter((item) => !item.attempt || (typeof item.attempt.score === "number" && item.attempt.score < 60))
            .map((item) => item.question.topic))];
        return (
            <main className="mock-page">
                <header className="mock-header">
                    <div>
                        <h1>Interview report</h1>
                        {report?.session && <p className="muted">{TRACK_LABEL[report.session.track]} · {new Date(report.session.createdAt).toLocaleString()}</p>}
                    </div>
                    <div className="mock-actions">
                        <button type="button" className="mock-primary" onClick={backToSetup}>New interview</button>
                        <Link to="/student/prep" className="mock-link">Practise single questions</Link>
                    </div>
                </header>
                {error && <p className="alert alert--error">{error}</p>}

                {summary && (
                    <section className="mock-summary" aria-label="Summary">
                        <div><b>{summary.answered}/{total}</b><span>answered</span></div>
                        <div><b>{summary.averageScore}%</b><span>average score</span></div>
                        <div><b>{summary.averageWpm || "-"}</b><span>words/min</span></div>
                        <div><b>{summary.totalFillers}</b><span>filler words</span></div>
                        <div><b>{summary.totalLongPauses}</b><span>long pauses</span></div>
                    </section>
                )}
                {summary?.averageWpm > 0 && <p className="muted small">{paceHint(summary.averageWpm)}</p>}

                {report?.items?.map((item, i) => {
                    const local = answers.find((a) => a.questionId === item.question._id);
                    const attempt = item.attempt;
                    return (
                        <article key={item.question._id} className="mock-card mock-item">
                            <p className="mock-meta">Question {i + 1} · {item.question.topic} · {item.question.difficulty}</p>
                            <h3>{item.question.text}</h3>
                            {attempt ? (
                                <>
                                    <p className="mock-score">{attempt.score === null ? <b>Self-review (your own question)</b> : <>Score: <b>{attempt.score}%</b></>}
                                        {attempt.speech && <span className="muted"> · {attempt.speech.wpm} words/min · {attempt.speech.fillers} fillers · {attempt.speech.longPauses} long pauses</span>}
                                    </p>
                                    <p className="mock-transcript">{attempt.answer}</p>
                                    {attempt.feedback?.source === "ai" ? (
                                        <>
                                            {attempt.feedback.gaps.length > 0 && <><p className="label">What to add or fix</p><ul>{attempt.feedback.gaps.map((g) => <li key={g}>{g}</li>)}</ul></>}
                                        </>
                                    ) : (
                                        <>
                                            {attempt.covered?.length > 0 && <><p className="label">Covered</p><ul>{attempt.covered.map((c) => <li key={c}>{c}</li>)}</ul></>}
                                            {attempt.missed?.length > 0 && <><p className="label">Missing</p><ul>{attempt.missed.map((m) => <li key={m}>{m}</li>)}</ul></>}
                                        </>
                                    )}
                                </>
                            ) : (
                                <p className="muted">
                                    {local?.error || (local?.text ? `Too short to score: "${local.text}"` : "No answer was given.")}
                                </p>
                            )}
                            {(attempt?.feedback?.modelAnswer || item.question.modelAnswer) && (
                                <details className="prep-model">
                                    <summary>{item.question.own ? "Your notes" : "Show a model answer"}</summary>
                                    <p>{attempt?.feedback?.source === "ai" && attempt.feedback.modelAnswer ? attempt.feedback.modelAnswer : item.question.modelAnswer}</p>
                                </details>
                            )}
                            {local?.audioUrl && (
                                <div className="mock-audio">
                                    <span className="small">Hear yourself:</span>
                                    <audio controls src={local.audioUrl} />
                                </div>
                            )}
                        </article>
                    );
                })}
                {weakTopics.length > 0 && (
                    <section className="mock-card mock-study">
                        <h3>What to study next</h3>
                        <p className="muted small">Topics where you scored under 60% or did not answer.</p>
                        {weakTopics.map((topic) => (
                            <StudyList key={topic} topic={topic} resources={studyByTopic[topic]} />
                        ))}
                    </section>
                )}
                {answers.length === 0 && report && <p className="muted small">Voice recordings are only kept until you leave the page, so past reports have no replay.</p>}
            </main>
        );
    }

    // ---------- Live interview ----------
    const question = questions[index];
    const limit = session?.timeLimitSec || 90;
    return (
        <main className="mock-page mock-live">
            <div className="mock-live__top">
                <span>Question {index + 1} of {questions.length}</span>
                <button type="button" className="mock-secondary" onClick={() => finishAnswer(true)} disabled={phase === "saving"}>End interview</button>
            </div>
            <section className="mock-card mock-stage">
                <p className="mock-meta">{question?.topic} · {question?.difficulty}</p>
                <h2>{question?.text}</h2>

                {phase === "asking" && (
                    <div className="mock-status">
                        <p>{settings.readAloud ? "Reading the question..." : "Get ready..."}</p>
                        <button type="button" className="mock-secondary" onClick={() => skipReadingRef.current?.()}>Start answering now</button>
                    </div>
                )}

                {phase === "answering" && (
                    <>
                        <div className={`mock-timer ${remaining <= 10 ? "is-low" : ""}`} role="timer" aria-live="off">
                            <span className="mock-rec" aria-hidden="true" /> Recording · {formatTime(remaining)} left
                            <span className="mock-timer__bar"><span style={{ width: `${(remaining / limit) * 100}%` }} /></span>
                        </div>
                        <p className="mock-transcript mock-transcript--live" aria-live="polite">
                            {transcript || <span className="muted">Start speaking. Your words appear here.</span>}
                            {speech.interim && <em> {speech.interim}</em>}
                        </p>
                        {speech.error && <p className="alert alert--error">{speech.error}</p>}
                        <button type="button" className="mock-primary" onClick={() => finishAnswer()}>
                            {index + 1 >= questions.length ? "Finish interview" : "Done, next question"}
                        </button>
                    </>
                )}

                {phase === "saving" && <p className="mock-status">Saving your answer...</p>}
            </section>
            <p className="muted small">Tip: pause briefly to think, then answer in a clear order. Definition first, then why it matters, then an example.</p>
        </main>
    );
};

export default Mock;
