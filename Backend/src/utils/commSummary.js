// Turns a student's saved entries into the tracker: streak, calendar, weekly trend and weakest skill. Pure code, no database.
const { dayNumber } = require("../config/commPrompts");

const SKILLS = ["clarity", "structure", "fluency", "vocabulary"];
const avg = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);
const dayString = (n) => new Date(n * 86400000).toISOString().slice(0, 10);

// entries: [{ day: "YYYY-MM-DD", scores: { clarity, structure, fluency, vocabulary, overall } }], today: "YYYY-MM-DD"
function buildSummary(entries, today) {
    const todayN = dayNumber(today);
    const byDay = new Map();
    for (const e of entries) {
        if (!byDay.has(e.day)) byDay.set(e.day, []);
        byDay.get(e.day).push(e);
    }
    const days = [...byDay.keys()].map(dayNumber).sort((a, b) => a - b);
    const set = new Set(days);

    // Current streak: counts back from today, or from yesterday when today has no entry yet
    let streak = 0;
    for (let n = set.has(todayN) ? todayN : todayN - 1; set.has(n); n--) streak++;
    let best = 0;
    let run = 0;
    days.forEach((n, i) => { run = i && n === days[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });

    // Last 28 days for the calendar
    const calendar = [];
    for (let n = todayN - 27; n <= todayN; n++) {
        const day = dayString(n);
        const list = byDay.get(day) || [];
        calendar.push({ day, count: list.length, overall: avg(list.map((e) => e.scores.overall)) });
    }

    // Eight weeks, newest last. A week is seven days ending today, so it needs no calendar rules.
    const weeks = [];
    for (let w = 7; w >= 0; w--) {
        const from = todayN - w * 7 - 6;
        const to = todayN - w * 7;
        const inWeek = entries.filter((e) => { const n = dayNumber(e.day); return n >= from && n <= to; });
        const row = { from: dayString(from), to: dayString(to), entries: inWeek.length, days: new Set(inWeek.map((e) => e.day)).size, overall: avg(inWeek.map((e) => e.scores.overall)) };
        SKILLS.forEach((s) => { row[s] = avg(inWeek.map((e) => e.scores[s])); });
        weeks.push(row);
    }

    // Weakest skill over the last 14 days, and how this week compares with the one before
    const recent = entries.filter((e) => dayNumber(e.day) > todayN - 14);
    const skillAvg = {};
    SKILLS.forEach((s) => { skillAvg[s] = avg(recent.map((e) => e.scores[s])); });
    const rated = SKILLS.filter((s) => skillAvg[s] !== null);
    const weakest = rated.length ? rated.sort((a, b) => skillAvg[a] - skillAvg[b])[0] : null;
    const thisWeek = weeks[7].overall;
    const lastWeek = weeks[6].overall;

    return {
        streak, bestStreak: best, daysPracticed: set.size, entryCount: entries.length,
        practisedToday: set.has(todayN), calendar, weeks, skillAvg, weakest,
        change: thisWeek !== null && lastWeek !== null ? thisWeek - lastWeek : null,
    };
}

module.exports = { buildSummary, SKILLS };
