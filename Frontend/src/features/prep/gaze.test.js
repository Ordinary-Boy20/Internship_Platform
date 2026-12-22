import test from "node:test";
import assert from "node:assert/strict";
import { L, features, baselineFrom, classify, summarise } from "./gaze.js";

// A front-facing face, with every point the code reads placed by hand. Coordinates are 0 to 1 across the picture.
function face({ yaw = 0, pitch = 0, irisX = 0.5, irisY = 0.5, open = 0.25, camera = true } = {}) {
    const pts = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
    if (!camera) return pts;
    pts[L.cheekLeft] = { x: 0.3, y: 0.5 }; pts[L.cheekRight] = { x: 0.7, y: 0.5 }; // face width 0.4
    pts[L.forehead] = { x: 0.5, y: 0.3 }; pts[L.chin] = { x: 0.5, y: 0.7 }; // face height 0.4
    pts[L.nose] = { x: 0.5 + yaw * 0.4, y: 0.5 + pitch * 0.4 };
    const eyeAt = (e, left) => { // an eye 0.08 wide: corners left to right, lids above and below the iris
        const w = 0.08, gap = open * w;
        pts[e.c1] = { x: left, y: 0.45 }; pts[e.c2] = { x: left + w, y: 0.45 };
        const ix = left + w * irisX, iy = 0.45;
        pts[e.iris] = { x: ix, y: iy };
        pts[e.up] = { x: ix, y: iy - gap * irisY }; pts[e.low] = { x: ix, y: iy + gap * (1 - irisY) };
    };
    eyeAt(L.eyeA, 0.38); eyeAt(L.eyeB, 0.54);
    return pts;
}
const base = baselineFrom(Array.from({ length: 12 }, () => features(face())));

test("a centred face is read as looking at the camera", () => {
    const f = features(face());
    assert.ok(Math.abs(f.yaw) < 1e-9 && Math.abs(f.pitch) < 1e-9);
    assert.ok(Math.abs(f.irisX - 0.5) < 1e-9 && Math.abs(f.irisY - 0.5) < 1e-9);
    assert.equal(classify(f, base), "looking");
});

test("turning the head or moving the eyes far from the baseline is looking away", () => {
    assert.equal(classify(features(face({ yaw: 0.12 })), base), "away");
    assert.equal(classify(features(face({ yaw: -0.12 })), base), "away");
    assert.equal(classify(features(face({ pitch: 0.12 })), base), "away"); // head down, as when reading notes
    assert.equal(classify(features(face({ irisX: 0.8 })), base), "away"); // eyes to the side
    assert.equal(classify(features(face({ irisX: 0.2 })), base), "away");
});

test("small movements stay within looking", () => {
    assert.equal(classify(features(face({ yaw: 0.03, pitch: 0.03, irisX: 0.55, irisY: 0.55 })), base), "looking");
});

test("a closed eye is a blink, not a look away", () => {
    assert.equal(classify(features(face({ open: 0.05 })), base), "blink");
});

test("no face means none, and so does a missing baseline", () => {
    assert.equal(classify(features(face({ camera: false })), base), "none");
    assert.equal(classify(null, base), "none");
    assert.equal(classify(features(face()), null), "none");
    assert.equal(features([]), null);
    assert.equal(features(null), null);
});

test("the baseline follows where the student looks, so a camera above the screen is not penalised", () => {
    const high = baselineFrom(Array.from({ length: 12 }, () => features(face({ pitch: 0.05, irisY: 0.4 }))));
    assert.equal(classify(features(face({ pitch: 0.05, irisY: 0.4 })), high), "looking");
    assert.equal(classify(features(face({ pitch: 0.05, irisY: 0.4 })), base), "looking"); // within the limits either way
    assert.equal(classify(features(face({ pitch: 0.16, irisY: 0.4 })), high), "away");
});

test("calibration needs enough frames and ignores blinks", () => {
    assert.equal(baselineFrom([features(face()), features(face())]), null);
    const mixed = [...Array.from({ length: 12 }, () => features(face())), ...Array.from({ length: 30 }, () => features(face({ open: 0.02, yaw: 0.2 })))];
    assert.ok(Math.abs(baselineFrom(mixed).yaw) < 1e-9);
});

const run = (states, step = 0.1) => states.map((state, i) => ({ t: i * step, state }));
const seconds = (n, state) => Array.from({ length: Math.round(n / 0.1) }, () => state);

test("summary gives the share of time looking, away episodes and the longest one", () => {
    const frames = run([...seconds(6, "looking"), ...seconds(2, "away"), ...seconds(6, "looking"), ...seconds(0.5, "away"), ...seconds(5, "looking"), ...seconds(3, "away"), ...seconds(2, "looking"), "looking"]);
    const s = summarise(frames);
    assert.equal(s.awayCount, 2); // the half-second glance does not count
    assert.ok(s.longestAway >= 2.9 && s.longestAway <= 3.1);
    assert.ok(s.percent >= 72 && s.percent <= 78, `percent ${s.percent}`);
    assert.equal(s.faceShare, 100);
});

test("blinks do not break a look or count as away", () => {
    const s = summarise(run([...seconds(5, "looking"), ...seconds(0.3, "blink"), ...seconds(5, "looking"), "looking"]));
    assert.equal(s.percent, 100);
    assert.equal(s.awayCount, 0);
});

test("a face lost for part of the answer counts as not looking", () => {
    const s = summarise(run([...seconds(8, "looking"), ...seconds(2, "none"), "none"]));
    assert.ok(s.percent >= 78 && s.percent <= 82, `percent ${s.percent}`);
    assert.equal(s.awayCount, 1);
});

test("with the face missing most of the time no score is given", () => {
    const s = summarise(run([...seconds(3, "looking"), ...seconds(8, "none"), "none"]));
    assert.equal(s.percent, null);
    assert.ok(s.faceShare < 60);
});

test("a long gap between frames, such as a hidden tab, does not count as time", () => {
    const s = summarise([{ t: 0, state: "looking" }, { t: 0.1, state: "looking" }, { t: 600, state: "away" }, { t: 600.1, state: "away" }]);
    assert.ok(s.seconds <= 2);
});

test("too few frames give no summary", () => {
    assert.equal(summarise([]), null);
    assert.equal(summarise([{ t: 0, state: "looking" }]), null);
    assert.equal(summarise(null), null);
});
