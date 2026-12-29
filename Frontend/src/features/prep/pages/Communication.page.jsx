import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getCommTodayAPI, getCommSummaryAPI, saveCommEntryAPI, deleteCommEntryAPI } from "../services/prep.api";
import { getErrorMessage } from "../../services/api";
import { localDate } from "../localDate";
import { useEyeCamera } from "../useEyeCamera";
import { useAuth } from "../../auth/hooks/useAuth";
import { addVideo, freeSpace, listVideos, storeError } from "../videoStore";
import { videoProblem } from "../videoRules";
import { fixLength } from "../fixLength";
import AnswerHelp from "../AnswerHelp";
import MyVideos from "../MyVideos";
import "../plan.scss";

const SKILLS = [
    ["clarity", "Clarity", "Short, clear sentences", "A steady pace of 130 to 150 words a minute"],
    ["structure", "Structure", "The parts a good answer has", "The parts a good answer has"],
    ["fluency", "Fluency", "Few filler words", "Few fillers, pauses and repeated words"],
    ["vocabulary", "Vocabulary", "Exact, varied words", "Exact, varied words"],
];
const MAX_SECONDS = 180;
const MIN_SECONDS = 15;
const PAUSE_MS = 2500;
// The browser reports a phrase only after it is spoken, so the first phrase and the last are not inside first-to-last: allow for them
const LEAD_IN_SECONDS = 1.5;
const spokenSeconds = (s) => (s.first ? Math.round((s.last - s.first) / 1000 + LEAD_IN_SECONDS) : 0);
const shortDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const band = (n) => (n === null || n === undefined ? "none" : n >= 75 ? "good" : n >= 50 ? "mid" : "low");
const wordCount = (text) => (text.match(/\S+/g) || []).length;
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
// Looked up when the button is pressed, so a browser without speech support never breaks the page
const speechApi = () => (typeof window === "undefined" ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);

// A recording format this browser can play back (Chrome and Edge make webm, Safari makes mp4)
const AUDIO_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
const VIDEO_TYPES = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
const pickMime = (video) => (typeof MediaRecorder === "undefined" ? "" : (video ? VIDEO_TYPES : AUDIO_TYPES).find((t) => MediaRecorder.isTypeSupported(t)) || "");

const Replay = ({ url, video }) => (
    <div className="cm-replay">
        {video
            ? <video className="cm-replay__video" controls playsInline src={url} preload="metadata" onLoadedMetadata={fixLength} aria-label="Your recorded answer" />
            : <audio controls src={url} preload="metadata" onLoadedMetadata={fixLength} aria-label="Your recorded answer" />}
        <p className="pl-hint">
            {video
                ? "Watch once with the sound on, then once with the sound off. Notice: where your eyes drop or wander, any \"um\" or \"uh\" the browser did not write down, places you rushed, your posture, and where you lost your point."
                : "Listen once with your eyes closed. The text cannot show everything, so notice: any \"um\" or \"uh\" the browser did not write down, places you rushed, a flat or quiet voice, and where you lost your point."}
        </p>
        <p className="pl-hint">This recording stays in your browser. It is not uploaded, and it is gone when you leave this page or record again{video ? ", unless you save it to My videos after your feedback" : ""}.</p>
    </div>
);

// Keeps the recorded answer in the browser's own storage, with its score, so it can be compared later
const SaveVideo = ({ url, entry, userId, onSaved }) => {
    const [state, setState] = useState("idle"); // idle, saving, saved
    const [error, setError] = useState("");
    const save = async () => {
        setState("saving"); setError("");
        try {
            const blob = await (await fetch(url)).blob();
            const problem = videoProblem(blob, await freeSpace());
            if (problem) { setError(problem); setState("idle"); return; }
            await addVideo(userId, blob, { day: entry.day, title: entry.prompt, score: entry.scores.overall, eye: entry.eye?.percent ?? null });
            setState("saved");
            onSaved();
        } catch (e) { setError(storeError(e)); setState("idle"); }
    };
    return (
        <div className="cm-camera">
            {state === "saved"
                ? <p className="pl-hint cm-ok" role="status">Saved to My videos below, only in this browser.</p>
                : <button type="button" className="pl-secondary" onClick={save} disabled={state === "saving"}>{state === "saving" ? "Saving..." : "Save this video"}</button>}
            {error && <p className="alert alert-error" role="alert">{error}</p>}
        </div>
    );
};

