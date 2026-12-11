// Checks every GitHub reference in the project ideas and writes src/data/projectRefsVerified.json.
// Only repositories listed there are shown to students as links. Run: node scripts/verifyProjectRefs.js
// Uses GitHub search with several repositories per request, because the plain API allows only 60 calls an hour
// without a login. Repositories that were already verified are kept and not asked again unless --all is given.
const fs = require("fs");
const path = require("path");
const { IDEAS } = require("../src/data/projectIdeas");

const OUT = path.join(__dirname, "../src/data/projectRefsVerified.json");
const MIN_STARS = 1;              // a reference must have been noticed by at least someone
const MAX_STALE_DAYS = 365 * 4;   // very old code is skipped unless it is a classic listed below
const KEEP_OLD = new Set(["ben-marshall/uart", "dafrie/lstm-load-forecasting"]);
const KEEP_ARCHIVED = new Set([]);
const BATCH = 5;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function search(repos) {
    const q = repos.map((r) => `repo:${r}`).join(" ");
    for (let attempt = 0; attempt < 4; attempt++) {
        const res = await fetch(`https://api.github.com/search/repositories?per_page=20&q=${encodeURIComponent(q)}`, {
            headers: { "User-Agent": "project-reference-check", Accept: "application/vnd.github+json" },
        });
        if (res.ok) return (await res.json()).items;
        if (res.status === 403 || res.status === 429) { await wait(30000); continue; }
        throw new Error(`GitHub answered ${res.status}`);
    }
    throw new Error("GitHub kept refusing (rate limit). Try again in a few minutes.");
}

(async () => {
    const all = process.argv.includes("--all");
    const old = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
    const wanted = [...new Set(IDEAS.flatMap((i) => i.references.map((r) => r.repo)))];
    const todo = wanted.filter((r) => all || !old[r]);
    const verified = Object.fromEntries(Object.entries(old).filter(([k]) => wanted.includes(k) && !todo.includes(k)));
    const rejected = [];

    for (let i = 0; i < todo.length; i += BATCH) {
        const group = todo.slice(i, i + BATCH);
        const items = await search(group);
        for (const repo of group) {
            const d = items.find((x) => x.full_name.toLowerCase() === repo.toLowerCase());
            if (!d) { rejected.push(`${repo}: not found (moved, renamed, private or deleted)`); continue; }
            const ageDays = (Date.now() - new Date(d.pushed_at)) / 864e5;
            const problems = [];
            if (d.archived && !KEEP_ARCHIVED.has(repo)) problems.push("archived");
            if (d.stargazers_count < MIN_STARS) problems.push("no stars");
            if (ageDays > MAX_STALE_DAYS && !KEEP_OLD.has(repo)) problems.push("not updated in 4+ years");
            if (problems.length) { rejected.push(`${repo}: ${problems.join(", ")}`); continue; }
            verified[repo] = {
                url: d.html_url, stars: d.stargazers_count, license: d.license?.spdx_id || "none",
                pushed: d.pushed_at.slice(0, 10), checked: new Date().toISOString().slice(0, 10),
            };
        }
        if (i + BATCH < todo.length) await wait(7000);
    }
    fs.writeFileSync(OUT, JSON.stringify(verified, null, 2) + "\n");
    console.log(`verified ${Object.keys(verified).length} of ${wanted.length} (checked ${todo.length} this run)`);
    rejected.forEach((x) => console.log("REJECTED", x));
})().catch((e) => { console.error(e.message); process.exit(1); });
