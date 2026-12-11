const { IDEAS } = require("../data/projectIdeas");
const verified = require("../data/projectRefsVerified.json");

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9+#]+/g, " ").trim();
const MAX_IDEAS = 3;

const CORE_WORDS = 5; // the first words of `proves` are what the project is mainly about; later ones are side skills

// Which of the job's gaps does this idea close? Each hit has a strength: 1 for the project's first two words (its main skills), 0.5 for the next three, 0.1 for side skills.
function closesOf(idea, gaps) {
    const proves = idea.proves.map(norm);
    const hits = [];
    for (const g of gaps) {
        const label = norm(g.label);
        // Exact match, or one contains the other when the shorter is a real word (not "c" inside "javascript")
        const at = proves.findIndex((p) => p === label || (Math.min(p.length, label.length) >= 4 && (p.includes(label) || label.includes(p))));
        if (at >= 0) hits.push({ ...g, strength: at < 2 ? 1 : at < CORE_WORDS ? 0.5 : 0.1 });
    }
    return hits;
}

// Does the resume already have a project like this one? Compares the idea's title words with project names/tech.
function alreadyDone(idea, resume) {
    const own = (resume.sections || []).filter((s) => s.type === "projects").flatMap((s) => s.entries)
        .map((e) => norm(`${e.name} ${e.tech}`));
    const words = norm(idea.title).split(" ").filter((w) => w.length > 3 && !["with", "from", "system", "small"].includes(w));
    return own.some((text) => words.filter((w) => text.includes(w)).length >= 3);
}

const referencesOf = (idea) => idea.references
    .filter((r) => verified[r.repo])
    .map((r) => ({ name: r.repo, url: verified[r.repo].url, why: r.why, stars: verified[r.repo].stars, license: verified[r.repo].license, checked: verified[r.repo].checked }));

// Picks up to 3 projects that would close the most important gaps. `terms` is the result of the job comparison.
function suggestProjects(resume, terms, confirmed = []) {
    const confirmedSet = new Set(confirmed);
    const gaps = terms.filter((t) => t.kind !== "keyword" && t.status !== "found" && !confirmedSet.has(t.key));
    if (!gaps.length) return [];
    // Greedy cover: take the project that closes the most important gaps, then look only at gaps still open,
    // so the three suggestions together cover as much of the job as possible instead of repeating each other.
    const candidates = IDEAS.filter((idea) => !alreadyDone(idea, resume)).map((idea) => ({ idea, closes: closesOf(idea, gaps) }));
    const valueOf = (hits) => hits.reduce((n, g) => n + g.weight * g.strength, 0);

    // A data job should get data projects, an electrical job electrical ones: favour the track with the most to offer
    const trackValue = {};
    candidates.forEach((c) => { trackValue[c.idea.track] = (trackValue[c.idea.track] || 0) + valueOf(c.closes); });
    const mainTrack = Object.entries(trackValue).sort((a, b) => b[1] - a[1])[0]?.[0];

    const covered = new Set();
    const picked = [];
    while (picked.length < MAX_IDEAS) {
        let best = null;
        for (const c of candidates) {
            if (picked.includes(c)) continue;
            const fresh = c.closes.filter((g) => !covered.has(g.key));
            const score = valueOf(fresh) * (c.idea.track === mainTrack ? 1.3 : 1);
            const hasMain = fresh.some((g) => g.strength >= 0.5);
            // Worth building if it closes a few gaps, or one gap that is the project's own headline skill and clearly asked for
            const focused = fresh.length === 1 && fresh[0].strength === 1 && fresh[0].weight >= 2;
            if (!hasMain || (fresh.length < 2 && !focused) || score < 2) continue;
            if (!best || score > best.score) best = { c, score };
        }
        if (!best) break;
        picked.push(best.c);
        best.c.closes.forEach((g) => covered.add(g.key));
    }
    return picked.map(({ idea, closes }) => ({
        id: idea.id, title: idea.title, level: idea.level, time: idea.time, summary: idea.summary,
        closes: closes.map((g) => ({ key: g.key, label: g.label, must: g.must })),
        steps: idea.steps, deliver: idea.deliver, bullets: idea.bullets, questions: idea.questions,
        references: referencesOf(idea), refNote: idea.refNote || "",
    }));
}

module.exports = { suggestProjects };