const Bar = ({ value }) => (
    <span className="cm-bar" aria-hidden="true"><span className={`cm-bar__fill cm-${band(value)}`} style={{ width: `${value ?? 0}%` }} /></span>
);

const Feedback = ({ result, replayUrl, replayVideo, userId, onVideoSaved }) => {
    const { entry, parts } = result;
    const spoken = entry.mode === "spoken";
    const m = entry.metrics;
    return (
        <section className="pl-card cm-feedback" aria-label="Your feedback" aria-live="polite">
            <div className="cm-overall"><strong>{entry.scores.overall}</strong><span>out of 100</span></div>
            <div className="cm-scores">
                {SKILLS.map(([key, label, typedNote, spokenNote]) => (
                    <div key={key} className="cm-score">
                        <span className="cm-score__label">{label} <em>{entry.scores[key]}</em></span>
                        <Bar value={entry.scores[key]} />
                        <span className="pl-hint">{spoken ? spokenNote : typedNote}</span>
                    </div>
                ))}
            </div>
            <p className="cm-focus"><strong>Fix this next time:</strong> {entry.focus}</p>
            {spoken && entry.eye && (
                <div className="cm-eye">
                    <strong>Eye contact{entry.eye.percent === null ? "" : `: ${entry.eye.percent}% looking at the camera`}</strong>
                    <p>{entry.eye.advice}</p>
                    <p className="pl-hint">This is an estimate from your head and eye position, compared with where you looked when you calibrated. It cannot tell reading from thinking, and glasses or dim light make it less exact. It is not part of the overall score.</p>
                </div>
            )}
            {spoken && replayUrl && <Replay url={replayUrl} video={replayVideo} />}
            {spoken && replayUrl && replayVideo && userId && <SaveVideo key={replayUrl} url={replayUrl} entry={entry} userId={userId} onSaved={onVideoSaved} />}
            <ul className="cm-parts">
                {parts.map((p) => <li key={p.label} className={p.has ? "cm-yes" : "cm-no"}>{p.has ? "Has" : "Missing"}: {p.label}</li>)}
            </ul>
            <p className="pl-hint">
                {m.words} words{spoken && m.wpm ? `, ${m.wpm} words a minute` : ""}
                {spoken && <>, {m.pauses} long pause{m.pauses === 1 ? "" : "s"}{m.pauses ? ` (longest ${m.longestPause} s)` : ""}{m.repeats ? `, ${m.repeats} repeated word${m.repeats === 1 ? "" : "s"}` : ""}</>}.
                {entry.fillers.length > 0 && <> Fillers: {entry.fillers.map((f) => `${f.word} x${f.count}`).join(", ")}.</>}
                {entry.weak.length > 0 && <> Weak words: {entry.weak.map((f) => `${f.word} x${f.count}`).join(", ")}.</>}
            </p>
            {spoken && <p className="pl-hint">The browser often leaves out "um" and "uh" when it turns speech into text, so filler words may be undercounted. Pauses and pace are measured from your timing.</p>}
            <p className="pl-hint">These scores come from simple rules. They cannot tell whether your content is correct or convincing, so ask a friend or a teacher to listen too.</p>
            <AnswerHelp promptId={entry.promptId} startOpen />
        </section>
    );
};

