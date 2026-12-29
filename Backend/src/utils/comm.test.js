const test = require("node:test");
const assert = require("node:assert/strict");
const { analyse, cleanEye, eyeAdvice } = require("./commMetrics");
const { buildSummary } = require("./commSummary");
const { PROMPTS, KINDS, ORDER, promptFor, findPrompt } = require("../config/commPrompts");

const GOOD_STAR = "Last year, during our final-year project, two teammates disagreed about the sensor to use. "
    + "My task was to help us decide before the review. I asked both of them to test their sensor on the same circuit. "
    + "I then put the readings in one table and we compared accuracy together. "
    + "As a result we chose the cheaper sensor, finished on time, and I learned to settle disagreements with data.";

const BAD = "So basically, um, like, it was a very good project and, you know, we did a lot of things and, um, basically it was really nice and actually it was a very big thing and you know it was good";

test("a clear STAR answer beats a rambling one on every skill that matters", () => {
    const good = analyse(GOOD_STAR, { kind: "behavioural" });
    const bad = analyse(BAD, { kind: "behavioural" });
    assert.ok(good.scores.overall > bad.scores.overall + 25, `${good.scores.overall} vs ${bad.scores.overall}`);
    assert.equal(good.missing.length, 0);
    assert.ok(bad.scores.fluency < 40 && bad.scores.vocabulary < good.scores.vocabulary);
});

test("fillers are counted as whole words, not inside other words", () => {
    const r = analyse("This summary is humming along and the album plays; my mum agrees.", { kind: "opinion" });
    assert.equal(r.metrics.fillerTotal, 0);
    const f = analyse("Um, I mean, it is basically fine, you know.", { kind: "opinion" });
    assert.deepEqual(f.fillers.map((x) => x.word).sort(), ["basically", "i mean", "um", "you know"]);
});

test("'like' counts only as a filler when followed by a comma", () => {
    assert.equal(analyse("I like circuits and I like code.", { kind: "intro" }).metrics.fillerTotal, 0);
    assert.equal(analyse("It was, like, really loud.", { kind: "intro" }).metrics.fillerTotal, 1);
});

test("very long sentences lower clarity and are named in the tip", () => {
    const long = Array(60).fill("word").join(" ") + ".";
    const r = analyse(`${long} ${long} It works.`, { kind: "concept" });
    assert.ok(r.scores.clarity < 60);
    const only = analyse(`${long} ${long} ${long}`, { kind: "concept" });
    assert.match(only.focus, /Split|Add|Replace|Cut/);
});

test("the structure score follows the parts present for each kind", () => {
    const email = "Hello sir, I am calling regarding my application. Could you please let me know the status? Thank you, have a good day";
    const r = analyse(email, { kind: "call" });
    assert.equal(r.scores.structure, 100);
    const none = analyse("The weather is warm and the lab is open on weekdays for everyone here.", { kind: "call" });
    assert.ok(none.scores.structure <= 25);
    assert.match(none.focus + none.missing.join(), /greeting|purpose|ask|closing|Add|Replace|Split|Cut/);
});

test("spoken pace is judged only for spoken answers with a time", () => {
    const text = Array(100).fill("engineers explain ideas clearly").join(" ");
    const slow = analyse(text, { kind: "concept", mode: "spoken", seconds: 240 });
    assert.ok(slow.metrics.wpm > 0 && slow.metrics.wpm < 110);
    const typed = analyse(text, { kind: "concept", mode: "typed", seconds: 240 });
    assert.equal(typed.metrics.wpm, 0);
});

test("every score stays between 0 and 100, even for odd input", () => {
    for (const t of ["", "a", "!!!", "um ".repeat(200), "x ".repeat(2000), "Hello. ".repeat(300)]) {
        for (const kind of Object.keys(KINDS)) {
            const { scores } = analyse(t, { kind });
            for (const v of Object.values(scores)) assert.ok(Number.isInteger(v) && v >= 0 && v <= 100);
        }
    }
});

test("there are twenty prompts of each kind, with unique ids and unique text", () => {
    assert.equal(PROMPTS.length, 180);
    assert.equal(new Set(PROMPTS.map((p) => p.id)).size, 180);
    assert.equal(new Set(PROMPTS.map((p) => p.text.toLowerCase())).size, 180);
    for (const kind of Object.keys(KINDS)) assert.equal(PROMPTS.filter((p) => p.kind === kind).length, 20);
    assert.ok(PROMPTS.every((p) => p.text.length > 20));
});

test("the first ten prompts of each kind keep their original ids, so saved answers still match", () => {
    assert.equal(findPrompt("intro-1").text, "Introduce yourself as you would in the first minute of a campus interview.");
    assert.equal(findPrompt("call-10").text, "You call to politely decline an offer because you have accepted another.");
    assert.equal(findPrompt("intro-11").text, "Introduce yourself for a core electrical company interview, and mention one practical thing you have done.");
    assert.equal(findPrompt("concept-20").kind, "concept");
});

