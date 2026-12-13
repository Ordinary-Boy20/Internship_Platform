// The rules of a mock interview, with no database or network: which questions make up each round,
// which cross-question to ask, and how the finished interview is scored.

const shuffle = (list, random = Math.random) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

// Takes `count` questions, spread across topics, preferring ones not asked in recent interviews
function pickSpread(questions, count, recent = new Set(), random = Math.random) {
    const groups = new Map();
    shuffle(questions, random)
        .sort((a, b) => Number(recent.has(String(a._id))) - Number(recent.has(String(b._id))))
        .forEach((q) => {
            if (!groups.has(q.topic)) groups.set(q.topic, []);
            groups.get(q.topic).push(q);
        });
    const queues = shuffle([...groups.values()], random);
    const picked = [];
    while (picked.length < count && queues.some((g) => g.length)) {
        for (const g of queues) if (g.length && picked.length < count) picked.push(g.shift());
    }
    return picked;
}

// Questions built in code (not from the bank) get their own expected points so they can be scored too
const PROJECT_POINTS = [
    { label: "Say what the project does or what problem it solves", keywords: ["problem", "aim", "goal", "purpose", "it is a", "system that", "used to", "helps", "solve"] },
    { label: "Say what you personally did (use I)", keywords: ["i built", "i designed", "i wrote", "i made", "i used", "i implemented", "i tested", "i was", "my role", "my part", "i chose", "i did"] },
    { label: "Name the tools or technical approach", keywords: ["using", "used", "with", "algorithm", "sensor", "code", "library", "circuit", "model", "python", "sql", "microcontroller"] },
    { label: "Give a result, a test or something you learned", keywords: ["result", "tested", "measured", "accuracy", "improved", "reduced", "learned", "learnt", "worked", "%", "percent", "seconds"] },
];

const GENERIC_PROJECTS = [
    "Walk me through your best project in two minutes: what it does and what your part was.",
    "What was the hardest technical problem in your project, and how did you solve it?",
    "How did you test that your project works, and how would you prove it to me?",
    "Why did you choose those tools or components? What else did you consider?",
    "If you had two more weeks on your project, what would you improve and why?",
];

const bankTurn = (q, round) => ({
    kind: "bank", round, topic: q.topic, difficulty: q.difficulty, text: q.text,
    questionId: q._id, keyPoints: q.keyPoints || [], modelAnswer: q.modelAnswer || "",
});

const projectTurn = (text) => ({ kind: "project", round: "Projects", topic: "Projects", difficulty: "medium", text, keyPoints: PROJECT_POINTS, modelAnswer: "" });

// How a full interview of `length` questions is split between rounds
const splitFull = (length) => {
    const projects = length >= 12 ? 3 : length >= 8 ? 2 : 1;
    const behavioural = length >= 12 ? 2 : 1;
    return { intro: 1, projects, behavioural, technical: length - 1 - projects - behavioural };
};

// `hr` is the HR bank, `technical` the role's bank, `projectTexts` questions built from the resume
function composeTurns({ mode, length, hr = [], technical = [], projectTexts = [], recent = new Set(), random = Math.random }) {
    const intro = pickSpread(hr.filter((q) => q.text === "Tell me about yourself."), 1, recent, random);
    const behavioural = hr.filter((q) => q.topic !== "Introduction");
    const projects = (projectTexts.length ? projectTexts : GENERIC_PROJECTS);

    if (mode === "technical") return pickSpread(technical, length, recent, random).map((q) => bankTurn(q, "Technical"));
    if (mode === "project") return shuffle(projects, random).slice(0, length).map(projectTurn);
    if (mode === "hr") {
        return [
            ...intro.map((q) => bankTurn(q, "Introduction")),
            ...pickSpread(behavioural, length - intro.length, recent, random).map((q) => bankTurn(q, "HR")),
        ];
    }
    const split = splitFull(length);
    return [
        ...intro.map((q) => bankTurn(q, "Introduction")),
        ...shuffle(projects, random).slice(0, split.projects).map(projectTurn),
        ...pickSpread(technical, split.technical, recent, random).map((q) => bankTurn(q, "Technical")),
        ...pickSpread(behavioural, split.behavioural, recent, random).map((q) => bankTurn(q, "HR")),
    ];
}

const words = (text) => String(text || "").trim().split(/\s+/).filter(Boolean).length;