// Records speech with the browser's built-in recognition and measures pace and pauses while it listens
const Speaker = ({ minWords, disabled, onScore, onError, cam, onPhase }) => {
    const [phase, setPhase] = useState("idle"); // idle, calibrating, recording, review
    const [shown, setShown] = useState("");
    const [elapsed, setElapsed] = useState(0);
    const [transcript, setTranscript] = useState("");
    const rec = useRef(null);
    const live = useRef(false);
    const base = useRef("");
    const cur = useRef("");
    const stats = useRef({ first: 0, last: 0, pauses: 0, longest: 0 });
    const started = useRef(0);
    const timer = useRef(null);
    const recorder = useRef(null);
    const chunks = useRef([]);
    const urlRef = useRef("");
    const handedOff = useRef(false);
    const [audioUrl, setAudioUrl] = useState("");
    const [audioNote, setAudioNote] = useState("");
    const [videoReplay, setVideoReplay] = useState(false);
    const eyeRef = useRef(null);
    const mounted = useRef(true);
    // Kept current during render, not after it, so a click right after the camera turns ready still sees it
    const camRef = useRef(cam);
    camRef.current = cam;
    useEffect(() => { onPhase?.(phase); }, [phase, onPhase]);

    const dropAudio = useCallback(() => {
        if (urlRef.current && !handedOff.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = ""; handedOff.current = false; setAudioUrl("");
    }, []);

    // Records the same microphone in the browser so the student can listen back. Nothing is sent anywhere.
    const startRecorder = async () => {
        setAudioNote("");
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setAudioNote("Replay is not available in this browser."); return; }
        try {
            const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (!live.current) { mic.getTracks().forEach((t) => t.stop()); return; } // Stop was pressed while the browser asked for permission
            // With the camera on, the replay is a video of the answer; the camera's own stream is kept running for the next answer
            const withVideo = camRef.current.status === "ready" && Boolean(camRef.current.stream) && Boolean(pickMime(true));
            const tracks = withVideo ? [...mic.getAudioTracks(), ...camRef.current.stream.getVideoTracks()] : mic.getAudioTracks();
            const type = pickMime(withVideo);
            const mr = new MediaRecorder(new MediaStream(tracks), type ? { mimeType: type, audioBitsPerSecond: 32000, ...(withVideo ? { videoBitsPerSecond: 400000 } : {}) } : undefined);
            chunks.current = [];
            mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.current.push(e.data); };
            mr.onstop = () => {
                mic.getTracks().forEach((t) => t.stop());
                const blob = new Blob(chunks.current, { type: mr.mimeType || type || (withVideo ? "video/webm" : "audio/webm") });
                chunks.current = [];
                if (blob.size) { const u = URL.createObjectURL(blob); urlRef.current = u; setVideoReplay(withVideo); setAudioUrl(u); }
                else setAudioNote("Replay is not available: no sound was recorded.");
            };
            mr.start(1000);
            recorder.current = mr;
        } catch {
            setAudioNote("Replay is not available on this device (the microphone could not be shared with the recording).");
        }
    };

    const finish = useCallback(() => {
        clearInterval(timer.current);
        setTranscript(`${base.current} ${cur.current}`.replace(/\s+/g, " ").trim());
        setPhase("review");
    }, []);

    const stop = useCallback(() => {
        live.current = false;
        if (camRef.current.status === "ready" && !eyeRef.current) eyeRef.current = camRef.current.end();
        try { if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop(); } catch { /* already stopped */ }
        if (rec.current) { try { rec.current.stop(); } catch { finish(); } } else finish();
    }, [finish]);

    useEffect(() => () => {
        mounted.current = false;
        live.current = false; clearInterval(timer.current);
        camRef.current.end();
        try { rec.current?.abort(); } catch { /* already stopped */ }
        try { if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop(); } catch { /* already stopped */ }
        if (urlRef.current && !handedOff.current) URL.revokeObjectURL(urlRef.current);
    }, []);

    const start = async () => {
        const Api = speechApi();
        if (!Api) return onError("This browser cannot turn speech into text. Use Chrome or Edge, or type your answer instead.");
        onError("");
        dropAudio();
        base.current = ""; cur.current = ""; setShown(""); setTranscript(""); setElapsed(0);
        stats.current = { first: 0, last: 0, pauses: 0, longest: 0 };
        eyeRef.current = null;
        const useEyes = camRef.current.status === "ready";
        if (useEyes) {
            // Two seconds of looking straight at the lens teaches the tracker what "looking at the camera" is for this student
            setPhase("calibrating");
            const seen = await camRef.current.calibrate();
            if (!mounted.current) return;
            if (!seen) { setPhase("idle"); return onError("The camera could not see your face. Sit facing it with light on your face and keep your whole face in the picture, then try again, or turn the camera off."); }
        }

        const make = () => {
            const r = new Api();
            r.lang = "en-IN"; r.continuous = true; r.interimResults = true;
            r.onresult = (e) => {
                const now = Date.now();
                const s = stats.current;
                if (!s.first) s.first = now;
                else if (now - s.last > PAUSE_MS) { s.pauses += 1; s.longest = Math.max(s.longest, now - s.last); }
                s.last = now;
                let fin = ""; let interim = "";
                for (let i = 0; i < e.results.length; i++) {
                    if (e.results[i].isFinal) fin += `${e.results[i][0].transcript} `; else interim += e.results[i][0].transcript;
                }
                cur.current = fin;
                setShown(`${base.current} ${fin} ${interim}`.replace(/\s+/g, " ").trim());
            };
            r.onerror = (e) => {
                if (e.error === "no-speech" || e.error === "aborted") return;
                live.current = false;
                onError(e.error === "not-allowed" || e.error === "service-not-allowed"
                    ? "The microphone is blocked. Allow it from the address bar, or type your answer instead."
                    : e.error === "audio-capture" ? "No microphone was found."
                        : e.error === "network" ? "The browser's speech service could not be reached. Check your internet connection, or type instead."
                            : `Speech recognition stopped (${e.error}).`);
            };
            r.onend = () => {
                // The browser stops after a long silence; carry on listening until the student presses Stop
                if (live.current) { base.current = `${base.current} ${cur.current}`; cur.current = ""; try { r.start(); return; } catch { /* fall through */ } }
                finish();
            };
            return r;
        };

        rec.current = make();
        live.current = true;
        started.current = Date.now();
        try { rec.current.start(); } catch { live.current = false; return onError("Could not start the microphone. Try again."); }
        setPhase("recording");
        if (useEyes) camRef.current.begin();
        startRecorder();
        timer.current = setInterval(() => {
            const s = Math.round((Date.now() - started.current) / 1000);
            setElapsed(s);
            if (s >= MAX_SECONDS) stop();
        }, 500);
    };

    const score = () => {
        const s = stats.current;
        handedOff.current = Boolean(urlRef.current);
        onScore({ text: transcript, mode: "spoken", seconds: spokenSeconds(s), pauses: s.pauses, longestPause: Math.round(s.longest / 100) / 10, eye: eyeRef.current }, urlRef.current, videoReplay);
    };

    const again = () => { dropAudio(); eyeRef.current = null; setAudioNote(""); setPhase("idle"); setTranscript(""); setShown(""); setElapsed(0); };
    const s = stats.current;
    const spokeFor = spokenSeconds(s);
    const words = wordCount(transcript);
    const ready = words >= minWords && spokeFor >= MIN_SECONDS;

    return (
        <div className="cm-speaker">
            {phase === "idle" && (
                <>
                    <button type="button" className="cm-mic" onClick={start} disabled={disabled} aria-label="Start speaking">
                        <span aria-hidden="true">&#127908;</span> Start speaking
                    </button>
                    <p className="pl-hint">Take a few seconds to think, then press the button and answer out loud for 30 to 90 seconds. You can stop whenever you are done.</p>
                </>
            )}
            {phase === "calibrating" && <p className="cm-calibrate" role="status">Look straight at the camera lens, the tiny dot on your screen's edge, for a moment...</p>}
            {phase === "recording" && (
                <>
                    <button type="button" className="cm-mic cm-mic--live" onClick={stop} aria-label="Stop speaking">
                        <span className="cm-dot" aria-hidden="true" /> Stop ({clock(elapsed)})
                    </button>
                    <p className="cm-live" aria-live="off">{shown || "Listening... start speaking."}</p>
                </>
            )}
            {phase === "review" && (
                <>
                    <p className="pl-hint">This is what the browser heard. Fix any word it got wrong, then get your feedback. Your pace and pauses were measured while you spoke.</p>
                    {audioUrl ? <Replay url={audioUrl} video={videoReplay} /> : audioNote && <p className="pl-hint">{audioNote}</p>}
                    <textarea value={transcript} rows={7} maxLength={3000} onChange={(e) => setTranscript(e.target.value)} aria-label="What you said" />
                    <div className="cm-actions">
                        <span className={`pl-hint ${ready ? "cm-ok" : ""}`}>
                            {words} words, spoke for {spokeFor} s {ready ? "" : `(needs ${minWords}+ words and ${MIN_SECONDS}+ seconds)`}
                        </span>
                        <button type="button" className="pl-secondary" onClick={again}>Record again</button>
                        <button type="button" className="pl-primary" onClick={score} disabled={!ready || disabled}>{disabled ? "Scoring..." : "Get feedback"}</button>
                    </div>
                </>
            )}
        </div>
    );
};

