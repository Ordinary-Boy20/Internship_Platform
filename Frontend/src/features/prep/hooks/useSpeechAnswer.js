import { useCallback, useEffect, useRef, useState } from "react";

// Filler words and phrases counted in a spoken answer. Browser speech recognition often drops
// "um" and "uh" from the transcript, so those counts are usually low; the phrase fillers are caught reliably.
const FILLERS = ["um", "umm", "uh", "uhh", "er", "hmm", "you know", "basically", "actually", "i mean", "kind of", "sort of", "like"];
const LONG_PAUSE_MS = 3000;
const LIKE_AS_VERB = "(?<!(?:^|[^a-z'])(?:i|you|we|they|would|do|don't|didn't|really|look|looks|looked|sound|sounds|seem|seems|feel|feels|felt|just|would've)\\s)";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function countFillers(text) {
    const lower = ` ${String(text).toLowerCase()} `;
    const found = {};
    let total = 0;
    FILLERS.forEach((word) => {
        // "like" is often a real verb ("I like", "looks like"), so skip it after those words
        const verbGuard = word === "like" ? LIKE_AS_VERB : "";
        const matches = lower.match(new RegExp(`${verbGuard}(?<![a-z'])${escapeRegex(word)}(?![a-z'])`, "g"));
        if (matches) {
            found[word] = matches.length;
            total += matches.length;
        }
    });
    return { total, found };
}

// Pace, length and fillers for one spoken answer.
export function analyseSpeech(text, durationSec, longPauses) {
    const words = String(text).trim().split(/\s+/).filter(Boolean).length;
    const minutes = durationSec / 60;
    const wpm = minutes > 0 ? Math.round(words / minutes) : 0;
    const fillers = countFillers(text);
    return { durationSec: Math.round(durationSec), words, wpm, fillers: fillers.total, fillerWords: fillers.found, longPauses };
}

// Guidance commonly given for interview answers: roughly 120 to 160 words per minute is easy to follow.
export function paceHint(wpm) {
    if (!wpm) return "";
    if (wpm < 100) return "Slow. Try to keep a steady flow.";
    if (wpm > 170) return "Fast. Slow down so the interviewer can follow.";
    return "Comfortable pace.";
}

const getRecognition = () =>
    typeof window === "undefined" ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null;

// Records a spoken answer with the browser's speech recognition. Final text is passed to onText;
// metrics are ready once recording stops.
export function useSpeechAnswer(onText) {
    const Recognition = getRecognition();
    const supported = Boolean(Recognition);

    const [listening, setListening] = useState(false);
    const [interim, setInterim] = useState("");
    const [error, setError] = useState("");
    const [metrics, setMetrics] = useState(null);

    const recRef = useRef(null);
    const wantRef = useRef(false);
    const spokenRef = useRef("");
    const startedRef = useRef(0);
    const elapsedRef = useRef(0);
    const lastHeardRef = useRef(0);
    const pausesRef = useRef(0);
    const onTextRef = useRef(onText);
    const stopResolveRef = useRef(null);

    useEffect(() => {
        onTextRef.current = onText;
    }, [onText]);

    const finish = useCallback(() => {
        if (startedRef.current) {
            elapsedRef.current += (Date.now() - startedRef.current) / 1000;
            startedRef.current = 0;
        }
        setListening(false);
        setInterim("");
        const text = spokenRef.current.trim();
        const result = text ? analyseSpeech(text, elapsedRef.current, pausesRef.current) : null;
        if (result) setMetrics(result);
        // Hand the transcript and numbers to whoever is waiting on stop()
        stopResolveRef.current?.({ text, metrics: result });
        stopResolveRef.current = null;
    }, []);

    const start = useCallback(() => {
        if (!Recognition || wantRef.current) return;
        setError("");
        setMetrics(null);

        const rec = new Recognition();
        rec.lang = "en-IN";
        rec.continuous = true;
        rec.interimResults = true;

        // A recognizer that was replaced or reset must ignore its late events,
        // otherwise it restarts itself and two run at once.
        const isCurrent = () => recRef.current === rec;

        rec.onresult = (event) => {
            if (!isCurrent()) return;
            const now = Date.now();
            if (lastHeardRef.current && now - lastHeardRef.current > LONG_PAUSE_MS) pausesRef.current += 1;
            lastHeardRef.current = now;

            let finalText = "";
            let interimText = "";
            for (let i = event.resultIndex; i < event.results.length; i += 1) {
                const result = event.results[i];
                if (result.isFinal) finalText += result[0].transcript;
                else interimText += result[0].transcript;
            }
            setInterim(interimText);
            if (finalText.trim()) {
                spokenRef.current = `${spokenRef.current} ${finalText.trim()}`.trim();
                onTextRef.current?.(finalText.trim());
            }
        };

        rec.onerror = (event) => {
            if (!isCurrent()) return;
            if (event.error === "no-speech" || event.error === "aborted") return;
            wantRef.current = false;
            setError(event.error === "not-allowed" || event.error === "service-not-allowed"
                ? "Microphone access is blocked. Allow it in the browser to answer by voice."
                : `Voice input stopped (${event.error}). You can keep typing.`);
        };

        // Chrome ends a session after a silence; restart it until the student presses Stop.
        rec.onend = () => {
            if (!isCurrent()) return;
            if (wantRef.current) {
                try { rec.start(); return; } catch { /* fall through and finish */ }
            }
            finish();
        };

        recRef.current = rec;
        wantRef.current = true;
        startedRef.current = Date.now();
        lastHeardRef.current = 0;
        setListening(true);
        try {
            rec.start();
        } catch {
            wantRef.current = false;
            finish();
            setError("Could not start the microphone. Try again.");
        }
    }, [Recognition, finish]);

    // Stops recording. Resolves with { text, metrics } once the browser has delivered the last words.
    const stop = useCallback(() => new Promise((resolve) => {
        wantRef.current = false;
        if (!recRef.current || !startedRef.current) {
            const text = spokenRef.current.trim();
            resolve({ text, metrics: text ? analyseSpeech(text, elapsedRef.current, pausesRef.current) : null });
            return;
        }
        stopResolveRef.current = resolve;
        recRef.current.stop();
        // If the browser never reports the end, finish anyway so nothing waits forever
        setTimeout(() => {
            if (stopResolveRef.current === resolve) {
                recRef.current = null;
                finish();
            }
        }, 2500);
    }), [finish]);

    // Clears everything for a new question.
    const reset = useCallback(() => {
        wantRef.current = false;
        const old = recRef.current;
        recRef.current = null; // detach first so the old recognizer's events are ignored
        old?.abort();
        stopResolveRef.current?.({ text: "", metrics: null });
        stopResolveRef.current = null;
        spokenRef.current = "";
        startedRef.current = 0;
        elapsedRef.current = 0;
        lastHeardRef.current = 0;
        pausesRef.current = 0;
        setListening(false);
        setInterim("");
        setError("");
        setMetrics(null);
    }, []);

    useEffect(() => () => {
        wantRef.current = false;
        const old = recRef.current;
        recRef.current = null;
        old?.abort();
    }, []);

    return { supported, listening, interim, error, metrics, start, stop, reset };
}