test("only simple questions are asked, and none repeats for eighty days", () => {
    assert.deepEqual(ORDER, ["intro", "about", "daily", "hr"]);
    const seen = new Set();
    for (let i = 0; i < 80; i++) {
        const p = promptFor(new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
        assert.ok(ORDER.includes(p.kind));
        seen.add(p.id);
    }
    assert.equal(seen.size, 80);
});

test("the daily prompt is stable for a day, rotates kinds, and changes with skip", () => {
    assert.equal(promptFor("2026-12-22").id, promptFor("2026-12-22").id);
    const kinds = new Set(Array.from({ length: 4 }, (_, i) => promptFor(`2026-12-${10 + i}`).kind));
    assert.equal(kinds.size, 4);
    assert.notEqual(promptFor("2026-12-22", 1).id, promptFor("2026-12-22", 0).id);
    assert.equal(findPrompt(promptFor("2026-12-22").id).kind, promptFor("2026-12-22").kind);
    assert.equal(promptFor("2026-12-22").minWords, KINDS[promptFor("2026-12-22").kind].minWords);
});

const entry = (day, overall = 60, extra = {}) => ({ day, scores: { clarity: overall, structure: overall, fluency: overall, vocabulary: overall, overall, ...extra } });

test("streak counts back from today, or from yesterday if today is not done yet", () => {
    const days = ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21"].map((d) => entry(d));
    assert.equal(buildSummary(days, "2026-12-21").streak, 4);
    assert.equal(buildSummary(days, "2026-12-22").streak, 4);
    assert.equal(buildSummary(days, "2026-12-23").streak, 0);
    assert.equal(buildSummary(days, "2026-12-22").practisedToday, false);
    assert.equal(buildSummary([...days, entry("2026-12-22")], "2026-12-22").streak, 5);
});

test("best streak, days practised and several entries on one day", () => {
    const e = [entry("2026-12-01"), entry("2026-12-02"), entry("2026-12-02", 80), entry("2026-12-03"), entry("2026-12-10")];
    const s = buildSummary(e, "2026-12-10");
    assert.equal(s.bestStreak, 3);
    assert.equal(s.daysPracticed, 4);
    assert.equal(s.streak, 1);
    assert.equal(s.calendar.length, 28);
    assert.equal(s.calendar.find((c) => c.day === "2026-12-02").count, 2);
    assert.equal(s.calendar.find((c) => c.day === "2026-12-02").overall, 70);
});

test("weeks, the weakest skill and the change since last week", () => {
    const e = [
        entry("2026-12-12", 50, { fluency: 30 }), entry("2026-12-14", 50, { fluency: 30 }),
        entry("2026-12-20", 70, { fluency: 40 }), entry("2026-12-21", 70, { fluency: 40 }),
    ];
    const s = buildSummary(e, "2026-12-22");
    assert.equal(s.weeks.length, 8);
    assert.equal(s.weakest, "fluency");
    assert.equal(s.weeks[7].overall, 70);
    assert.equal(s.weeks[6].overall, 50);
    assert.equal(s.change, 20);
    assert.equal(buildSummary([], "2026-12-22").weakest, null);
    assert.equal(buildSummary([], "2026-12-22").change, null);
});

const SPOKEN = "Hello sir I am calling regarding my internship application and I would like to know the status please. I applied last month through the portal and I have not heard anything yet. Could you please let me know the next step. Thank you for your time and have a good day.";

test("a steady spoken answer scores well on pace and fluency", () => {
    const words = SPOKEN.split(/\s+/).length;
    const r = analyse(SPOKEN, { kind: "call", mode: "spoken", seconds: Math.round(words / 140 * 60), pauses: 0, longestPause: 0 });
    assert.ok(r.metrics.wpm >= 125 && r.metrics.wpm <= 155, `wpm ${r.metrics.wpm}`);
    assert.ok(r.scores.clarity >= 95 && r.scores.fluency >= 95 && r.scores.structure === 100);
});

test("slow, fast, paused and stumbling speech each lower the right score and name the cause", () => {
    const words = SPOKEN.split(/\s+/).length;
    const slow = analyse(SPOKEN, { kind: "call", mode: "spoken", seconds: Math.round(words / 70 * 60) });
    const fast = analyse(SPOKEN, { kind: "call", mode: "spoken", seconds: Math.round(words / 230 * 60) });
    assert.ok(slow.scores.clarity < 70 && fast.scores.clarity < 70);
    assert.match(slow.focus, /slow/);
    assert.match(fast.focus, /fast/);
    const paused = analyse(SPOKEN, { kind: "call", mode: "spoken", seconds: Math.round(words / 140 * 60), pauses: 6, longestPause: 5 });
    assert.ok(paused.scores.fluency <= 60);
    assert.match(paused.focus, /quiet for more than two seconds 6 times/);
    const stumble = analyse(SPOKEN.replace("I applied", "I I applied").replace("the portal", "the the portal").replace("not heard", "not not heard"), { kind: "call", mode: "spoken", seconds: Math.round(words / 140 * 60) });
    assert.equal(stumble.metrics.repeats, 3);
    assert.ok(stumble.scores.fluency <= 82);
});

test("legitimate doubled words and typed answers are not counted as stumbles", () => {
    const ok = analyse("That that is what I said, and it had had a very very big effect, so so it goes. ".repeat(4), { kind: "opinion", mode: "spoken", seconds: 40 });
    assert.equal(ok.metrics.repeats, 0);
    const typed = analyse("I I I went there there. ".repeat(10), { kind: "opinion", mode: "typed" });
    assert.equal(typed.metrics.repeats, 0);
    assert.equal(typed.metrics.pauses, 0);
});

test("spoken answers with no timing still get a neutral pace instead of a crash", () => {
    const r = analyse(SPOKEN, { kind: "call", mode: "spoken", seconds: 0 });
    assert.equal(r.scores.clarity, 70);
    assert.equal(r.metrics.wpm, 0);
});

test("curly apostrophes from phone keyboards count the same as straight ones", () => {
    const curly = analyse("My name is Rohit and I\u2019m a student. I\u2019m studying electrical engineering and I\u2019m looking for a goal.", { kind: "intro" });
    const straight = analyse("My name is Rohit and I'm a student. I'm studying electrical engineering and I'm looking for a goal.", { kind: "intro" });
    assert.equal(curly.metrics.words, straight.metrics.words);
    assert.deepEqual(curly.scores, straight.scores);
});

test("text in another script has no English words, so it cannot be scored", () => {
    assert.equal(analyse("मैं रोहित हूँ और मैं इलेक्ट्रिकल इंजीनियरिंग का छात्र हूँ", { kind: "intro" }).metrics.words, 0);
});

test("when every score is strong the tip says so instead of naming a trivial fix", () => {
    const r = analyse(GOOD_STAR, { kind: "behavioural" });
    assert.ok(Math.min(r.scores.clarity, r.scores.structure, r.scores.fluency, r.scores.vocabulary) >= 90);
    assert.match(r.focus, /delivery is clean/);
    assert.doesNotMatch(analyse(BAD, { kind: "behavioural" }).focus, /delivery is clean/);
});

test("choppy short sentences are told to join ideas, not to split them", () => {
    const r = analyse("I am Rohit. I study EE. I like circuits. I built a robot. I want a job. I work hard. I learn fast. I am ready.", { kind: "intro" });
    assert.match(r.focus, /choppy|Join|Add|Replace|Cut/);
    assert.doesNotMatch(r.focus, /Split your longest/);
});

test("every prompt has a model answer that is long enough and scores well on our own checker", () => {
    const { ANSWERS } = require("../config/commAnswers");
    assert.deepEqual(Object.keys(ANSWERS).sort(), PROMPTS.map((p) => p.id).sort());
    for (const p of PROMPTS) {
        const r = analyse(ANSWERS[p.id], { kind: p.kind });
        assert.ok(r.metrics.words >= KINDS[p.kind].minWords && r.metrics.words <= 130, `${p.id} has ${r.metrics.words} words`);
        assert.ok(r.scores.structure >= 75 && r.scores.overall >= 88, `${p.id} scores ${r.scores.overall} (structure ${r.scores.structure}, missing ${r.missing.join(", ")})`);
        assert.equal(r.fillers.length, 0, `${p.id} has filler words`);
    }
});

test("a greeting such as good morning is not counted as the weak word good", () => {
    assert.equal(analyse("Good morning. Good afternoon. Good luck to you all.", { kind: "call" }).weak.length, 0);
    assert.equal(analyse("It was a good result and a good plan.", { kind: "intro" }).weak[0].count, 2);
});

test("eye-contact numbers are cleaned, and too short or missing data is dropped", () => {
    assert.equal(cleanEye(null), null);
    assert.equal(cleanEye("x"), null);
    assert.equal(cleanEye({ seconds: 5, percent: 80, faceShare: 100 }), null);
    const e = cleanEye({ seconds: 40, percent: 150, faceShare: 99.6, awayCount: -3, longestAway: "abc" });
    assert.deepEqual(e, { percent: 100, faceShare: 100, awayCount: 0, longestAway: 0, seconds: 40 });
    assert.equal(cleanEye({ seconds: 40, percent: 90, faceShare: 40 }).percent, null);
    assert.equal(cleanEye({ seconds: 40, percent: null, faceShare: 90 }).percent, null);
    assert.equal(cleanEye({ seconds: 99999, percent: 50, faceShare: 90 }).seconds, 900);
});

test("eye-contact advice matches how much the student looked at the camera", () => {
    assert.equal(eyeAdvice(null), "");
    assert.match(eyeAdvice({ percent: null }), /could not see your face/);
    assert.match(eyeAdvice({ percent: 85, awayCount: 1, longestAway: 2.1 }), /Steady eye contact.*1 time,/);
    assert.match(eyeAdvice({ percent: 60, awayCount: 3, longestAway: 4 }), /Aim for 70%/);
    assert.match(eyeAdvice({ percent: 20, awayCount: 6, longestAway: 9 }), /interviewer's eyes/);
});