const Communication = () => {
    const { user } = useAuth();
    const userId = user?._id;
    const [day] = useState(() => localDate());
    const [videos, setVideos] = useState([]);
    const [videoError, setVideoError] = useState("");
    const [today, setToday] = useState(null);
    const [summary, setSummary] = useState(null);
    const [skip, setSkip] = useState(0);
    const [typed, setTyped] = useState(false);
    const [text, setText] = useState("");
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [round, setRound] = useState(0); // changes to reset the recorder for a new prompt
    const [replay, setReplay] = useState("");
    const [replayVideo, setReplayVideo] = useState(false);
    const [recording, setRecording] = useState(false);
    const cam = useEyeCamera();
    const onPhase = useCallback((ph) => setRecording(ph === "recording" || ph === "calibrating"), []);
    const replayRef = useRef("");
    // The page owns the recording once it is scored, so it can be played beside the feedback; free it when replaced
    const keepReplay = useCallback((url, video = false) => {
        if (replayRef.current && replayRef.current !== url) URL.revokeObjectURL(replayRef.current);
        replayRef.current = url || ""; setReplay(url || ""); setReplayVideo(Boolean(url) && video);
    }, []);
    useEffect(() => () => { if (replayRef.current) URL.revokeObjectURL(replayRef.current); }, []);

    const loadSummary = useCallback(() => getCommSummaryAPI(day).then(setSummary).catch((e) => setError(getErrorMessage(e, "Could not load your tracker"))), [day]);
    const loadToday = useCallback((n) => getCommTodayAPI(day, n).then(setToday).catch((e) => setError(getErrorMessage(e, "Could not load today's prompt"))), [day]);

    const loadVideos = useCallback(() => (userId
        ? listVideos(userId).then((v) => { setVideos(v); setVideoError(""); }).catch((e) => setVideoError(storeError(e)))
        : Promise.resolve()), [userId]);

    useEffect(() => { loadVideos(); }, [loadVideos]);
    useEffect(() => { loadToday(0); loadSummary(); }, [loadToday, loadSummary]);
    useEffect(() => { if (!speechApi()) setTyped(true); }, []);

    const another = () => {
        if (text.trim() && !window.confirm("Start a different prompt? What you typed will be cleared.")) return;
        const n = skip + 1;
        setSkip(n); setText(""); setResult(null); keepReplay(""); setError(""); setRound((r) => r + 1);
        loadToday(n);
    };

    const save = async (payload, audio = "", video = false) => {
        setError(""); setBusy(true);
        try {
            const saved = await saveCommEntryAPI({ day, promptId: today.prompt.id, ...payload });
            keepReplay(audio, video); setResult(saved); setText(""); setRound((r) => r + 1);
            await Promise.all([loadSummary(), loadToday(skip)]);
        } catch (err) { setError(getErrorMessage(err, "Could not save your answer")); }
        finally { setBusy(false); }
    };

    const remove = async (id) => {
        if (!window.confirm("Delete this answer? Your streak and scores will update.")) return;
        try { await deleteCommEntryAPI(id); await Promise.all([loadSummary(), loadToday(skip)]); }
        catch (err) { setError(getErrorMessage(err, "Could not delete")); }
    };

    const p = today?.prompt;
    const words = wordCount(text);
    const enough = p && words >= p.minWords;
    const full = today?.remainingToday === 0;

    return (
        <div className="pl-page">
            <header className="pl-top">
                <div>
                    <h1>Daily communication</h1>
                    <p className="muted">One question a day. Answer it out loud, get feedback on your pace, pauses, filler words and structure, and watch the tracker to see whether you are improving.</p>
                </div>
                <span className="pl-links"><Link to="/student/prep" className="pl-link">Practice</Link><Link to="/student/mock" className="pl-link">Mock interview</Link></span>
            </header>
            {error && <p className="alert alert-error" role="alert">{error}</p>}

            {summary && (
                <section className="cm-stats" aria-label="Your progress">
                    <div className="pl-card"><strong>{summary.streak}</strong><span>day streak{summary.streak > 0 && !summary.practisedToday ? " (practise today to keep it)" : ""}</span></div>
                    <div className="pl-card"><strong>{summary.bestStreak}</strong><span>best streak</span></div>
                    <div className="pl-card"><strong>{summary.daysPracticed}</strong><span>days practised</span></div>
                    <div className="pl-card"><strong>{summary.change === null ? "-" : `${summary.change > 0 ? "+" : ""}${summary.change}`}</strong><span>score vs last week</span></div>
                </section>
            )}

            {result && <Feedback result={result} replayUrl={replay} replayVideo={replayVideo} userId={userId} onVideoSaved={loadVideos} />}

            {p && (
                <section className="pl-card" aria-label="Today's question">
                    <div className="cm-promptline">
                        <span className="cm-kind">{p.label}</span>
                        <span className="pl-hint">{today.doneToday} of {today.maxPerDay} answers saved today</span>
                    </div>
                    <h2 className="cm-prompt">{p.text}</h2>
                    <p className="pl-hint">{p.hint}</p>

                    {full && <p className="pl-hint">You have saved all {today.maxPerDay} answers for today. Come back tomorrow.</p>}

                    {!full && !typed && (
                        <div className="cm-camera">
                            {cam.status === "off" && <button type="button" className="cm-link" onClick={cam.turnOn}>Use the camera to practise eye contact</button>}
                            {cam.status === "starting" && <span className="pl-hint" role="status">Starting the camera and loading the face tracker. The first time takes a few seconds...</span>}
                            {cam.status === "ready" && <button type="button" className="cm-link" onClick={cam.turnOff} disabled={recording}>Turn the camera off</button>}
                            {cam.note && <p className="alert alert-error" role="alert">{cam.note}</p>}
                            {cam.status !== "off" && <video ref={cam.videoRef} className="cm-preview" muted playsInline aria-label="Your camera preview" />}
                            {cam.status === "ready" && <p className="pl-hint">Put the camera at eye level with light on your face. When you press Start speaking, you will look at the camera lens for a moment so it learns your position. Then speak to the lens as if it were the interviewer's eyes. Your video stays on this device: it is never uploaded, and it is kept only if you press "Save this video".</p>}
                        </div>
                    )}
                    {!full && !typed && <Speaker key={round} minWords={p.minWords} disabled={busy} onScore={save} onError={setError} cam={cam} onPhase={onPhase} />}

                    {!full && typed && (
                        <form onSubmit={(e) => { e.preventDefault(); save({ text, mode: "typed" }); }}>
                            <textarea value={text} rows={8} maxLength={3000} onChange={(e) => setText(e.target.value)} aria-label="Your answer" placeholder="Write the answer as you would say it out loud." />
                            <div className="cm-actions">
                                <span className={`pl-hint ${enough ? "cm-ok" : ""}`}>{words} words (at least {p.minWords})</span>
                                <button type="submit" className="pl-primary" disabled={busy || !enough}>{busy ? "Scoring..." : "Get feedback"}</button>
                            </div>
                        </form>
                    )}

                    <AnswerHelp key={p.id} promptId={p.id} />
                    <div className="cm-actions">
                        <button type="button" className="pl-secondary" onClick={another} disabled={busy}>Another question</button>
                        {speechApi() && <button type="button" className="cm-link" onClick={() => { setTyped(!typed); setError(""); }}>{typed ? "Speak instead" : "Can't use the microphone? Type instead"}</button>}
                    </div>
                    {!speechApi() && <p className="pl-hint">This browser cannot turn speech into text, so you can only type here. Open the app in Chrome or Edge to practise speaking.</p>}
                    {!typed && <p className="pl-hint">Privacy: our server never gets your voice, only the text. But the browser's own speech service listens to you to make that text; in Chrome that service is run by Google, and the audio goes to it over the internet.</p>}
                </section>
            )}

            {userId && <MyVideos userId={userId} videos={videos} loadError={videoError} onChange={loadVideos} />}

            {summary && (
                <>
                    <section className="pl-card" aria-label="Last 28 days">
                        <h2>Last 28 days</h2>
                        <div className="cm-calendar">
                            {summary.calendar.map((c) => (
                                <span key={c.day} className={`cm-day cm-${band(c.overall)}`} title={`${shortDate(c.day)}: ${c.count ? `${c.count} answer${c.count > 1 ? "s" : ""}, average ${c.overall}` : "no practice"}`}>{c.day.slice(8)}</span>
                            ))}
                        </div>
                        <p className="pl-hint">Green is 75 or more, amber 50 or more, red below 50. Grey means no practice.</p>
                    </section>

                    <section className="pl-card" aria-label="Weekly trend">
                        <h2>Weekly trend</h2>
                        {summary.weakest && <p className="cm-focus">Your weakest skill in the last two weeks is <strong>{SKILLS.find((s) => s[0] === summary.weakest)[1]}</strong> ({summary.skillAvg[summary.weakest]}). Work on that first.</p>}
                        <div className="cm-weeks">
                            {summary.weeks.map((w) => (
                                <div key={w.from} className="cm-week" title={`${shortDate(w.from)} to ${shortDate(w.to)}: ${w.entries} answers`}>
                                    <span className="cm-week__bar"><span className={`cm-bar__fill cm-${band(w.overall)}`} style={{ height: `${w.overall ?? 0}%` }} /></span>
                                    <span className="cm-week__n">{w.overall ?? "-"}</span>
                                    <span className="pl-hint">{shortDate(w.from)}</span>
                                </div>
                            ))}
                        </div>
                        <p className="pl-hint">Each bar is the average overall score for seven days. A week with no practice shows a dash.</p>
                    </section>

                    <section className="pl-card" aria-label="Your answers">
                        <h2>Your recent answers</h2>
                        {summary.recent.length === 0 && <p className="muted">Nothing yet. Answer today's question above.</p>}
                        <ul className="cm-recent">
                            {summary.recent.map((r) => (
                                <li key={r._id}>
                                    <details>
                                        <summary><span className="cm-recent__score">{r.scores.overall}</span> <span>{r.prompt}</span> <span className="pl-hint">{shortDate(r.day)}{r.mode === "spoken" ? " (spoken)" : ""}{r.eye && r.eye.percent !== null ? `, eye contact ${r.eye.percent}%` : ""}</span></summary>
                                        <p className="cm-text">{r.text}</p>
                                        <p className="cm-focus"><strong>Fix:</strong> {r.focus}</p>
                                        <button type="button" className="pl-x" onClick={() => remove(r._id)} aria-label="Delete this answer">Delete</button>
                                    </details>
                                </li>
                            ))}
                        </ul>
                        <p className="pl-hint">Only you can see your answers.</p>
                    </section>
                </>
            )}
        </div>
    );
};

export default Communication;
