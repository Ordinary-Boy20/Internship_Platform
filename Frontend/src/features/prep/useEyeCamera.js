import { useCallback, useEffect, useRef, useState } from "react";
import { loadLandmarker, createTracker } from "./eyeCamera";

// Owns the camera for the communication page, so it stays on between answers.
// status: off, starting (asking permission, loading the model), ready
export function useEyeCamera() {
    const videoRef = useRef(null);
    const trackerRef = useRef(null);
    const streamRef = useRef(null);
    const [stream, setStream] = useState(null);
    const [status, setStatus] = useState("off");
    const [note, setNote] = useState("");

    const turnOff = useCallback(() => {
        trackerRef.current?.stop(); trackerRef.current = null;
        streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null;
        setStream(null); setStatus("off");
    }, []);

    // The <video> is only on the page while the camera is on, so attach the stream once both exist
    useEffect(() => {
        const v = videoRef.current;
        if (!v || !stream) return;
        v.srcObject = stream;
        v.play().catch(() => { /* the user can press play; muted autoplay is normally allowed */ });
    }, [stream, status]);

    useEffect(() => () => {
        trackerRef.current?.stop();
        streamRef.current?.getTracks().forEach((t) => t.stop());
    }, []);

    const turnOn = useCallback(async () => {
        setNote(""); setStatus("starting");
        if (!navigator.mediaDevices?.getUserMedia) { setStatus("off"); setNote("This browser cannot use the camera."); return; }
        let media;
        try {
            media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        } catch (err) {
            setStatus("off");
            setNote(err?.name === "NotAllowedError" ? "The camera is blocked. Allow it from the address bar, then try again."
                : err?.name === "NotFoundError" ? "No camera was found on this device." : "The camera could not be started. Another app may be using it.");
            return;
        }
        streamRef.current = media; setStream(media);
        try {
            await loadLandmarker();
        } catch {
            media.getTracks().forEach((t) => t.stop()); streamRef.current = null; setStream(null); setStatus("off");
            setNote("The face tracker could not be loaded. It needs the internet the first time. Check your connection and try again.");
            return;
        }
        // build the tracker and run the model once now, so the first Start speaking is not slowed by its warm-up
        try {
            await new Promise((resolve) => { const t0 = Date.now(); const wait = () => (videoRef.current || Date.now() - t0 > 3000 ? resolve() : setTimeout(wait, 50)); wait(); });
            if (videoRef.current && !trackerRef.current) trackerRef.current = createTracker(videoRef.current, await loadLandmarker());
            await trackerRef.current?.warm();
        } catch { /* calibration will report a problem if there is one */ }
        setStatus("ready");
    }, []);

    // Learns where the student looks when they look at the lens. false when no face could be seen.
    const calibrate = useCallback(async () => {
        if (!videoRef.current || !streamRef.current) return false;
        if (!trackerRef.current) trackerRef.current = createTracker(videoRef.current, await loadLandmarker());
        return trackerRef.current.calibrate();
    }, []);
    const begin = useCallback(() => trackerRef.current?.begin(), []);
    const end = useCallback(() => trackerRef.current?.end() ?? null, []);

    return { videoRef, stream, status, note, turnOn, turnOff, calibrate, begin, end };
}
