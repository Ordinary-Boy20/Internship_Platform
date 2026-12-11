// Builds a day-by-day preparation plan for one job. Pure rules, no AI and no database, so it is easy to test.
//
// Inputs
//   startDate, targetDate   "YYYY-MM-DD" (the target is the test or interview day)
//   hoursPerDay             1 to 4
//   topics                  [{ topic, track, importance 1..3, average (0-100 or null), confident }]
//   rounds                  { aptitude, technical, hr } which stages the selection has
//   resumeFixes             short texts of the resume problems to fix first
//   projectIdea             { title, steps[] } or null
//   links                   { resume } path for resume tasks
//
// The plan is ordered by need: important topics the student is weak or new at get the most time,
// topics they already do well in get a quick check, and topics they mark as confident get almost none.

const MINUTES = { revise: 20, practise: 30, voice: 15, mock: 45, aptitude: 40, hr: 30, stories: 25, resume: 30, project: 60, projectQs: 25, review: 20, final: 30 };
const DAY_MS = 864e5;
const MAX_PER_TOPIC_PER_DAY = 2;

const toUtc = (s) => Date.parse(`${s}T00:00:00Z`);
const addDays = (s, n) => new Date(toUtc(s) + n * DAY_MS).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((toUtc(b) - toUtc(a)) / DAY_MS);

// 0..1: how much time this topic deserves. Untouched or weak topics that the job stresses score highest.
function needOf({ importance = 1, average = null, confident = false }) {
    let weakness;
    if (confident) weakness = 0.1;
    else if (average === null) weakness = 1;
    else if (average < 40) weakness = 1;
    else if (average < 60) weakness = 0.8;
    else if (average < 75) weakness = 0.5;
    else weakness = 0.2;
    return Math.round(((Math.min(Math.max(importance, 1), 3) / 3) * 0.5 + weakness * 0.5) * 100) / 100;
}

const practiseLink = (t) => `/student/prep?track=${encodeURIComponent(t.track)}&topic=${encodeURIComponent(t.topic)}`;

