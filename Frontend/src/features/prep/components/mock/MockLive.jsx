import { useCallback, useEffect, useRef, useState } from "react";
import { answerMockTurnAPI } from "../../services/prep.api";
import { getErrorMessage } from "../../../services/api";
import { useSpeechAnswer } from "../../hooks/useSpeechAnswer";
import { speakText, stopSpeaking, canSpeak } from "../../hooks/speakText";
import CameraView from "./CameraView";
import { formatTime } from "./mockFormat";

// Typing is slower than speaking, so typed answers get longer
const TYPING_FACTOR = 2;

// One question from start to finish: listen, think, answer, save.
// The parent gives this component a key per question, so its state starts fresh each time.
const Question = ({ sessionId, turn, level, options, mic, stageRef, onSaved, onEndRequested, ending }) => {
    const voice = options.input === "voice";
    const limit = level.timeLimitSec * (voice ? 1 : TYPING_FACTOR);
    const speakable = options.readAloud && canSpeak();

    const [stage, setStage] = useState(speakable ? "listening" : "thinking"); // listening | thinking | answering | saving | failed
    const [think, setThink] = useState(level.thinkSec);
    const [remaining, setRemaining] = useState(limit);
    const [text, setText] = useState("");
    const [shown, setShown] = useState(!(level.hideText && speakable));
    const [error, setError] = useState("");
    const pending = useRef(null);
    const busy = useRef(false);

    const append = useCallback((said) => setText((prev) => (prev ? `${prev} ${said}` : said)), []);
    const speech = useSpeechAnswer(append);
    const { start: startSpeech, stop: stopSpeech } = speech;
    const { start: startAudio, stop: stopAudio } = mic;

    // The parent needs to know whether an answer is in progress when the student ends the interview
    useEffect(() => { stageRef.current = stage; }, [stage, stageRef]);

    useEffect(() => {
        if (!speakable) return undefined;
        let cancelled = false;
        speakText(turn.text).then(() => { if (!cancelled) setStage((s) => (s === "listening" ? "thinking" : s)); });
        return () => { cancelled = true; stopSpeaking(); };
    }, [turn.text, speakable]);

    const begin = useCallback(() => {
        stopSpeaking();
        if (voice) { startSpeech(); startAudio(); }
        setStage("answering");
    }, [voice, startSpeech, startAudio]);

    const send = useCallback(async () => {
        setStage("saving");
        setError("");
        try {
            const view = await answerMockTurnAPI(sessionId, turn._id, pending.current.answer, pending.current.speech);
            onSaved(view, turn._id, pending.current.audioUrl);
        } catch (err) {
            setError(getErrorMessage(err, "Could not save this answer"));
            setStage("failed");
            busy.current = false;
        }
    }, [sessionId, turn._id, onSaved]);

    const submit = useCallback(async () => {
        if (busy.current) return;
        busy.current = true;
        setStage("saving");
        stopSpeaking();
        let answer = text;
        let metrics;
        let audioUrl = null;
        if (voice) {
            const [spoken, url] = await Promise.all([stopSpeech(), stopAudio()]);
            answer = spoken.text;
            metrics = spoken.metrics || undefined;
            audioUrl = url;
        }
        pending.current = { answer, speech: metrics, audioUrl };
        await send();
    }, [text, voice, stopSpeech, stopAudio, send]);

    // Thinking time, then the answer timer
    useEffect(() => {
        if (stage !== "thinking" && stage !== "answering") return undefined;
        const tick = stage === "thinking" ? setThink : setRemaining;
        const timer = setInterval(() => tick((n) => n - 1), 1000);
        return () => clearInterval(timer);
    }, [stage]);

    useEffect(() => { if (stage === "thinking" && think <= 0) begin(); }, [stage, think, begin]);
    useEffect(() => { if (stage === "answering" && remaining <= 0) submit(); }, [stage, remaining, submit]);

    // "End interview" first saves what has been said, then the parent finishes
    useEffect(() => {
        if (ending && stage === "answering") submit();
    }, [ending, stage, submit]);

    return (
        <section className="mock-card mock-stage">
            <p className="mock-meta">
                {turn.round}{turn.kind === "followup" ? " · Cross-question" : ""} · {turn.topic}
            </p>
            {shown
                ? <h2>{turn.text}</h2>
                : (
                    <div className="mock-status">
                        <p>Listen to the question. It is not written on screen at this level.</p>
                        <button type="button" className="mock-secondary" onClick={() => setShown(true)}>Show it</button>
                        <button type="button" className="mock-secondary" onClick={() => speakText(turn.text)}>Say it again</button>
                    </div>
                )}

            {(stage === "listening" || stage === "thinking") && (
                <div className="mock-status">
                    <p>{stage === "listening" ? "The interviewer is asking..." : `Think: ${think}s`}</p>
                    <button type="button" className="mock-primary" onClick={begin}>Start answering</button>
                </div>
            )}

            {stage === "answering" && (
                <>
                    <div className={`mock-timer ${remaining <= 10 ? "is-low" : ""}`} role="timer" aria-live="off">
                        <span className="mock-rec" aria-hidden="true" /> {voice ? "Recording" : "Answering"} · {formatTime(remaining)} left
                        <span className="mock-timer__bar"><span style={{ width: `${(remaining / limit) * 100}%` }} /></span>
                    </div>
                    {voice ? (
                        <p className="mock-transcript mock-transcript--live" aria-live="polite">
                            {text || <span className="muted">Start speaking. Your words appear here.</span>}
                            {speech.interim && <em> {speech.interim}</em>}
                        </p>
                    ) : (
                        <textarea className="mock-answer" rows={7} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)}
                            aria-label="Your answer" placeholder="Type your answer as you would say it" autoFocus />
                    )}
                    {speech.error && <p className="alert alert--error">{speech.error}</p>}
                    <button type="button" className="mock-primary" onClick={submit}>Done, next</button>
                </>
            )}

            {stage === "saving" && <p className="mock-status" role="status">The interviewer is considering your answer...</p>}
            {stage === "failed" && (
                <>
                    <p className="alert alert--error" role="alert">{error}</p>
                    <div className="mock-actions">
                        <button type="button" className="mock-primary" onClick={() => { busy.current = true; send(); }}>Try saving again</button>
                        <button type="button" className="mock-secondary" onClick={onEndRequested}>Finish without it</button>
                    </div>
                </>
            )}
        </section>
    );
};

