const { SKILL_CATALOG } = require("./skillCatalog");
const { findJobTopics } = require("../config/jobTopics");
const { sanitizeResume } = require("./resumeData");

// Compares a resume with a job description and builds a version tailored to that job.
// Rules, not AI. Two promises it keeps:
//   1. It never adds a skill, tool or result the student has not got. Missing skills are only
//      listed; they enter the resume only if the student ticks "I actually have this".
//   2. It only reorders, rewords the summary and highlights words that are already true.

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRegex = (term, flags = "i") => new RegExp(`(?<![a-z0-9+#])${escapeRegex(term)}(?![a-z0-9+#])`, flags);

// Very short or very common words from the topic list that match too much in a resume
const NOISY_TERMS = new Set(["ct", "pt", "sta", "soc", "arm", "classes", "drivers", "hash", "trees", "digital", "analog", "slip", "timing", "networks", "faults", "fault", "grid"]);

const ACRONYMS = new Set(["plc", "scada", "pid", "adc", "dac", "pcb", "oop", "dsa", "vlsi", "fpga", "asic", "rtl", "vfd", "igbt", "mosfet", "smps", "bess", "dcs", "tcp", "http", "uart", "spi", "i2c", "dc-dc", "sql", "stm32", "rtos", "lte"]);
// Shows a job term the way a resume would: acronyms in capitals, other lowercase words in Title Case
const display = (label) => (ACRONYMS.has(label.toLowerCase())
    ? label.toUpperCase()
    : label === label.toLowerCase() ? label.replace(/\b[a-z]/g, (c) => c.toUpperCase()) : label);

const NICE_INLINE = /\b(preferred|good to have|nice to have|desirable|a plus|is a plus|are a plus|bonus|optional|added advantage|an advantage|will be an advantage|familiarity with|exposure to)\b/i;
const NICE_HEADING = /preferred|good to have|nice to have|desirable|bonus|plus points|added advantage|optional/i;
const MUST_HEADING = /required|requirements|must have|must-have|qualifications|eligibility|responsibilit|what you.{0,6}(do|need)|key skills|skills/i;

// ---------- reading the job ----------

