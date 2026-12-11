// AI help for resumes: a job-specific summary and stronger project bullets.
// The model only rewords what is already true. Every reply is checked in code before the student sees it:
//  - it may not mention a skill the student has not shown or confirmed,
//  - it may not contain a number that is not in the student's own text.
// If a reply fails the check, or AI is off, the caller gets the rule-based version instead.
const { createError } = require("../utils/httpError");
const { findSkills } = require("../utils/skillCatalog");
const { analyseJob, tailorResume } = require("../utils/resumeTailor");
const { jobKeywords, resolveJob } = require("./jobMatch.service");
const aiService = require("./ai.service");
const builder = require("./resumeBuilder.service");

const skillNames = (text) => findSkills(text).map((s) => String(s.name || s).toLowerCase());
const numbersIn = (text) => new Set((String(text).match(/\d+(?:[.,]\d+)?/g) || []).map((n) => n.replace(",", "")));
const strip = (text) => String(text || "").replace(/\*\*/g, "");

// All the student's own words, flattened. Used as the "facts" the model may use.
function resumeFacts(resume) {
    const lines = [];
    resume.sections.forEach((s) => {
        if (s.type === "text") return; // the old summary is a claim, not a fact
        if (s.type === "education") s.entries.forEach((e) => lines.push(`Education: ${e.degree}, ${e.institution}${e.score ? `, ${e.score}` : ""}`));
        if (s.type === "experience") s.entries.forEach((e) => lines.push(`Experience: ${e.role} at ${e.organization}. ${e.bullets.join(" ")}`));
        if (s.type === "projects") s.entries.forEach((e) => lines.push(`Project: ${e.name} (${e.tech}). ${e.bullets.join(" ")}`));
        if (s.type === "skills") s.entries.forEach((e) => lines.push(`Skills - ${e.label}: ${e.value}`));
        if (s.type === "list") lines.push(`${s.title}: ${s.items.join("; ")}`);
    });
    return lines.map(strip);
}

