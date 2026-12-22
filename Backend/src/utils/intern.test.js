const test = require("node:test");
const assert = require("node:assert/strict");
const { TARGETS, STATUSES, findTarget } = require("../config/internTargets");
const { TRACKS } = require("../data/tracks");
const { readiness } = require("./internPack");
const { cleanDate, cleanText, cleanLink, cleanFields } = require("./internClean");

const moduleExists = (track, module) => TRACKS.find((t) => t.key === track)?.groups.some((g) => g.modules.some((m) => m.key === module));
const isHttps = (u) => { try { return new URL(u).protocol === "https:"; } catch { return false; } };

test("every target has a unique id and priority, and the list is in priority order", () => {
    assert.equal(new Set(TARGETS.map((t) => t.id)).size, TARGETS.length);
    assert.equal(new Set(TARGETS.map((t) => t.priority)).size, TARGETS.length);
    assert.deepEqual(TARGETS.map((t) => t.priority), [...TARGETS.map((t) => t.priority)].sort((a, b) => a - b));
    assert.equal(findTarget("qualcomm-hyderabad").name, "Qualcomm");
    assert.equal(findTarget("nope"), null);
});

test("every prep pack points at a real track module, with no module listed twice", () => {
    for (const t of TARGETS) {
        assert.ok(t.pack.length >= 2, `${t.id} has a short pack`);
        const seen = new Set();
        for (const m of t.pack) {
            assert.ok(moduleExists(m.track, m.module), `${t.id}: ${m.track}/${m.module} does not exist`);
            assert.ok(m.why && m.why.length > 5, `${t.id}: ${m.module} needs a reason`);
            assert.ok(!seen.has(`${m.track}:${m.module}`), `${t.id}: ${m.module} twice`);
            seen.add(`${m.track}:${m.module}`);
        }
    }
});

test("every link is https, every target says what the evidence is, and extras stay inside the student area", () => {
    for (const t of TARGETS) {
        assert.ok(["reports", "listing", "none"].includes(t.evidence), t.id);
        assert.ok(t.sources.length >= 1 && t.sources.every((s) => s.title && isHttps(s.url)), `${t.id} sources`);
        assert.ok(t.apply.url === "" || isHttps(t.apply.url), `${t.id} apply link`);
        for (const e of t.extras) assert.ok(e.to.startsWith("/student/") && e.label, `${t.id} extra`);
        assert.ok(t.roles.length && t.asked.length && t.rounds.length && t.timing && t.eligibility, `${t.id} missing text`);
        if (t.deadline) assert.equal(cleanDate(t.deadline, "d"), t.deadline);
        assert.ok(["company", "government"].includes(t.kind));
    }
    assert.ok(TARGETS.filter((t) => t.city.startsWith("Hyderabad")).length === TARGETS.length, "all researched targets are in Hyderabad");
});

test("a target with interview reports lists what is asked, and honest ones say when there are none", () => {
    for (const t of TARGETS.filter((x) => x.evidence === "reports")) assert.ok(t.asked.length >= 4, t.id);
    for (const t of TARGETS.filter((x) => x.evidence === "none")) assert.match(t.rounds.join(" "), /no interview reports|usually no interview|Selection is by a committee|Mostly a project|Merit|No interview reports/i, t.id);
});

test("readiness averages the modules that have questions and never goes above 100", () => {
    const stats = { "embedded:c": { name: "Embedded C", total: 20, tried: 12, correct: 10 }, "embedded:rtos": { name: "RTOS", total: 10, tried: 0, correct: 0 }, "embedded:linux": { name: "Embedded Linux", total: 0, tried: 0, correct: 0 }, "embedded:protocols": { name: "Protocols", total: 5, tried: 9, correct: 9 } };
    const r = readiness([{ track: "embedded", module: "c", why: "a" }, { track: "embedded", module: "rtos", why: "b" }, { track: "embedded", module: "linux", why: "c" }, { track: "embedded", module: "protocols", why: "d" }, { track: "embedded", module: "missing", why: "e" }], stats);
    assert.equal(r.modules[0].pct, 50);
    assert.equal(r.modules[1].pct, 0);
    assert.equal(r.modules[2].pct, null); // no questions in the module
    assert.equal(r.modules[3].pct, 100); // more correct than total is capped
    assert.equal(r.modules[4].pct, null); // unknown module
    assert.equal(r.percent, Math.round((50 + 0 + 100) / 3));
    assert.equal(readiness([], {}).percent, null);
    assert.equal(readiness(null, {}).percent, null);
});

test("dates must be real calendar dates, and an empty string clears one", () => {
    assert.equal(cleanDate("2027-02-16", "d"), "2027-02-16");
    assert.equal(cleanDate("  ", "d"), "");
    for (const bad of ["2027-02-30", "2027-13-01", "16-02-2027", "2027-2-3", "abc", "1999-01-01", "2200-01-01"]) assert.throws(() => cleanDate(bad, "d"), /date|range/, bad);
    for (const bad of [5, null, {}, ["2027-02-16"]]) assert.throws(() => cleanDate(bad, "d"), /must be a date/);
});

test("links must be https, so a javascript or data link can never be stored", () => {
    assert.equal(cleanLink(""), "");
    assert.equal(cleanLink("https://example.com/jobs"), "https://example.com/jobs");
    for (const bad of ["javascript:alert(1)", "data:text/html,x", "http://example.com", "ftp://x.com", "not a link", "//evil.com"]) assert.throws(() => cleanLink(bad), /https|valid/, bad);
    assert.throws(() => cleanLink("https://example.com/" + "a".repeat(300)), /too long/);
    assert.throws(() => cleanLink(5), /text/);
});

test("only the fields that are sent are read, and each is checked", () => {
    assert.deepEqual(cleanFields({}), {});
    assert.deepEqual(cleanFields({ status: "applied", notes: " hi " }), { status: "applied", notes: "hi" });
    assert.throws(() => cleanFields({ status: "hired" }), /status/);
    assert.throws(() => cleanFields({ notes: "x".repeat(1001) }), /1000/);
    assert.throws(() => cleanFields({ nextStep: "x".repeat(121) }), /120/);
    assert.throws(() => cleanFields({ notes: { a: 1 } }), /text/);
    assert.throws(() => cleanFields({ applyBy: "2027-02-31" }), /valid/);
    assert.deepEqual(cleanFields({ applyBy: "" }), { applyBy: "" });
    assert.equal(STATUSES.length, 6);
});

test("control characters are stripped from notes", () => {
    assert.equal(cleanText("a\u0000b\u0007c", "n", 20), "abc");
});