// Builds the list of things the job asks for. Each term: { key, label, kind, must, weight, patterns }.
function analyseJob(text, { listedSkills = [], keywords = [] } = {}) {
    const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    let mode = "must";
    const kinds = lines.map((line) => {
        const heading = line.length <= 70 && !/[.;]$/.test(line);
        if (heading && NICE_HEADING.test(line)) { mode = "nice"; return "nice"; }
        if (heading && MUST_HEADING.test(line)) { mode = "must"; return "must"; }
        return NICE_INLINE.test(line) ? "nice" : mode;
    });

    const isMust = (patterns, listed) => {
        const hits = lines.map((l, i) => (patterns.some((p) => p.test(l)) ? kinds[i] : null)).filter(Boolean);
        if (!hits.length) return listed; // only in the portal's skill list
        return hits.includes("must") || (listed && !hits.includes("nice"));
    };

    const terms = [];
    const seen = new Set();
    const add = (term) => {
        const id = term.label.toLowerCase();
        if (seen.has(id)) return;
        seen.add(id);
        terms.push({ ...term, weight: term.kind === "keyword" ? 1 : term.must ? 3 : 2 });
    };

    const listed = new Set(listedSkills.map((s) => s.toLowerCase()));
    const haystack = lines.join("\n");
    const skillAliases = new Set(SKILL_CATALOG.flatMap((k) => k.aliases));
    SKILL_CATALOG.forEach((skill) => {
        const patterns = skill.aliases.map((a) => wordRegex(a));
        // "Embedded C" and "C/C++" on a resume show C knowledge even without the words "C programming"
        if (skill.name === "C") patterns.push(wordRegex("embedded c"), /(?<![a-z0-9+#])c\/c\+\+/i);
        const inText = patterns.some((p) => p.test(haystack));
        const isListed = listed.has(skill.name.toLowerCase());
        if (!inText && !isListed) return;
        add({ key: `skill:${skill.name}`, label: skill.name, kind: "skill", must: isMust(patterns, isListed), patterns });
    });
    // Skills listed on the portal that are not in the catalogue still count
    listedSkills.forEach((name) => {
        if (!name || seen.has(name.toLowerCase())) return;
        add({ key: `skill:${name}`, label: name, kind: "skill", must: true, patterns: [wordRegex(name)] });
    });

    findJobTopics(haystack).forEach((topic) => {
        topic.terms.forEach((term) => {
            if (NOISY_TERMS.has(term) || term.length < 3 || skillAliases.has(term)) return;
            const patterns = [wordRegex(term)];
            add({ key: `term:${term}`, label: term, kind: "term", must: isMust(patterns, false), patterns, topic: topic.topic });
        });
    });

    keywords.forEach((word) => {
        if (NOISY_TERMS.has(word)) return;
        add({ key: `kw:${word}`, label: word, kind: "keyword", must: false, patterns: [wordRegex(word)] });
    });
    return terms;
}

// ---------- reading the resume ----------

const SUMMARY_TITLE = /summary|objective|profile|about/i;

// Every piece of text that can be evidence of a skill, with a place name. The summary and headline are
// left out on purpose: they are claims, and this tool rewrites them, so they must not prove themselves.
function flatten(resume) {
    const items = [];
    resume.sections.forEach((s, si) => {
        const at = (where, text, path) => text && items.push({ where, text, path, si });
        if (s.type === "text" && !SUMMARY_TITLE.test(s.title)) at(s.title, s.text, [si]);
        if (s.type === "list") s.items.forEach((t, i) => at(s.title, t, [si, i]));
        if (s.type === "skills") s.entries.forEach((e, ei) => at(`Skills: ${e.label || "row"}`, `${e.label} ${e.value}`, [si, ei]));
        if (s.type === "education") s.entries.forEach((e, ei) => at("Education", `${e.degree} ${e.institution}`, [si, ei]));
        if (s.type === "projects") {
            s.entries.forEach((e, ei) => {
                at(`Project: ${e.name}`, `${e.name} ${e.tech}`, [si, ei]);
                e.bullets.forEach((b, bi) => at(`Project: ${e.name}`, b, [si, ei, bi]));
            });
        }
        if (s.type === "experience") {
            s.entries.forEach((e, ei) => {
                at(`${e.org}`, `${e.org} ${e.role}`, [si, ei]);
                e.bullets.forEach((b, bi) => at(`${e.org}`, b, [si, ei, bi]));
            });
        }
    });
    return items;
}

const resumeText = (items) => items.map((i) => i.text).join("\n");
const firstMatch = (term, text) => { for (const p of term.patterns) { const m = text.match(p); if (m) return m[0]; } return null; };
const matches = (term, text) => term.patterns.some((p) => p.test(text));

// Marks each term found / profile-only / missing, with where it appears
function compare(resume, terms, profileSkills = []) {
    const items = flatten(resume);
    const profile = new Set(profileSkills.map((s) => s.toLowerCase()));
    return terms.map((term) => {
        const hits = items.filter((i) => matches(term, i.text));
        const usedAs = hits.length ? firstMatch(term, hits[0].text) : null;
        const where = [...new Set(hits.map((i) => i.where))].slice(0, 3);
        let status = hits.length ? "found" : "missing";
        if (!hits.length && term.kind === "skill" && profile.has(term.label.toLowerCase())) status = "profile";
        return { key: term.key, label: term.label, kind: term.kind, must: term.must, weight: term.weight, topic: term.topic || null, status, usedAs, where };
    });
}

// Share of the job's skills and topic words the resume covers, weighted (must-haves count more)
function coverage(results, confirmed = new Set()) {
    const core = results.filter((r) => r.kind !== "keyword");
    if (!core.length) return null;
    const total = core.reduce((s, r) => s + r.weight, 0);
    const got = core.reduce((s, r) => s + (r.status === "found" || confirmed.has(r.key) ? r.weight : 0), 0);
    return Math.round((got / total) * 100);
}

// ---------- checks ----------

const WEAK_START = /^(responsible for|worked on|worked with|helped|assisted|involved in|participated in|tasked with|duties included|was part of)\b/i;
const HAS_NUMBER = /\d/;
const FIRST_PERSON = /\b(I|my|me)\b/;

function checkIssues(resume, results) {
    const issues = [];
    const issue = (severity, where, message, fix) => issues.push({ severity, where, message, fix: fix || "" });
    const h = resume.header;

    if (!h.email) issue("fix", "Header", "No email address.");
    if (!h.phone) issue("fix", "Header", "No phone number.");
    h.links.forEach((l) => {
        if (!l.url) issue("fix", "Header", `"${l.label}" has no web address, so it will not be clickable.`);
        else if (/^https?:\/\/(www\.)?(linkedin\.com|github\.com|leetcode\.com)\/?$/i.test(l.url)) {
            issue("fix", "Header", `"${l.label}" goes to the site's home page, not to your profile. Paste your own profile address.`);
        }
    });
    const hasGithub = h.links.some((l) => /github/i.test(l.label + l.url));
    if (!hasGithub && results.some((r) => r.kind === "skill" && /python|java|c\+\+|javascript|embedded|verilog|matlab/i.test(r.label))) {
        issue("tip", "Header", "Add a GitHub link. Job descriptions that ask for programming usually get the profile checked.");
    }

    const summary = resume.sections.find((s) => s.type === "text" && SUMMARY_TITLE.test(s.title));
    if (!summary) issue("tip", "Structure", "There is no summary. Two lines at the top, written for this job, help the first screening.");
    if (!resume.sections.some((s) => s.type === "skills")) issue("tip", "Structure", "There is no skills section. Screening software looks for one.");
    if (!resume.sections.some((s) => s.type === "projects")) issue("fix", "Structure", "There is no projects section. For a fresher it is the strongest proof of skill.");

    resume.sections.filter((s) => s.type === "education").forEach((s) => s.entries.forEach((e) => {
        if (!e.score && /b\.?tech|bachelor|b\.?e\b/i.test(e.degree)) issue("tip", `Education: ${e.institution}`, "Add your CGPA. Most placement forms filter on it.");
    }));

    // Bullet checks
    const starts = new Map();
    let bulletCount = 0;
    let numberCount = 0;
    const checkBullet = (where, text) => {
        bulletCount++;
        if (HAS_NUMBER.test(text)) numberCount++;
        const first = text.replace(/^\*\*/, "").split(/\s+/)[0].toLowerCase();
        starts.set(first, (starts.get(first) || 0) + 1);
        const short = text.length > 70 ? `${text.slice(0, 70)}...` : text;
        if (WEAK_START.test(text)) issue("fix", where, `Weak opening: "${short}". Start with what you did: Built, Designed, Analysed, Implemented, Tested (only if true).`);
        if (FIRST_PERSON.test(text)) issue("fix", where, `Avoid "I" or "my" in bullets: "${short}"`);
        if (text.length < 35) issue("tip", where, `Very short point: "${text}". Add what you did and what came out of it.`);
        if (text.length > 210) issue("tip", where, `Long point (more than two lines): "${short}". Cut it to one or two lines.`);
    };
    resume.sections.forEach((s) => {
        if (s.type === "projects") s.entries.forEach((e) => {
            e.bullets.forEach((b) => checkBullet(`Project: ${e.name}`, b));
            if (e.bullets.length && !e.bullets.some((b) => HAS_NUMBER.test(b))) issue("tip", `Project: ${e.name}`, "No number in any point. Add one result: a percentage, a size, a time, an accuracy.");
            if (!e.links.length) issue("tip", `Project: ${e.name}`, "No link. A GitHub or demo link makes the project checkable.");
        });
        if (s.type === "experience") s.entries.forEach((e) => e.bullets.forEach((b) => checkBullet(e.org, b)));
    });
    for (const [word, count] of starts) {
        if (count >= 3 && word.length > 2) issue("tip", "Bullets", `${count} points start with "${word}". Vary the opening verbs.`);
    }
    if (bulletCount >= 4 && numberCount / bulletCount < 0.2) {
        issue("tip", "Bullets", `Only ${numberCount} of ${bulletCount} points contain a number. Interviewers ask "how much?", so add measurable results where you can.`);
    }

    // The same figure written two ways (e.g. 250+ and 400+ problems solved)
    const figures = new Map();
    flatten(resume).forEach((i) => {
        for (const m of i.text.matchAll(/(\d{2,4})\+?\s*(dsa|problems|questions)/gi)) {
            const k = m[2].toLowerCase();
            figures.set(k, [...(figures.get(k) || []), `${m[1]}+`]);
        }
    });
    figures.forEach((vals, k) => {
        if (new Set(vals).size > 1) issue("fix", "Numbers", `Your resume says ${[...new Set(vals)].join(" and ")} for the same count (${k}). Use one number everywhere.`);
    });

    const order = { fix: 0, tip: 1 };
    return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}

// ---------- tailoring ----------

const relevanceOf = (terms, text) => terms.reduce((sum, t) => sum + (matches(t, text) ? t.weight : 0), 0);

// Highlights up to 3 job keywords per point with **bold**, only words the student already wrote
function boldKeywords(text, terms) {
    if (!text || text.includes("**")) return text;
    let out = text;
    let n = 0;
    for (const term of terms) {
        if (n >= 3) break;
        for (const p of term.patterns) {
            const re = new RegExp(p.source, "i");
            if (re.test(out)) { out = out.replace(re, (m) => `**${m}**`); n++; break; }
        }
    }
    return out;
}

const fieldOf = (resume) => {
    const edu = resume.sections.find((s) => s.type === "education")?.entries[0];
    const m = `${edu?.degree || ""}`.match(/electrical|electronics|computer science|information technology|mechanical|civil|chemical|instrumentation|power/i);
    return m ? `${m[0][0].toUpperCase()}${m[0].slice(1).toLowerCase()}${/electrical|electronics|mechanical|civil|chemical/i.test(m[0]) ? " Engineering" : ""}` : "Engineering";
};
const instituteOf = (resume) => {
    const e = resume.sections.find((s) => s.type === "education")?.entries[0];
    const inst = e?.institution || "";
    return /national institute of technology/i.test(inst) && /agartala/i.test(`${inst} ${e?.location}`) ? "NIT Agartala" : inst;
};
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0] || "");

// One word per topic (so "protection" and "relay" do not both appear), no word that sits inside another
function pickVariety(found) {
    const picked = [];
    const topics = new Set();
    for (const r of found) {
        const name = (r.usedAs || r.label).toLowerCase();
        if (picked.some((p) => (p.usedAs || p.label).toLowerCase().includes(name) || name.includes((p.usedAs || p.label).toLowerCase()))) continue;
        const group = r.topic || r.key;
        if (topics.has(group)) continue;
        topics.add(group);
        picked.push(r);
    }
    return picked;
}

function buildSummary(resume, found, job, bestProject) {
    const names = pickVariety(found).map((r) => `**${r.usedAs || display(r.label)}**`);
    if (names.length < 2) return null;
    const lead = names.slice(0, 3);
    const more = names.slice(3, 5);
    let text = `${fieldOf(resume)} undergraduate${instituteOf(resume) ? ` at ${instituteOf(resume)}` : ""} with hands-on experience in ${join(lead)}`;
    text += bestProject ? `, shown in projects such as ${bestProject}.` : ".";
    if (more.length) text += ` Also comfortable with ${join(more)}.`;
    if (job.title) text += ` Looking to contribute as ${/^(a|an)\s/i.test(job.title) ? "" : /^[aeiou]/i.test(job.title) ? "an " : "a "}${job.title}${job.company ? ` at ${job.company}` : ""}.`;
    return text;
}

function normaliseUrl(u) {
    return u.replace(/^(https?:\/\/[^/]+)\/{2,}/i, "$1/");
}

function tailor(resume, job, terms, results, { confirmed = [] } = {}) {
    const out = structuredClone(resume);
    const changes = [];
    const confirmedKeys = new Set(confirmed);
    const byKey = new Map(results.map((r) => [r.key, r]));
    // Terms the student has: in the resume, or confirmed by them
    const have = terms.filter((t) => byKey.get(t.key)?.status === "found" || confirmedKeys.has(t.key));
    const highlight = have.filter((t) => t.kind !== "keyword");

    // 1. Safe link clean-up
    out.header.links.forEach((l) => { const n = normaliseUrl(l.url); if (n !== l.url) { l.url = n; changes.push(`Fixed a double slash in the ${l.label} link`); } });

    // 2. Skills the student confirmed they have but the resume lacks
    const confirmedTerms = terms.filter((t) => confirmedKeys.has(t.key) && byKey.get(t.key)?.status !== "found");
    if (confirmedTerms.length) {
        const skills = out.sections.find((s) => s.type === "skills");
        const names = confirmedTerms.map((t) => display(t.label));
        if (skills) {
            const row = skills.entries.find((e) => /tool|software|simulation|other|additional|programming|language/i.test(e.label)) || skills.entries.at(-1);
            if (row) { row.value = `${row.value}${row.value ? ", " : ""}${names.join(", ")}`; }
            else skills.entries.push({ label: "Additional", value: names.join(", ") });
        } else {
            out.sections.push({ type: "skills", title: "Technical Skills", entries: [{ label: "Skills", value: names.join(", ") }] });
        }
        changes.push(`Added skills you confirmed you have: ${names.join(", ")}`);
    }

    // 3. Projects and experience: most relevant first, and the strongest points first inside each
    out.sections.forEach((s) => {
        if (s.type !== "projects" && s.type !== "experience") return;
        s.entries.forEach((e) => {
            const scored = e.bullets.map((b, i) => ({ b, i, r: relevanceOf(have, b) }));
            const before = e.bullets.join("|");
            scored.sort((a, b) => b.r - a.r || a.i - b.i);
            e.bullets = scored.map((x) => x.b);
            if (e.bullets.join("|") !== before) changes.push(`Put the points most relevant to this job first in "${e.name || e.org}"`);
            e.bullets = e.bullets.map((b) => boldKeywords(b, highlight));
            e._score = relevanceOf(have, `${e.name || e.org} ${e.tech || e.role || ""}`) * 1.5 + scored.reduce((sum, x) => sum + x.r, 0);
        });
        const order = s.entries.map((e) => e.name || e.org).join("|");
        s.entries.sort((a, b) => b._score - a._score);
        if (s.entries.map((e) => e.name || e.org).join("|") !== order) changes.push(`Reordered ${s.type === "projects" ? "projects" : "roles"} so the best match for this job comes first`);
        s.entries.forEach((e) => delete e._score);
    });

    // 4. Skills: rows and words matching the job first
    out.sections.filter((s) => s.type === "skills").forEach((s) => {
        s.entries.forEach((row) => {
            const items = row.value.split(/,\s*(?![^()]*\))/).map((x) => x.trim()).filter(Boolean);
            const scored = items.map((x, i) => ({ x, i, hit: have.some((t) => matches(t, x)) ? 1 : 0 }));
            scored.sort((a, b) => b.hit - a.hit || a.i - b.i);
            const next = scored.map((o) => o.x).join(", ");
            if (next !== items.join(", ")) { row.value = next; row._moved = true; }
            row._hits = scored.filter((o) => o.hit).length;
        });
        const before = s.entries.map((e) => e.label).join("|");
        s.entries.sort((a, b) => b._hits - a._hits);
        if (s.entries.map((e) => e.label).join("|") !== before || s.entries.some((e) => e._moved)) changes.push("Moved the skills this job asks for to the front of your skills section");
        s.entries.forEach((e) => { delete e._hits; delete e._moved; });
    });

    // 5. Filler sections (coursework, interests) go last unless the job words appear in them
    const isFiller = (s) => /coursework|interest|hobb/i.test(s.title) && relevanceOf(have, s.type === "text" ? s.text : (s.items || []).join(" ")) === 0;
    const filler = out.sections.filter(isFiller);
    if (filler.length) out.sections = [...out.sections.filter((s) => !isFiller(s)), ...filler];

    // 6. Summary written for this job, from skills the student really has
    const foundResults = results.filter((r) => r.status === "found" && r.kind !== "keyword").sort((a, b) => b.weight - a.weight);
    const confirmedResults = confirmedTerms.map((t) => ({ ...byKey.get(t.key), usedAs: display(t.label) }));
    // Name a project as proof only if it really uses something the job asks for
    const bestProject = out.sections.find((s) => s.type === "projects")?.entries
        .find((e) => relevanceOf(have, `${e.name} ${e.tech} ${e.bullets.join(" ")}`) > 0)?.name;
    const summaryText = buildSummary(out, [...foundResults, ...confirmedResults], job, bestProject);
    const summarySection = out.sections.find((s) => s.type === "text" && SUMMARY_TITLE.test(s.title));
    if (summaryText) {
        if (summarySection) summarySection.text = summaryText;
        else out.sections.unshift({ type: "text", title: "Professional Summary", text: summaryText });
        changes.push(summarySection ? "Rewrote the summary for this job" : "Added a summary written for this job");
    } else {
        changes.push("Kept your summary: too few of this job's skills were found in your resume to write a better one");
    }

    // 7. A headline when there is none
    if (!out.header.headline && foundResults.length >= 2) {
        const picks = pickVariety(foundResults).slice(0, 3).map((r) => r.usedAs || display(r.label));
        out.header.headline = `${fieldOf(out)} Undergraduate | ${picks.join(" | ")}`;
        changes.push("Added a headline with the job's main skills");
    }

    // 8. Job-specific title for the saved version
    const target = [job.title, job.company].filter(Boolean).join(" at ");
    out.title = `${resume.title} - ${job.company || job.title || "tailored"}`.slice(0, 60);
    return { resume: sanitizeResume(out), changes: [...new Set(changes)], forJob: target };
}

// Everything the page needs: what the job asks for, how the resume compares, what to fix, and a tailored draft
function tailorResume(resume, job, { keywords = [], listedSkills = [], profileSkills = [], confirmed = [] } = {}) {
    const clean = sanitizeResume(resume);
    const terms = analyseJob(job.text, { listedSkills, keywords });
    const results = compare(clean, terms, profileSkills);
    const issues = checkIssues(clean, results);
    const valid = new Set(results.filter((r) => r.status !== "found" && r.kind !== "keyword").map((r) => r.key));
    const confirmedKeys = confirmed.filter((k) => valid.has(k));
    const result = tailor(clean, job, terms, results, { confirmed: confirmedKeys });

    const after = compare(result.resume, terms, profileSkills);
    return {
        terms: results,
        coverageBefore: coverage(results),
        coverageAfter: coverage(results, new Set(confirmedKeys)),
        keywordsCovered: results.filter((r) => r.kind === "keyword" && r.status === "found").length,
        keywordsTotal: results.filter((r) => r.kind === "keyword").length,
        issues,
        changes: result.changes,
        forJob: result.forJob,
        tailored: result.resume,
        coverageCheck: coverage(after),
    };
}

module.exports = { analyseJob, compare, coverage, checkIssues, tailorResume };
