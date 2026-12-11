import { useCallback, useEffect, useRef, useState } from "react";

// Records the student's own voice so they can replay an answer. The audio stays in this
// browser tab as a temporary link and is never uploaded.
export function useAudioRecorder() {
    const supported = typeof window !== "undefined"
        && Boolean(navigator.mediaDevices?.getUserMedia)
        && typeof window.MediaRecorder !== "undefined";

    const [available, setAvailable] = useState(supported);
    const streamRef = useRef(null);
    const recorderRef = useRef(null);
    const chunksRef = useRef([]);
    const urlsRef = useRef([]);

    // Asks for the microphone once and keeps it open for the whole interview.
    const prepare = useCallback(async () => {
        if (!supported) return false;
        if (streamRef.current) return true;
        try {
            streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            setAvailable(true);
            return true;
        } catch {
            setAvailable(false);
            return false;
        }
    }, [supported]);

    const start = useCallback(() => {
        if (!streamRef.current) return;
        try {
            chunksRef.current = [];
            const recorder = new MediaRecorder(streamRef.current);
            recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
            recorder.start();
            recorderRef.current = recorder;
        } catch {
            recorderRef.current = null;
        }
    }, []);

    // Resolves with a playable link, or null when nothing was recorded.
    const stop = useCallback(() => new Promise((resolve) => {
        const recorder = recorderRef.current;
        recorderRef.current = null;
        if (!recorder || recorder.state === "inactive") { resolve(null); return; }
        recorder.onstop = () => {
            if (!chunksRef.current.length) { resolve(null); return; }
            const url = URL.createObjectURL(new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" }));
            urlsRef.current.push(url);
            resolve(url);
        };
        recorder.stop();
    }), []);

    // Turns the microphone off and frees the recordings.
    const release = useCallback(() => {
        if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
        recorderRef.current = null;
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
    }, []);

    const clearRecordings = useCallback(() => {
        urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
        urlsRef.current = [];
    }, []);

    useEffect(() => () => {
        release();
        urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    }, [release]);

    return { supported, available, prepare, start, stop, release, clearRecordings };
}