function buildPlan({ startDate, targetDate, hoursPerDay = 2, topics = [], rounds = {}, resumeFixes = [], projectIdea = null, links = {} }) {
    const hours = Math.min(Math.max(Math.round(hoursPerDay), 1), 4);
    const capacity = hours * 60;
    // Days before the target day. The target day itself is the test, so it holds no study.
    const N = Math.max(daysBetween(startDate, targetDate), 1);
    const crash = N <= 2;
    const last = N - 1;

    const ranked = topics
        .map((t) => ({ ...t, need: needOf(t) }))
        .sort((a, b) => b.need - a.need || a.topic.localeCompare(b.topic));

    const days = Array.from({ length: N }, (_, d) => ({ day: d, date: addDays(startDate, d), tasks: [], minutes: 0 }));
    const make = (type, title, detail, extra = {}) => ({ type, title, detail, minutes: MINUTES[type], done: false, ...extra });
    const put = (d, task, { force = false } = {}) => {
        const day = days[d];
        if (!day) return false;
        if (!force && day.minutes + task.minutes > capacity * 1.1) return false;
        day.tasks.push(task);
        day.minutes += task.minutes;
        return true;
    };

    // ---- Fixed tasks: placed on chosen days, most important first ----
    const topWeak = ranked[0];
    // With a single day there is no separate final day: the day itself is the revision, and practice comes first
    const single = N === 1;
    if (!single) put(last, make("final", "Final revision", `Skim your notes on ${ranked.slice(0, 3).map((t) => t.topic).join(", ") || "your weakest topics"}, check documents and timings, then rest.`,
        topWeak ? { topic: topWeak.topic, link: practiseLink(topWeak) } : {}), { force: true });
    const intro = make("hr", "Tell me about yourself", "Say your introduction out loud twice. Keep it under 90 seconds and end with why this job.", { link: "/student/prep?track=hr" });
    if (!single) put(last, intro, { force: true });

    if (resumeFixes.length) {
        put(0, make("resume", `Fix your resume: ${resumeFixes[0]}`, "Open your tailored resume and fix this first. Recruiters read the resume before anything else.", { link: links.resume || "/student/resumes" }), { force: true });
        if (!crash && resumeFixes[1]) put(Math.min(1, last), make("resume", `Fix your resume: ${resumeFixes[1]}`, "A second fix from the list.", { link: links.resume || "/student/resumes" }));
    }

    if (!crash) {
        if (N >= 3) {
            const mockDay = Math.min(Math.max(Math.floor(N * 0.65), 1), last - 1);
            // A mock takes 45 minutes, so on a 1-hour day it is only added when it fits
            put(mockDay, make("mock", "Mock interview", "Take a timed mock interview. Afterwards, redo the questions you scored lowest on.", { link: "/student/mock" }), { force: hours >= 2 });
            if (N >= 10) put(Math.max(last - 2, mockDay + 2), make("mock", "Second mock interview", "Another timed mock. Compare your score with the first one.", { link: "/student/mock" }), { force: true });
        }
        if (rounds.aptitude) {
            for (let d = 1; d < last; d += 3) put(d, make("aptitude", "Aptitude set", "Do one timed aptitude set. Review every wrong answer.", { link: "/student/aptitude" }));
        }
        if (rounds.hr && N >= 4) {
            put(Math.max(last - 1, 1), make("stories", "Prepare your stories", "Pick two stories (a team, a failure or a challenge) in the STAR format and say them out loud.", { link: "/student/stories" }));
        }
        if (projectIdea && hours >= 2 && N >= 7) {
            const steps = projectIdea.steps.slice(0, Math.min(4, Math.floor(N / 2)));
            steps.forEach((step, i) => put(Math.min(1 + i * 2, last - 2), make("project", `Project: ${projectIdea.title} (step ${i + 1})`, step, { link: links.resume || "/student/resumes/tailor" })));
        }
        put(Math.max(last - 2, 0), make("projectQs", "Prepare answers about your projects", "For each project on your resume, write down: what it does, your part, a problem you solved and how you tested it. Practise saying it.", { link: links.questions || null }));
    }

    // ---- Flexible practice tasks, shared out by need ----
    // Long plans repeat practice: one extra round for every week available, so a month is not mostly empty
    const extraRounds = crash ? 0 : Math.min(Math.floor(N / 7), 3);
    const queueByTopic = (crash ? ranked.filter((t) => !t.confident) : ranked).map((t, rank) => {
        const list = [];
        const heavy = t.need >= 0.75, mid = t.need >= 0.45;
        if (!t.confident && (t.average === null || t.average < 75) && (!crash || rank === 0)) {
            list.push(make("revise", `Revise ${t.topic}`, "Read the study notes and key ideas, then close them and explain the topic in your own words.", { topic: t.topic, link: practiseLink(t) }));
        }
        const practiseCount = crash ? 1 : (heavy ? 3 : mid ? 2 : 1) + (t.need >= 0.45 ? extraRounds : 0);
        for (let i = 0; i < practiseCount; i++) {
            list.push(make("practise", `Practise ${t.topic}`, i === 0 ? "Answer 8 to 10 questions. Read the model answer after each one." : "Do the questions you have not tried yet, then redo the ones you scored low on.", { topic: t.topic, link: practiseLink(t) }));
            if (i === 0 && !crash && ranked.indexOf(t) < 2) list.push(make("voice", `Say it out loud: ${t.topic}`, "Answer one question aloud with voice practice and check your pace and filler words.", { topic: t.topic, link: practiseLink(t) }));
        }
        return list;
    });
    // Round robin so each day mixes topics, with the neediest topic first
    const queue = [];
    for (let r = 0; queueByTopic.some((l) => r < l.length); r++) queueByTopic.forEach((l) => { if (r < l.length) queue.push(l[r]); });
    const limited = crash ? queue.slice(0, 6) : queue;

    const lastStudyDay = last - 1; // the last day only holds the final revision
    const studyDays = Math.max(lastStudyDay + 1, 1);
    const remaining = [...limited];
    // Spread the practice evenly over the study days instead of piling it on the first days.
    // Pass 1 gives each day an even share; pass 2 uses any room left, so nothing that fits is dropped.
    const share = Math.max(MINUTES.revise, Math.ceil(remaining.reduce((n, t) => n + t.minutes, 0) / studyDays));
    for (const pass of [1, 2]) {
        for (let d = 0; d < studyDays && remaining.length; d++) {
            if (N === 1 && d > 0) break;
            const usedTopic = {};
            let flexMinutes = 0;
            days[d].tasks.forEach((t) => { if (t.topic) usedTopic[t.topic] = (usedTopic[t.topic] || 0) + 1; });
            for (let i = 0; i < remaining.length;) {
                const t = remaining[i];
                const blocked = t.topic && (usedTopic[t.topic] || 0) >= MAX_PER_TOPIC_PER_DAY;
                const fits = days[d].minutes + t.minutes <= capacity * 1.1;
                const withinShare = pass === 2 || flexMinutes === 0 || flexMinutes + t.minutes <= share + 10;
                if (!blocked && fits && withinShare) {
                    put(d, t, { force: true });
                    flexMinutes += t.minutes;
                    if (t.topic) usedTopic[t.topic] = (usedTopic[t.topic] || 0) + 1;
                    remaining.splice(i, 1);
                } else i++;
            }
        }
    }
    const skipped = remaining.length;
    if (single) put(0, intro); // only if there is room left after the practice

    // Spare time on a study day goes to redoing weak questions, so no day is empty
    if (!crash && topWeak) {
        for (let d = 0; d <= lastStudyDay; d++) {
            if (days[d].minutes + MINUTES.review <= capacity) {
                const target = ranked[d % Math.min(ranked.length, 3)];
                put(d, make("review", `Redo your weakest ${target.topic} questions`, "Open the questions you scored lowest on and answer them again without looking.", { topic: target.topic, link: practiseLink(target) }));
            }
        }
    }

    // Order inside a day: resume and revision first, then practice, mock and tests, then the wrap-up
    const order = { resume: 0, revise: 1, project: 2, practise: 3, voice: 4, review: 5, aptitude: 6, mock: 7, projectQs: 8, stories: 9, hr: 10, final: 11 };
    const tasks = [];
    days.forEach((day) => {
        day.tasks.sort((a, b) => order[a.type] - order[b.type]);
        day.tasks.forEach((t, i) => tasks.push({ ...t, id: `${day.day}-${i}`, day: day.day, date: day.date }));
    });
    return { tasks, days: N, crash, skipped, capacity, startDate, targetDate };
}

module.exports = { buildPlan, needOf, daysBetween, addDays, MINUTES };
