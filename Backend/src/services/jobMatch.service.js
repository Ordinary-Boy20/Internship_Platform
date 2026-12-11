const mongoose = require("mongoose");
const Internship = require("../models/internship.model");
const Attempt = require("../models/attempt.model");
const { createError } = require("../utils/httpError");
const { findSkills } = require("../utils/skillCatalog");
const { findJobTopics } = require("../config/jobTopics");
const { PREP_COMPANIES, PREP_TOPICS_BY_TRACK } = require("../config/prepCatalog");
const { readResumeText } = require("./resume.service");
const { computeMatch } = require("./match.service");

const MIN_JOB_TEXT = 80;
const MAX_JOB_TEXT = 20000;

// Common words that say nothing about the job, so they are left out of the keyword list
const STOPWORDS = new Set(("about above across after again against also among an and any are around as at be because been before being below between both but by can could did do does doing done down during each either else etc even every few for from further get gets good great had has have having he her here hers him his how however if in into is it its itself just less like made make many may might more most much must need needs new no nor not now of off often on once one only or other our ours out over own per please plus rather really role same shall she should since so some such than that the their theirs them then there these they this those though through thus to too under until up upon us use used using very via was we well were what when where whether which while who whom why will with within without would yet you your yours " +
    "ability able candidate candidates company excellent experience job join looking opportunity position preferred required requirement requirements responsibilities responsible skills strong team teams work working years year knowledge understanding including include includes related relevant across apply applicants application")
    .split(/\s+/));

const normalise = (s) => String(s).trim().toLowerCase();

// The job's most repeated meaningful words, for checking whether the resume uses the same language
function jobKeywords(text, limit = 15) {
    const counts = new Map();
    const words = String(text).toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || [];
    words.forEach((raw) => {
        const word = raw.replace(/[.-]+$/, "");
        if (word.length < 4 || STOPWORDS.has(word)) return;
        counts.set(word, (counts.get(word) || 0) + 1);
    });
    return [...counts.entries()]
        .filter(([, count]) => count >= 2)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit)
        .map(([word]) => word);
}

const hasWord = (text, word) => new RegExp(`(?<![a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(text);

function detectCompany(...texts) {
    const haystack = texts.join(" ").toLowerCase();
    return PREP_COMPANIES.find((c) => haystack.includes(c.name.toLowerCase()))?.slug || null;
}

const trackOf = (topic) => Object.keys(PREP_TOPICS_BY_TRACK).find((track) => PREP_TOPICS_BY_TRACK[track].includes(topic));

// Average of the student's best score per question, per topic
async function practiceByTopic(userId, topics) {
    if (!topics.length) return {};
    const rows = await Attempt.aggregate([
        { $match: { userId, topic: { $in: topics } } },
        { $group: { _id: { topic: "$topic", q: "$questionId" }, best: { $max: "$score" } } },
        { $group: { _id: "$_id.topic", questions: { $sum: 1 }, average: { $avg: "$best" } } },
    ]);
    return Object.fromEntries(rows.map((r) => [r._id, { questions: r.questions, average: Math.round(r.average) }]));
}

function resumeTips({ missingSkills, profileNotResume, matchedSkills, missingKeywords, resumeText }) {
    const tips = [];
    profileNotResume.forEach((skill) => {
        tips.push(`Your profile lists ${skill}, but your resume never mentions it. Add it to the project or internship where you used it.`);
    });
    missingSkills.forEach((skill) => {
        tips.push(`The job asks for ${skill}. If you have used it, add a line showing where. If you have not, learn the basics before the interview and do not claim it on the resume.`);
    });
    if (missingKeywords.length) {
        tips.push(`Use the job's own words where they are true for you: ${missingKeywords.slice(0, 6).join(", ")}. Screening software often looks for exact terms.`);
    }
    if (resumeText && !/\d+\s*%|\d+\s*(x|times|hours|days|students|users|teams|kw|mw|v|a)\b/i.test(resumeText)) {
        tips.push("Your resume has few measurable results. Add numbers to at least two bullets (accuracy, time saved, efficiency, rank, size).");
    }
    const bullets = matchedSkills.slice(0, 3).map((skill) => `[Designed / built / analysed] [what you did] with ${skill}, which [result, ideally with a number].`);
    return { tips, bullets };
}

