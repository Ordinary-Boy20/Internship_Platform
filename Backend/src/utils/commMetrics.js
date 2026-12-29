// Scores a communication answer with plain rules: no database, no network, no AI.
// It measures surface features (filler words, sentence length, structure cues, repeated words, pace). It cannot judge
// whether the content is correct or persuasive, so the page says that too.

const FILLERS = ["um", "umm", "uh", "uhh", "erm", "you know", "i mean", "kind of", "sort of", "basically", "actually", "literally", "you see", "like,"];
const WEAK = ["very", "really", "good", "nice", "thing", "things", "stuff", "lot", "lots", "bad", "big", "great"];

// Words or phrases that show a part of an answer is present. Each group is one part; an answer scores for the parts it has.
// Simple personal questions all want the same four parts, whatever the topic
const SIMPLE = [
    ["a direct answer about yourself", [" i ", " i'm ", " my ", " me "]],
    ["a reason", ["because", "since", "so that", "that is why", "that's why", "helps me", "help me", "the reason"]],
    ["a small example or detail", ["for example", "for instance", "such as", "last ", "once", "every ", "when i", "yesterday", "usually"]],
    ["a closing line", [" so ", "overall", " now ", "i hope", "i want", "i feel", "in short", "i enjoyed", "thank you"]],
];
const STRUCTURE = {
    about: SIMPLE,
    daily: SIMPLE,
    hr: SIMPLE,
    intro: [
        ["who you are", ["my name", "i am", "i'm", "myself"]],
        ["what you study or have done", ["studying", "student", "b.tech", "btech", "engineering", "final year", "pursuing", "completed", "nit"]],
        ["a skill or interest", ["skill", "interest", "passion", "project", "good at", "enjoy", "strength", "experience"]],
        ["a goal", ["want", "goal", "aim", "looking", "hope", "plan to", "aspire"]],
    ],
    project: [
        ["what problem it solves", ["problem", "aim", "goal", "purpose", "objective", "designed to", "used to", "helps"]],
        ["what you personally did", ["i built", "i designed", "i wrote", "i made", "i developed", "i implemented", "i tested", "my part", "my role", "i was responsible"]],
        ["the tools or method", ["using", "used", "sensor", "circuit", "code", "python", "arduino", "matlab", "simulation", "algorithm", "microcontroller", "software"]],
        ["a result or learning", ["result", "tested", "measured", "accuracy", "improved", "reduced", "learned", "learnt", "outcome", "achieved", "worked"]],
    ],
    concept: [
        ["a definition", ["is a", "is the", "is an", "refers to", "means", "is defined", "is used to", "are used"]],
        ["an example", ["for example", "for instance", "such as", "e.g", "like a", "imagine", "consider"]],
        ["a reason", ["because", "so that", "therefore", "as a result", "this is why", "which is why", "since"]],
        ["a summary or use", ["in short", "in summary", "overall", "to sum up", "in simple words", "in practice", "important"]],
    ],
    behavioural: [
        ["the situation", ["when", "during", "once", "last year", "in my", "at that time", "there was"]],
        ["the task", ["my task", "i had to", "i was responsible", "i needed to", "the goal was", "i was asked", "we had to"]],
        ["the action you took", ["i decided", "i started", "i organised", "i organized", "i asked", "i created", "i planned", "i talked", "i spoke", "i suggested", "i divided", "i took"]],
        ["the result", ["result", "outcome", "finally", "in the end", "as a result", "achieved", "we completed", "i learned", "i learnt", "it worked"]],
    ],
    opinion: [
        ["your position", ["i believe", "i think", "in my view", "i feel", "i would argue", "my opinion", "i support", "i disagree", "i agree"]],
        ["a reason", ["because", "since", "the reason", "this is why", "due to"]],
        ["an example", ["for example", "for instance", "such as", "e.g", "in india", "consider"]],
        ["a conclusion", ["in conclusion", "to conclude", "overall", "in short", "therefore", "to sum up", "so,"]],
    ],
    call: [
        ["a greeting", ["hello", "hi ", "good morning", "good afternoon", "good evening", "namaste", "sir", "madam", "dear"]],
        ["why you are calling", ["calling", "i wanted to", "i would like to", "regarding", "reason for", "i am writing", "writing to", "request"]],
        ["a clear ask or next step", ["please", "kindly", "could you", "would you", "let me know", "i would appreciate", "can you", "is it possible"]],
        ["a polite closing", ["thank you", "thanks", "have a good", "take care", "regards", "appreciate your time", "sincerely"]],
    ],
};

