// Eye-contact estimate from MediaPipe face landmarks (478 points: 468 for the face mesh plus 10 for the irises).
// Everything here is plain arithmetic on points, so it runs in tests without a camera. It does not know whether the
// student is reading, thinking or looking at a second screen: it only knows where the face and the irises point,
// compared with where they pointed when the student looked at the camera lens during calibration.

// Landmark indexes of the MediaPipe face mesh
const L = {
    nose: 1, forehead: 10, chin: 152, cheekLeft: 234, cheekRight: 454,
    // one eye each: iris centre, the two corners, the upper and lower lid
    eyeA: { iris: 468, c1: 33, c2: 133, up: 159, low: 145 },
    eyeB: { iris: 473, c1: 362, c2: 263, up: 386, low: 374 },
};

// How far from the calibrated baseline counts as looking away. Head turn and iris position use different scales.
const LIMITS = { yaw: 0.06, pitch: 0.07, irisX: 0.13, irisY: 0.2 };
const BLINK_OPEN = 0.12; // lid gap as a fraction of eye width below which the eye is treated as closed
const MIN_BASELINE_SAMPLES = 8;
const AWAY_EPISODE_SECONDS = 1.5; // a glance shorter than this is natural and is not counted as looking away
const MIN_FACE_SHARE = 0.6; // below this share of frames with a visible face, no fair score can be given

const ok = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y);
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Reads one eye: where the iris sits between the corners (0 to 1) and how open the eye is
function eye(points, e) {
    const iris = points[e.iris], c1 = points[e.c1], c2 = points[e.c2], up = points[e.up], low = points[e.low];
    if (![iris, c1, c2, up, low].every(ok)) return null;
    const width = Math.hypot(c2.x - c1.x, c2.y - c1.y);
    const gap = Math.hypot(low.x - up.x, low.y - up.y);
    if (!(width > 0) || !(gap >= 0)) return null;
    // project the iris onto the corner line for the horizontal position; use the lid line for the vertical position
    const x = ((iris.x - c1.x) * (c2.x - c1.x) + (iris.y - c1.y) * (c2.y - c1.y)) / (width * width);
    const y = gap > 0 ? ((iris.x - up.x) * (low.x - up.x) + (iris.y - up.y) * (low.y - up.y)) / (gap * gap) : 0.5;
    return { x, y, open: gap / width };
}

// One frame's measurements, or null when the points are missing
function features(points) {
    if (!Array.isArray(points) || points.length < 478) return null;
    const { nose, forehead, chin, cheekLeft, cheekRight } = L;
    if (![points[nose], points[forehead], points[chin], points[cheekLeft], points[cheekRight]].every(ok)) return null;
    const faceW = Math.abs(points[cheekRight].x - points[cheekLeft].x);
    const faceH = Math.abs(points[chin].y - points[forehead].y);
    if (!(faceW > 0) || !(faceH > 0)) return null;
    const a = eye(points, L.eyeA), b = eye(points, L.eyeB);
    if (!a || !b) return null;
    return {
        yaw: (points[nose].x - (points[cheekLeft].x + points[cheekRight].x) / 2) / faceW,
        pitch: (points[nose].y - (points[forehead].y + points[chin].y) / 2) / faceH,
        irisX: (a.x + b.x) / 2, // both eyes' corners run from the image's left to its right, so the two ratios agree
        irisY: (a.y + b.y) / 2,
        open: Math.min(a.open, b.open),
    };
}

// The student's "looking at the lens" pose: the middle value of each measurement over the calibration frames
function baselineFrom(samples) {
    const good = (samples || []).filter((s) => s && s.open >= BLINK_OPEN);
    if (good.length < MIN_BASELINE_SAMPLES) return null;
    return { yaw: median(good.map((s) => s.yaw)), pitch: median(good.map((s) => s.pitch)), irisX: median(good.map((s) => s.irisX)), irisY: median(good.map((s) => s.irisY)) };
}

// "looking", "away", "blink" (eyes closed, ignored) or "none" (no face found)
function classify(f, base) {
    if (!f || !base) return "none";
    if (f.open < BLINK_OPEN) return "blink";
    const away = Math.abs(f.yaw - base.yaw) > LIMITS.yaw || Math.abs(f.pitch - base.pitch) > LIMITS.pitch
        || Math.abs(f.irisX - base.irisX) > LIMITS.irisX || Math.abs(f.irisY - base.irisY) > LIMITS.irisY;
    return away ? "away" : "looking";
}

// Turns timed states, [{ t: seconds, state }], into the numbers shown and sent to the server
function summarise(frames) {
    const list = (frames || []).filter((f) => f && Number.isFinite(f.t)).sort((x, y) => x.t - y.t);
    if (list.length < 2) return null;
    let looking = 0, away = 0, none = 0, blink = 0;
    let awayCount = 0, longestAway = 0, run = 0, runStart = 0;
    const closeRun = (end) => { if (run) { const len = end - runStart; if (len >= AWAY_EPISODE_SECONDS) { awayCount += 1; longestAway = Math.max(longestAway, len); } run = 0; } };
    for (let i = 0; i < list.length - 1; i++) {
        const dt = Math.min(list[i + 1].t - list[i].t, 1); // a long gap between frames (tab hidden) must not count as time
        const s = list[i].state;
        if (s === "looking") looking += dt; else if (s === "away") away += dt; else if (s === "blink") blink += dt; else none += dt;
        if (s === "away" || s === "none") { if (!run) { run = 1; runStart = list[i].t; } } else if (s !== "blink") closeRun(list[i].t);
    }
    closeRun(list[list.length - 1].t);
    const total = looking + away + none + blink;
    if (!(total > 0)) return null;
    // Frames with no face count against the student (head turned right away or out of the picture); blinks are ignored
    const judged = looking + away + none;
    const faceShare = (total - none) / total;
    return {
        seconds: Math.round(total),
        faceShare: Math.round(faceShare * 100),
        percent: faceShare >= MIN_FACE_SHARE && judged > 0 ? Math.round((looking / judged) * 100) : null,
        awayCount,
        longestAway: Math.round(longestAway * 10) / 10,
    };
}

export { L, LIMITS, features, baselineFrom, classify, summarise };