const MockLive = ({ view, options, mic, onSaved, onFinish }) => {
    const [ending, setEnding] = useState(false);
    const stageRef = useRef("");
    const { session, settings: level, turns } = view;
    const index = turns.findIndex((t) => !t.answered && !t.skipped);
    const turn = turns[index];

    useEffect(() => () => stopSpeaking(), []);

    // Nothing left to ask
    useEffect(() => { if (!turn) onFinish(); }, [turn, onFinish]);

    const saved = useCallback((next, turnId, audioUrl) => {
        onSaved(next, turnId, audioUrl);
        if (ending) onFinish();
    }, [ending, onSaved, onFinish]);

    const end = () => {
        if (!window.confirm("End the interview now? Questions you have not answered count as unanswered.")) return;
        setEnding(true);
        // An answer in progress (or being saved) is saved first, then the interview finishes. Otherwise finish now.
        if (!["answering", "saving"].includes(stageRef.current)) onFinish();
    };

    if (!turn) return <main className="mock-page"><p className="muted" role="status">Preparing your scorecard...</p></main>;

    return (
        <main className="mock-page mock-live">
            <div className="mock-live__top">
                <span>Question {index + 1} of {turns.length}</span>
                <button type="button" className="mock-secondary" onClick={end} disabled={ending}>End interview</button>
            </div>
            <div className={options.camera ? "mock-live__body" : undefined}>
                <Question key={turn._id} sessionId={session._id} turn={turn} level={level} options={options} mic={mic} stageRef={stageRef}
                    onSaved={saved} onEndRequested={onFinish} ending={ending} />
                {options.camera && <CameraView />}
            </div>
            <p className="muted small">Answer in a clear order: say what it is, why it matters, then an example. If you do not know, say what you do know.</p>
        </main>
    );
};

export default MockLive;
