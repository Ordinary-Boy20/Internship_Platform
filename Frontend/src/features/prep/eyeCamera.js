// Browser side of the eye-contact check: loads the face-tracking model and measures frames from the camera.
// The model code comes with the app; only the model file is fetched from Google's official MediaPipe storage, once.
// No video frame ever leaves the page.
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import { features, baselineFrom, classify, summarise } from "./gaze";

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const ENOUGH_FRAMES = 12; // frames with a face needed to learn the "looking at the lens" pose
const FRAME_MS = 100; // about ten checks a second is plenty for eye contact and keeps a laptop cool

let landmarkerPromise = null;
export function loadLandmarker() {
    if (!landmarkerPromise) {
        landmarkerPromise = (async () => {
            const { FaceLandmarker } = await import("@mediapipe/tasks-vision");
            return FaceLandmarker.createFromOptions(
                { wasmLoaderPath, wasmBinaryPath },
                { baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" }, runningMode: "VIDEO", numFaces: 1 },
            );
        })().catch((err) => { landmarkerPromise = null; throw err; });
    }
    return landmarkerPromise;
}

// Reads the playing <video> about ten times a second. Calibration learns the "looking at the lens" pose,
// then tracking compares every frame with it.
export function createTracker(video, landmarker) {
    let timer = null, mode = "idle", samples = [], frames = [], base = null, t0 = 0, lastTime = -1;

    const read = () => {
        const aspect = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 1;
        const result = landmarker.detectForVideo(video, performance.now());
        const pts = result?.faceLandmarks?.[0];
        // scale x by the picture's aspect so distances along x and y are comparable
        return pts ? features(pts.map((p) => ({ x: p.x * aspect, y: p.y }))) : null;
    };

    const tick = () => {
        if (mode !== "idle" && video.readyState >= 2 && video.currentTime !== lastTime) {
            lastTime = video.currentTime;
            let f = null;
            try { f = read(); } catch { f = null; }
            if (mode === "calibrate") { if (f) samples.push(f); } else frames.push({ t: (performance.now() - t0) / 1000, state: classify(f, base) });
        }
        if (mode !== "idle") timer = setTimeout(tick, FRAME_MS);
    };
    const run = (m) => { clearTimeout(timer); mode = m; if (m !== "idle") tick(); };

    return {
        // Reads one frame so the model's slow first run happens before the student is waiting on it
        warm() {
            return new Promise((resolve) => {
                const t0 = performance.now();
                const go = () => {
                    if (video.readyState >= 2) { try { read(); } catch { /* the first real frame will show any problem */ } resolve(); }
                    else if (performance.now() - t0 > 3000) resolve();
                    else setTimeout(go, 100);
                };
                go();
            });
        },
        // true when a face was seen well enough to learn the baseline. Takes at least minMs and waits for enough frames, up to maxMs.
        calibrate(minMs = 2000, maxMs = 6000) {
            samples = []; run("calibrate");
            const start = performance.now();
            return new Promise((resolve) => {
                const check = () => {
                    const elapsed = performance.now() - start;
                    if ((elapsed >= minMs && samples.length >= ENOUGH_FRAMES) || elapsed >= maxMs) { run("idle"); base = baselineFrom(samples); resolve(Boolean(base)); }
                    else setTimeout(check, 100);
                };
                check();
            });
        },
        begin() { frames = []; t0 = performance.now(); run("track"); },
        end() { run("idle"); return summarise(frames); },
        stop() { run("idle"); },
    };
}