// A cross-question for one answer, without AI. It probes the first point the answer missed,
// or asks for an example when nothing was missed.
function ruleFollowUp(turn, answer, result) {
    const base = { kind: "followup", round: turn.round, topic: turn.topic, difficulty: turn.difficulty, modelAnswer: turn.modelAnswer || "" };
    const missed = turn.keyPoints.find((p) => result.missed.includes(p.label));
    if (words(answer) < 18) {
        return {
            ...base, text: "That was quite short. Explain it again in more detail, as if I have never heard of it.",
            keyPoints: turn.keyPoints,
        };
    }
    if (missed) {
        let text;
        if (turn.kind === "project") text = `I still want to hear this about your project: ${missed.label.toLowerCase()}. Tell me.`;
        else if (turn.topic === "Behavioural" || turn.topic === "Introduction") text = `You did not cover this part: ${missed.label.split(":")[0].toLowerCase()}. Tell me about it.`;
        else text = `You left out something important. How does "${missed.keywords[0].trim()}" come into this?`;
        return { ...base, text, keyPoints: [missed] };
    }
    if (turn.kind === "project") {
        return {
            ...base,
            text: "Good. If that project had to handle ten times more data or load, what would break first, and what would you change?",
            keyPoints: [
                { label: "Name the weak point", keywords: ["break", "fail", "slow", "bottleneck", "memory", "limit", "problem", "error", "crash", "would"] },
                { label: "Say what you would change", keywords: ["change", "use", "add", "improve", "replace", "optimi", "index", "split", "cache", "move", "increase"] },
            ],
        };
    }
    if (turn.topic === "Behavioural" || turn.topic === "Introduction" || turn.topic === "Motivation") {
        return {
            ...base,
            text: "Thank you. Give me one specific moment from your own experience that proves what you just said.",
            keyPoints: [
                { label: "A specific moment", keywords: ["when", "during", "once", "last", "in my", "in our", "semester", "project", "internship"] },
                { label: "What you did and what happened", keywords: ["i did", "i built", "i made", "i decided", "i asked", "i worked", "result", "finally", "learned", "so i", "we finished", "improved"] },
            ],
        };
    }
    return {
        ...base,
        text: "Good. Now give me one practical example of this, and one thing that could go wrong.",
        keyPoints: [
            { label: "A practical example", keywords: ["example", "for instance", "such as", "when", "in my", "we used", "i used", "suppose"] },
            { label: "A risk, limit or trade-off", keywords: ["wrong", "fail", "risk", "problem", "issue", "limit", "however", "but", "trade", "careful", "error"] },
        ],
    };
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

function deliveryScore(speech) {
    let score = 100;
    if (speech.wpm < 100) score -= (100 - speech.wpm) * 0.8;
    if (speech.wpm > 170) score -= (speech.wpm - 170) * 0.8;
    score -= (speech.fillers / Math.max(speech.words, 1)) * 100 * 6;
    score -= speech.longPauses * 8;
    return clamp(score);
}

// The scorecard. Questions never reached count against knowledge, as they would in a real interview.
function scorecard(turns) {
    const answered = turns.filter((t) => t.answer);
    const scored = turns.filter((t) => typeof t.score === "number");
    const spoken = answered.filter((t) => t.speech && t.speech.words > 0);
    const knowledge = clamp(mean(scored.map((t) => t.score)));
    const delivery = spoken.length ? clamp(mean(spoken.map((t) => deliveryScore(t.speech)))) : null;
    const depth = clamp(mean(answered.map((t) => Math.min(100, (words(t.answer) / 80) * 100))));
    const completion = turns.length ? clamp((answered.length / turns.length) * 100) : 0;

    const parts = [[knowledge, 0.55], [delivery, 0.2], [depth, 0.15], [completion, 0.1]].filter(([v]) => v !== null);
    const overall = answered.length ? clamp(parts.reduce((n, [v, w]) => n + v * w, 0) / parts.reduce((n, [, w]) => n + w, 0)) : 0;
    const verdict = overall >= 75 ? "Strong: you would likely clear this round"
        : overall >= 60 ? "Borderline: a little more practice will settle it"
            : "Not yet: practise the points below and try again";

    const byTopic = new Map();
    scored.forEach((t) => byTopic.set(t.topic, [...(byTopic.get(t.topic) || []), t.score]));
    const topics = [...byTopic].map(([topic, list]) => ({ topic, score: clamp(mean(list)) })).sort((a, b) => a.score - b.score);

    const fixes = [];
    const weak = topics.filter((t) => t.score < 60).slice(0, 3);
    if (completion < 90) fixes.push(`You left ${turns.length - answered.length} question(s) unanswered. Say something: what you do know, and how you would find the rest.`);
    if (weak.length) fixes.push(`Revise ${weak.map((t) => t.topic).join(", ")}: you missed key points there.`);
    if (answered.length && depth < 60) fixes.push("Your answers are short. Use three steps: define it, explain why it matters, give an example.");
    if (spoken.length) {
        const wpm = mean(spoken.map((t) => t.speech.wpm));
        const fillers = mean(spoken.map((t) => t.speech.fillers));
        const pauses = mean(spoken.map((t) => t.speech.longPauses));
        if (wpm < 100) fixes.push("You speak slowly. Aim for 120 to 160 words a minute.");
        if (wpm > 170) fixes.push("You speak fast. Slow down and finish each sentence.");
        if (fillers >= 3) fixes.push("Cut filler words. A short silence sounds better than 'basically' or 'like'.");
        if (pauses >= 2) fixes.push("Long silences broke your answers. Take your thinking time first, then start.");
    }
    if (!fixes.length && answered.length) fixes.push("Good session. Move up a level or try another round.");

    return { overall, verdict, knowledge, delivery, depth, completion, topics, fixes };
}

module.exports = { composeTurns, ruleFollowUp, scorecard, pickSpread, splitFull, PROJECT_POINTS };