const TIPS = {
    clarity: "Split long sentences. Aim for one idea per sentence, about 10 to 20 words.",
    structure: "Cover every part of the answer.",
    fluency: "Cut filler words. Pause silently instead of saying them.",
    vocabulary: "Swap weak words for exact ones, and avoid repeating the same words.",
};

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const wordsOf = (text) => String(text || "").toLowerCase().match(/[a-z0-9]+(?:'[a-z]+)?/g) || [];
const count = (haystack, needle) => {
    let n = 0;
    for (let i = haystack.indexOf(needle); i !== -1; i = haystack.indexOf(needle, i + needle.length)) n++;
    return n;
};
// Whole-word match so "um" is not found inside "summary"
const wordCount = (text, phrase) => {
    const re = new RegExp(`(?<![a-z0-9])${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`, "g");
    return (text.match(re) || []).length;
};

function splitSentences(text) {
    return String(text || "").split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => wordsOf(s).length >= 2);
}

// kind: one of the prompt kinds. mode: "typed" or "spoken". seconds: speaking time, used only for spoken answers.
function analyse(text, { kind = "intro", mode = "typed", seconds = 0, pauses = 0, longestPause = 0 } = {}) {
    // Phone keyboards type curly quotes, which would split "I’m" into two words
    const raw = String(text || "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').trim();
    const lower = ` ${raw.toLowerCase().replace(/\s+/g, " ")} `;
    const words = wordsOf(raw);
    const total = words.length;
    const sentences = splitSentences(raw);
    const spoken = mode === "spoken";

    // Fillers
    const fillers = FILLERS.map((f) => ({ word: f.replace(",", ""), count: f.endsWith(",") ? count(lower, f) : wordCount(lower, f) }))
        .filter((f) => f.count > 0).sort((a, b) => b.count - a.count);
    const fillerTotal = fillers.reduce((n, f) => n + f.count, 0);
    const fillerRate = total ? (fillerTotal / total) * 100 : 0;

    // Weak words
    // "Good morning", "good afternoon" and "good luck" are greetings, not a vague adjective
    const GREETING_NEXT = new Set(["morning", "afternoon", "evening", "night", "luck", "day", "bye"]);
    const weakCount = (w) => words.filter((x, i) => x === w && !(w === "good" && GREETING_NEXT.has(words[i + 1]))).length;
    const weak = WEAK.map((w) => ({ word: w, count: weakCount(w) })).filter((w) => w.count > 0).sort((a, b) => b.count - a.count);
    const weakRate = total ? (weak.reduce((n, w) => n + w.count, 0) / total) * 100 : 0;

    // Variety in the first 150 words
    const head = words.slice(0, 150);
    const unique = head.length ? new Set(head).size / head.length : 0;

    // Spoken answers: pace (words a minute while speaking) and repeated words ("the the"), which a transcript shows as stumbles
    let wpm = 0;
    if (spoken && seconds >= 10) wpm = Math.round(total / (seconds / 60));
    const paceScore = wpm ? 100 - (wpm < 120 ? (120 - wpm) * 1.2 : wpm > 160 ? (wpm - 160) * 1.2 : 0) : 70;
    const KEEP_DOUBLE = new Set(["that", "had", "very", "so", "no", "bye"]);
    const repeats = spoken ? words.filter((w, i) => i > 0 && w === words[i - 1] && !KEEP_DOUBLE.has(w)).length : 0;
    const longPauses = spoken ? Math.max(0, Math.round(Number(pauses) || 0)) : 0;

    // Clarity: sentence length for typed text; for speech a transcript has no punctuation, so it is the steadiness of the pace
    const avg = sentences.length ? total / sentences.length : total;
    const longest = sentences.reduce((a, s) => (wordsOf(s).length > wordsOf(a).length ? s : a), "");
    const veryLong = sentences.filter((s) => wordsOf(s).length > 35).length;
    let clarity;
    if (spoken) clarity = paceScore;
    else {
        clarity = avg < 10 ? 100 - (10 - avg) * 6 : avg > 20 ? 100 - (avg - 20) * 4 : 100;
        clarity -= Math.min(30, veryLong * 6);
    }

    // Structure: how many of the four expected parts are present
    const parts = STRUCTURE[kind] || STRUCTURE.intro;
    const found = parts.map(([label, cues]) => ({ label, has: cues.some((c) => lower.includes(c)) }));
    const missing = found.filter((p) => !p.has).map((p) => p.label);
    const structure = (found.filter((p) => p.has).length / parts.length) * 100;

    // Fluency: fillers, repeated sentence openings, and pace for spoken answers
    const starts = sentences.map((s) => wordsOf(s)[0]);
    const topStart = Math.max(0, ...[...new Set(starts)].map((w) => starts.filter((x) => x === w).length));
    let fluency = 100 - fillerRate * 12;
    if (!spoken && sentences.length >= 4 && topStart / sentences.length >= 0.5) fluency -= 10;
    if (spoken) fluency -= Math.min(40, longPauses * 8) + Math.min(30, repeats * 6);

    // Vocabulary: variety, and few weak words
    const vocabulary = ((unique - 0.35) / 0.35) * 100 - weakRate * 6;

    const scores = { clarity: clamp(clarity), structure: clamp(structure), fluency: clamp(fluency), vocabulary: clamp(vocabulary) };
    scores.overall = clamp((scores.clarity + scores.structure + scores.fluency + scores.vocabulary) / 4);

    // The one thing to fix: the lowest score, said with the detail behind it
    const lowest = Object.keys(TIPS).sort((a, b) => scores[a] - scores[b])[0];
    let focus = TIPS[lowest];
    // With every score strong there is nothing real to fix, and naming the "lowest" would be noise
    const strong = Math.min(scores.clarity, scores.structure, scores.fluency, scores.vocabulary) >= 90;
    if (lowest === "structure" && missing.length) focus = `Add ${missing.slice(0, 2).join(" and ")}.`;
    else if (lowest === "fluency" && spoken && longPauses >= 2) focus = `You went quiet for more than two seconds ${longPauses} times (longest ${Math.round(longestPause)} s). Take a breath, plan the next point in your head, then keep going.`;
    else if (lowest === "fluency" && spoken && repeats >= 2) focus = `You repeated words ${repeats} times, like "the the". Slow down slightly so your words keep up with your thoughts.`;
    else if (lowest === "fluency" && fillers[0]) focus = `Cut "${fillers[0].word}" (used ${fillers[0].count} time${fillers[0].count === 1 ? "" : "s"}). Pause silently instead.`;
    else if (lowest === "clarity" && spoken && wpm) focus = wpm < 120 ? `You spoke at ${wpm} words a minute, which is slow. Aim for 130 to 150.` : `You spoke at ${wpm} words a minute, which is fast. Slow down to 130 to 150 so people can follow.`;
    else if (lowest === "clarity" && avg < 10) focus = `Your sentences are very short (about ${Math.round(avg)} words), which sounds choppy. Join related ideas with "and", "because" or "so".`;
    else if (lowest === "clarity" && longest) focus = `Split your longest sentence (${wordsOf(longest).length} words): "${longest.slice(0, 70)}${longest.length > 70 ? "..." : ""}"`;
    else if (lowest === "vocabulary" && weak[0]) focus = `Replace "${weak[0].word}" with a more exact word.`;
    else if (lowest === "vocabulary") focus = "Vary your words: try not to repeat the same word or phrase so often.";
    if (strong) focus = "Your delivery is clean. These scores cannot judge your content, so ask a friend or a teacher to listen and tell you what was unclear or missing.";

    return {
        metrics: {
            words: total, sentences: sentences.length, avgSentenceWords: Math.round(avg * 10) / 10, longestSentenceWords: wordsOf(longest).length,
            fillerTotal, fillerPer100: Math.round(fillerRate * 10) / 10, uniqueRatio: Math.round(unique * 100) / 100, wpm,
            pauses: longPauses, longestPause: spoken ? Math.round(Number(longestPause) || 0) : 0, repeats,
        },
        scores,
        fillers: fillers.slice(0, 5),
        weak: weak.slice(0, 5),
        parts: found,
        missing,
        focus,
    };
}

// Turns the camera's eye-contact numbers into one short piece of advice. These numbers are an estimate from face tracking,
// and they are kept apart from the overall score because they cannot tell reading from thinking.
function cleanEye(raw) {
    if (!raw || typeof raw !== "object") return null;
    const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
    const seconds = Math.round(num(raw.seconds, 0, 900));
    if (seconds < 10) return null;
    const faceShare = Math.round(num(raw.faceShare, 0, 100));
    const percent = raw.percent === null || raw.percent === undefined || faceShare < 60 ? null : Math.round(num(raw.percent, 0, 100));
    return { percent, faceShare, awayCount: Math.round(num(raw.awayCount, 0, 200)), longestAway: Math.round(num(raw.longestAway, 0, 600) * 10) / 10, seconds };
}

function eyeAdvice(eye) {
    if (!eye) return "";
    if (eye.percent === null) return "The camera could not see your face for enough of the answer to judge eye contact. Sit facing the camera with light on your face, and keep your whole face in the picture.";
    const away = eye.awayCount ? ` You looked away ${eye.awayCount} time${eye.awayCount === 1 ? "" : "s"}, the longest for ${eye.longestAway} seconds.` : "";
    if (eye.percent >= 75) return `Steady eye contact: you looked at the camera about ${eye.percent}% of the time.${away} Keep it, and remember to look at the lens, not at your own face on the screen.`;
    if (eye.percent >= 50) return `You looked at the camera about ${eye.percent}% of the time.${away} Aim for 70% or more: look at the lens while you speak, and glance away only briefly to think.`;
    return `You looked at the camera only about ${eye.percent}% of the time.${away} Treat the lens as the interviewer's eyes. Look up between sentences instead of down, and keep notes out of sight.`;
}

module.exports = { analyse, FILLERS, WEAK, STRUCTURE, cleanEye, eyeAdvice };