const cleanReply = (text) => strip(text).replace(/^["'\s]+|["'\s]+$/g, "").replace(/\s+/g, " ").trim();

async function loadJob(body) {
    const hasJob = body.internshipId || String(body.jobText || "").trim().length > 0;
    if (!hasJob) return null;
    const { job, internship } = await resolveJob({ internshipId: body.internshipId, jobText: body.jobText });
    if (!internship) {
        job.title = String(body.jobTitle || "").trim().slice(0, 80);
        job.company = String(body.company || "").trim().slice(0, 80);
    }
    return job;
}

// ---------- Summary ----------
async function suggestSummaryService(user, body = {}) {
    if (!aiService.isAiEnabled()) throw createError(503, "AI is not switched on for this server");
    const doc = await builder.findOwn(user, body.resumeId);
    const resume = builder.toPublic(doc);
    const job = await loadJob(body);
    if (!job) throw createError(400, "Choose a job first");

    const confirmed = Array.isArray(body.confirmedSkills) ? body.confirmedSkills.filter((k) => typeof k === "string").slice(0, 40) : [];
    const result = tailorResume(resume, job, { keywords: jobKeywords(job.text), listedSkills: job.listedSkills, profileSkills: user.skills || [], confirmed });

    const facts = resumeFacts(resume);
    const confirmedLabels = result.terms.filter((t) => confirmed.includes(t.key)).map((t) => t.label);
    const allowed = new Set([...skillNames(facts.join("\n")), ...confirmedLabels.map((l) => l.toLowerCase())]);
    const wanted = result.terms.filter((t) => t.kind !== "keyword").map((t) => `${t.label}${t.must ? " (must)" : ""}`);

    const system =
        "You write the short professional summary at the top of an engineering student's resume. " +
        "Use only the facts provided. Never invent skills, tools, projects, employers, grades or numbers. " +
        "Do not mention any skill that is not in the allowed list. " +
        "Write 2 or 3 sentences, at most 60 words, plain text, no first-person 'I', no bullet points. " +
        "Lead with what the student can do that matches the job, and name one real project as evidence if it fits. " +
        aiService.SAFETY_NOTE;
    const prompt = [
        `Job: ${job.title || "not named"}${job.company ? ` at ${job.company}` : ""}`,
        `What the job asks for: ${wanted.join(", ") || "not listed"}`,
        `Allowed skills (the only ones you may mention): ${[...allowed].join(", ") || "none"}`,
        "",
        "The student's facts:",
        ...facts.map((f) => `- ${f}`),
        "",
        "Write the summary.",
    ].join("\n");

    const knownNumbers = numbersIn(facts.join(" "));
    const check = (text) => {
        const problems = [];
        const extra = skillNames(text).filter((sk) => !allowed.has(sk));
        if (text.length < 40 || text.length > 600) problems.push("odd length");
        if (extra.length) problems.push(`mentions skills not shown on your resume: ${extra.join(", ")}`);
        if ([...numbersIn(text)].some((n) => !knownNumbers.has(n))) problems.push("contains a number that is not in your resume");
        return { problems, extra };
    };

    // One retry: if the model slipped in a skill the student has not shown, tell it exactly which and ask again
    let text = "";
    let verdict = { problems: ["no reply"], extra: [] };
    for (let attempt = 0; attempt < 2 && verdict.problems.length; attempt++) {
        const note = attempt && verdict.extra.length
            ? `\n\nYour last try mentioned ${verdict.extra.join(", ")}, which the student has not shown. Write it again without those words, and without any number that is not in the facts.`
            : attempt ? "\n\nYour last try was not usable. Write it again, 2 or 3 sentences, using only the facts and allowed skills." : "";
        try {
            text = cleanReply(await aiService.callModel(system, prompt + note, 250));
        } catch (err) {
            console.error("AI summary failed:", err.message);
            throw createError(502, "The AI is unavailable right now. The rule-based summary is still there.");
        }
        verdict = check(text);
    }
    if (verdict.problems.length) {
        throw createError(422, `The AI wrote something that could not be trusted (${verdict.problems.join("; ")}). Nothing was changed.`);
    }
    return { summary: text, source: "ai", model: aiService.modelName() };
}

// ---------- Bullets ----------
const WEAK_START = /^(worked on|responsible for|helped|assisted|involved in|participated in|did|made)\b/i;

async function suggestBulletsService(user, body = {}) {
    if (!aiService.isAiEnabled()) throw createError(503, "AI is not switched on for this server");
    const bullets = (Array.isArray(body.bullets) ? body.bullets : []).map((b) => strip(b).trim()).filter(Boolean).slice(0, 6);
    if (!bullets.length) throw createError(400, "Add at least one point to improve");
    if (bullets.some((b) => b.length > 400)) throw createError(400, "Each point must be 400 characters or fewer");
    const name = String(body.name || "").slice(0, 120);
    const tech = String(body.tech || "").slice(0, 200);
    const job = await loadJob(body);
    const wanted = job
        ? analyseJob(job.text, { listedSkills: job.listedSkills, keywords: [] }).filter((t) => t.kind !== "keyword").map((t) => t.label)
        : [];

    // Skills the student may name: the ones already in these points or the tech line
    const allowed = new Set(skillNames(`${bullets.join("\n")}\n${tech}`));
    const system =
        "You improve resume bullet points for an engineering student. For each point, rewrite it to start with a strong " +
        "past-tense action verb (Built, Designed, Simulated, Analysed, Implemented, Tested, Reduced). " +
        "Keep every fact and number exactly as given. Never add a number, tool, result or claim that is not in the point. " +
        "If a measurable result would make it stronger but is missing, add a placeholder in square brackets such as [X%] or [N] " +
        "for the student to fill in with a real value. Keep each point under 200 characters, one sentence. " +
        'Reply with only a JSON object: {"points": [{"improved": string}]} with one entry per input point, in the same order. ' +
        aiService.SAFETY_NOTE;
    const prompt = [
        `Project: ${name || "not named"}${tech ? ` (${tech})` : ""}`,
        wanted.length ? `The job asks for: ${wanted.join(", ")}. Use these words only where the original point already shows them.` : "",
        "Points:",
        ...bullets.map((b, i) => `${i + 1}. ${b}`),
    ].filter(Boolean).join("\n");

    let parsed;
    try {
        parsed = aiService.parseJsonObject(await aiService.callModel(system, prompt, 120 * bullets.length + 100));
    } catch (err) {
        console.error("AI bullets failed:", err.message);
        throw createError(502, "The AI is unavailable right now. Your points are unchanged.");
    }
    const list = Array.isArray(parsed?.points) ? parsed.points : [];
    return {
        source: "ai",
        model: aiService.modelName(),
        points: bullets.map((original, i) => {
            const improved = cleanReply(list[i]?.improved);
            const known = numbersIn(original);
            const placeholders = (improved.match(/\[[^\]]{1,12}\]/g) || []).join(" ");
            const bad =
                !improved || improved.length > 260 || improved === original ||
                [...numbersIn(improved.replace(/\[[^\]]*\]/g, ""))].some((n) => !known.has(n)) ||
                skillNames(improved).some((s) => !allowed.has(s)) ||
                WEAK_START.test(improved);
            return bad ? { original, improved: null } : { original, improved, hasPlaceholder: Boolean(placeholders) };
        }),
    };
}

module.exports = { suggestSummaryService, suggestBulletsService };