// Loads the job to prepare for: a portal listing or pasted text. Shared by job match and resume tailoring.
async function resolveJob({ internshipId, jobText } = {}) {
    let job;
    let internship = null;
    if (internshipId) {
        if (!mongoose.isValidObjectId(internshipId)) throw createError(400, "Invalid internship id");
        internship = await Internship.findById(internshipId).lean();
        if (!internship) throw createError(404, "Internship not found");
        const preferred = internship.eligibility?.preferredSkills || [];
        job = {
            title: internship.title,
            company: internship.companyName,
            text: [internship.title, internship.description, preferred.join(", ")].filter(Boolean).join("\n"),
            listedSkills: preferred,
        };
    } else {
        const text = String(jobText || "").trim();
        if (text.length < MIN_JOB_TEXT) throw createError(400, `Paste the full job description (at least ${MIN_JOB_TEXT} characters)`);
        if (text.length > MAX_JOB_TEXT) throw createError(400, `Job description must be ${MAX_JOB_TEXT} characters or fewer`);
        job = { title: "", company: "", text, listedSkills: [] };
    }
    return { job, internship };
}

// Compares a job (a portal listing or pasted text) with the student's resume and profile.
// Nothing is stored: the resume is read in memory and discarded.
async function jobMatchService(user, { internshipId, jobText } = {}, file) {
    const { job, internship } = await resolveJob({ internshipId, jobText });

    let resumeText = "";
    if (file) {
        resumeText = (await readResumeText(file)).replace(/\s+/g, " ").trim();
    }

    // Skills
    const jobSkills = [...new Set([...job.listedSkills, ...findSkills(job.text)])];
    const resumeSkills = resumeText ? findSkills(resumeText) : [];
    const profileSkills = user.skills || [];
    const haveSet = new Set([...resumeSkills, ...profileSkills].map(normalise));
    const matchedSkills = jobSkills.filter((s) => haveSet.has(normalise(s)));
    const missingSkills = jobSkills.filter((s) => !haveSet.has(normalise(s)));
    const resumeSet = new Set(resumeSkills.map(normalise));
    const profileNotResume = resumeText ? matchedSkills.filter((s) => !resumeSet.has(normalise(s))) : [];

    // Keywords: only meaningful when a resume was given
    const keywords = jobKeywords(job.text);
    const presentKeywords = resumeText ? keywords.filter((k) => hasWord(resumeText, k)) : [];
    const missingKeywords = resumeText ? keywords.filter((k) => !presentKeywords.includes(k)) : [];

    // Topics to practise, with the student's practice so far
    const topics = findJobTopics(job.text).slice(0, 6);
    const practice = await practiceByTopic(user._id, topics.map((t) => t.topic));
    const topicPlan = topics.map((t) => ({
        ...t,
        track: trackOf(t.topic),
        practice: practice[t.topic] || { questions: 0, average: null },
    }));

    const company = detectCompany(job.company, job.title, job.text);
    const { tips, bullets } = resumeTips({ missingSkills, profileNotResume, matchedSkills, missingKeywords, resumeText });

    return {
        job: { title: job.title, company: job.company, fromListing: Boolean(internship) },
        eligibility: internship ? computeMatch(internship, user) : null,
        skills: { job: jobSkills, matched: matchedSkills, missing: missingSkills, profileNotResume },
        keywords: resumeText ? { job: keywords, present: presentKeywords, missing: missingKeywords } : null,
        topics: topicPlan,
        company,
        resume: { used: Boolean(resumeText), characters: resumeText.length },
        tips,
        bullets,
    };
}

module.exports = { jobMatchService, jobKeywords, resolveJob, practiceByTopic, trackOf };
