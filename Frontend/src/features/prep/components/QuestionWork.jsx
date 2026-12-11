import { useCallback, useEffect, useState } from "react";
import { submitPrepAnswerAPI, getPrepAttemptsAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import { useSpeechAnswer, paceHint } from "../hooks/useSpeechAnswer";
import StudyList from "./StudyList";
import RevisionSheet from "./RevisionSheet";
import StoryHints from "./StoryHints";

// Answering one question: the question, the answer box (typed or spoken), the score and the model answer.
// Used by both the practice session and the browse-all view. Mount it with key={question._id}.
const QuestionWork = ({ question, catalog, stories, onScored, children }) => {
    const [answer, setAnswer] = useState("");
    const [result, setResult] = useState(null);
    const [revealedAnswer, setRevealedAnswer] = useState("");
    const [history, setHistory] = useState([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    // Spoken words are appended to the answer box, so students can speak, then fix the text by hand
    const appendSpoken = useCallback((text) => {
        setAnswer((prev) => (prev.trim() ? `${prev.trimEnd()} ${text}` : text));
    }, []);
    const speech = useSpeechAnswer(appendSpoken);
    const { reset: resetSpeech } = speech;

    useEffect(() => {
        resetSpeech();
        getPrepAttemptsAPI(question._id).then(setHistory).catch(() => setHistory([]));
    }, [question._id, resetSpeech]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (speech.listening) speech.stop();
        setBusy(true);
        setError("");
        try {
            const data = await submitPrepAnswerAPI(question._id, answer, speech.metrics || undefined);
            setResult(data.attempt);
            setRevealedAnswer(data.question?.modelAnswer || "");
            // The numbers are saved with this attempt; start the next attempt fresh
            resetSpeech();
            getPrepAttemptsAPI(question._id).then(setHistory).catch(() => {});
            onScored?.(question, data.attempt);
        } catch (err) {
            setError(getErrorMessage(err, "Could not score your answer"));
        } finally {
            setBusy(false);
        }
    };

    const companyNames = question.companies.map((slug) => catalog.companies.find((c) => c.slug === slug)?.name || slug);

    return (
        <div className="prep-work">
            {question.own && <p className="prep-own">From your interview experiences: {question.source?.replace("Interview experience: ", "")}</p>}
            <p className="prep-meta">{question.topic} · {question.difficulty}{companyNames.length ? ` · relevant to ${companyNames.join(", ")}` : ""}</p>
            <h2>{question.text}</h2>
            {question.storyTags?.length > 0 && <StoryHints stories={stories} tags={question.storyTags} />}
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
                {error && <p className="alert alert--error">{error}</p>}
                <textarea id="answer" rows={7} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Explain it in your own words, as you would in the interview." />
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
                    <span className="prep-form__actions">
                        {children}
                        <button type="submit" className="prep-submit" disabled={busy || answer.trim().length < 20}>
                            {busy ? "Scoring..." : "Score my answer"}
                        </button>
                    </span>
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

            <RevisionSheet topic={question.topic} sheet={catalog.revisionByTopic?.[question.topic]} />
            <StudyList topic={question.topic} resources={catalog.studyByTopic?.[question.topic]} />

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
        </div>
    );
};

export default QuestionWork;
