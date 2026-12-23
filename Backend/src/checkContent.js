// Checks the career track content that ships with the code. Run: npm run check:content
// Add --videos to also ask YouTube whether every lesson video still exists (needs internet).
// Exits with 1 when something is wrong, so a pull request can be blocked on it.
const { TRACKS, ITEMS, lessonsFor, roadmapFor } = require("./data/tracks");

const errors = [];
const notes = [];
const bad = (where, text) => errors.push(`${where}: ${text}`);

const videos = [];
let lessonCount = 0;

for (const track of TRACKS) {
    const modules = track.groups.flatMap((g) => g.modules);
    const keys = new Set(modules.map((m) => m.key));
    if (keys.size !== modules.length) bad(track.key, "two modules share a key");

    for (const m of modules) {
        const where = `${track.key}/${m.key}`;
        const questions = ITEMS.filter((i) => i.track === track.key && i.module === m.key);
        const lessons = lessonsFor(track.key, m.key);
        lessonCount += lessons.length;

        // questions
        const seen = new Set();
        for (const q of questions) {
            const label = `"${q.text.slice(0, 50)}"`;
            if (seen.has(q.key)) bad(where, `the same question twice: ${label}`);
            seen.add(q.key);
            if (!q.topic) bad(where, `a question has no topic: ${label}`);
            if (q.kind === "mcq") {
                if (q.options.length < 3) bad(where, `fewer than three options: ${label}`);
                if (new Set(q.options).size !== q.options.length) bad(where, `two options are the same: ${label}`);
                if (!q.explanation) bad(where, `no explanation: ${label}`);
            } else if (!q.explanation) bad(where, `an open question has no model answer: ${label}`);
        }

        // lessons
        const ids = new Set();
        for (const l of lessons) {
            if (ids.has(l.id)) bad(where, `two lessons share the id "${l.id}"`);
            ids.add(l.id);
            if (!l.topics.length) bad(`${where}/${l.id}`, "no topics");
            if (l.points.length < 2) bad(`${where}/${l.id}`, "fewer than two key points");
            if (!l.example || !l.example.code) bad(`${where}/${l.id}`, "no worked example");
            if ((l.moreExamples || []).some((e) => !e.title || !e.code || !e.output)) bad(`${where}/${l.id}`, "an extra example lacks a title, code or output");
            for (const v of l.videos) {
                if (!/^[\w-]{11}$/.test(v.id)) bad(`${where}/${l.id}`, `video id "${v.id}" is not 11 characters`);
                if (!v.title || !v.channel) bad(`${where}/${l.id}`, `video ${v.id} lacks a title or channel`);
                videos.push({ ...v, at: `${where}/${l.id}` });
            }
        }
        if (questions.length && lessons.length) {
            const asked = new Set(questions.map((q) => q.topic));
            const taught = new Set(lessons.flatMap((l) => l.topics));
            for (const l of lessons) {
                const missing = l.topics.filter((t) => !asked.has(t));
                if (missing.length) bad(`${where}/${l.id}`, `no question for topic ${missing.join(", ")}`);
            }
            for (const t of asked) if (!taught.has(t)) bad(where, `questions on "${t}" but no lesson teaches it`);
        }
        if (!questions.length && !lessons.length) notes.push(`${where}: no public content (it may be loaded privately)`);
        else if (lessons.length && !lessons.some((l) => l.videos.length)) notes.push(`${where}: no lesson has a video`);
    }

    // timed tests
    for (const t of track.tests || []) {
        for (const [key, count] of t.sections) {
            if (!keys.has(key)) { bad(`${track.key}/${t.key}`, `section "${key}" is not a module`); continue; }
            const have = ITEMS.filter((i) => i.track === track.key && i.module === key && i.kind === "mcq").length;
            if (have && have < count) bad(`${track.key}/${t.key}`, `asks ${count} from "${key}" but only ${have} multiple choice questions exist`);
        }
    }

    // roadmap
    const road = roadmapFor(track.key);
    if (road) {
        const ids = [...road.stages.flatMap((s) => [...s.topics, ...s.proof]), ...road.projects.flatMap((p) => p.deliver)].map((x) => x.id);
        if (new Set(ids).size !== ids.length) bad(`${track.key}/roadmap`, "two items share an id");
        for (const s of road.stages) for (const tp of s.topics) {
            if (tp.module && !keys.has(tp.module)) bad(`${track.key}/roadmap`, `${tp.id} links to a missing module "${tp.module}"`);
        }
    }
}

const sameVideo = new Map();
for (const v of videos) sameVideo.set(v.id, [...(sameVideo.get(v.id) || []), v.at]);
for (const [id, at] of sameVideo) if (at.length > 1) notes.push(`video ${id} is used in ${at.length} lessons: ${at.join(", ")}`);

async function askYouTube() {
    const wrong = [];
    for (const v of [...new Map(videos.map((x) => [x.id, x])).values()]) {
        let res;
        for (let i = 0; i < 5 && !res; i++) {
            try { res = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${v.id}`); }
            catch { await new Promise((r) => setTimeout(r, 1500 * (i + 1))); }
        }
        if (!res || !res.ok) { wrong.push(`${v.at}: video ${v.id} is not available (${res ? res.status : "no answer"})`); continue; }
        const info = await res.json();
        const norm = (s) => s.toLowerCase().replace(/\W/g, "");
        if (!norm(info.author_name).includes(norm(v.channel).slice(0, 6))) notes.push(`${v.at}: video ${v.id} is by "${info.author_name}", the lesson says "${v.channel}"`);
    }
    return wrong;
}

(async () => {
    if (process.argv.includes("--videos")) for (const w of await askYouTube()) bad("videos", w);
    const questionCount = ITEMS.length;
    console.log(`${TRACKS.length} tracks, ${lessonCount} lessons, ${questionCount} questions, ${videos.length} video links`);
    for (const n of notes) console.log(`note   ${n}`);
    for (const e of errors) console.log(`ERROR  ${e}`);
    console.log(errors.length ? `${errors.length} problem(s) found` : "Content is consistent");
    process.exit(errors.length ? 1 : 0);
})();
