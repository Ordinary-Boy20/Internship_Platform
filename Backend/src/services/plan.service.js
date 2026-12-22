// The job workspace: requirement checklist, key dates, day-by-day plan, readiness score and expected questions.
// Rule-based. Practice results are read live from the student's attempts, so the score always reflects current work.
const mongoose = require("mongoose");
const JobPlan = require("../models/jobPlan.model");
const Resume = require("../models/resume.model");
const Question = require("../models/question.model");
const Attempt = require("../models/attempt.model");
const MockSession = require("../models/mockSession.model");
const Internship = require("../models/internship.model");
const { createError } = require("../utils/httpError");
const { findJobTopics } = require("../config/jobTopics");
const { PREP_TOPICS_BY_TRACK } = require("../config/prepCatalog");
const { analyseJob, compare, checkIssues } = require("../utils/resumeTailor");
const { suggestProjects } = require("../utils/projectSuggest");
const { buildPlan, daysBetween, addDays } = require("../utils/planBuilder");
const { resolveJob, jobKeywords, practiceByTopic, trackOf } = require("./jobMatch.service");
const { findOwn, toPublic } = require("./resumeBuilder.service");

const MAX_PLANS = 10;
const MAX_TOPICS = 6;
// One short line for a task title: the first sentence, cut at a word boundary
const shortFix = (text) => {
    const first = String(text).split(/(?<=[.!?])\s/)[0];
    return first.length <= 90 ? first : `${first.slice(0, 87).replace(/\s+\S*$/, "")}...`;
};
const MAX_DAYS_AHEAD = 120;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (s) => DATE_RE.test(String(s)) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const serverToday = () => new Date().toISOString().slice(0, 10);

// The browser knows the student's own date; trust it only when it is close to the server's
function pickToday(clientToday) {
    const server = serverToday();
    return isDate(clientToday) && Math.abs(daysBetween(server, clientToday)) <= 2 ? clientToday : server;
}

const publicPlan = (p) => ({
    _id: p._id, title: p.title, company: p.company, internshipId: p.internshipId, resumeId: p.resumeId,
    startDate: p.startDate, targetDate: p.targetDate, hoursPerDay: p.hoursPerDay, rounds: p.rounds,
    topics: p.topics, confidentTopics: p.confidentTopics, terms: p.terms, tasks: p.tasks, keyDates: p.keyDates,
    crash: p.crash, skipped: p.skipped, createdAt: p.createdAt, updatedAt: p.updatedAt,
});

async function findOwnPlan(user, id) {
    if (!mongoose.isValidObjectId(id)) throw createError(404, "Plan not found");
    const plan = await JobPlan.findOne({ _id: id, userId: user._id });
    if (!plan) throw createError(404, "Plan not found");
    return plan;
}

// Builds the tasks for a plan from today's practice results. Used when the plan is made and when it is re-planned.
async function composeTasks(user, plan, today) {
    const resume = plan.resumeId ? await Resume.findOne({ _id: plan.resumeId, userId: user._id }).lean() : null;
    const stats = await practiceByTopic(user._id, plan.topics.map((t) => t.topic));
    const confident = new Set(plan.confidentTopics);

    let resumeFixes = [];
    let projectIdea = null;
    if (resume) {
        const pub = toPublic(resume);
        const terms = analyseJob(plan.jobText, { listedSkills: [], keywords: jobKeywords(plan.jobText) });
        const compared = compare(pub, terms, user.skills || []);
        resumeFixes = checkIssues(pub, compared).filter((i) => i.severity === "fix").slice(0, 2).map((i) => shortFix(`${i.where}: ${i.message}`));
        const idea = suggestProjects(pub, compared, [])[0];
        if (idea) { projectIdea = { title: idea.title, steps: idea.steps }; plan.projectIdeaId = idea.id; }
    }

    const built = buildPlan({
        startDate: today > plan.startDate ? today : plan.startDate,
        targetDate: plan.targetDate,
        hoursPerDay: plan.hoursPerDay,
        topics: plan.topics.map((t) => ({
            topic: t.topic, track: t.track, importance: t.importance,
            average: stats[t.topic]?.questions ? stats[t.topic].average : null,
            confident: confident.has(t.topic),
        })),
        rounds: plan.rounds,
        resumeFixes,
        projectIdea,
        links: { resume: `/student/resumes/tailor${plan.internshipId ? `?listing=${plan.internshipId}` : ""}` },
    });

    // Keep the ticks the student already made when the plan is rebuilt
    const sig = (t) => `${t.type}|${t.topic || ""}|${t.title}`;
    const doneBefore = new Set(plan.tasks.filter((t) => t.done).map(sig));
    plan.tasks = built.tasks.map((t) => ({ ...t, done: doneBefore.has(sig(t)) }));
    plan.crash = built.crash;
    plan.skipped = built.skipped;
}

async function createPlanService(user, body = {}) {
    if (await JobPlan.countDocuments({ userId: user._id }) >= MAX_PLANS) throw createError(400, `You can keep ${MAX_PLANS} plans. Delete one to make another.`);

    const today = pickToday(body.today);
    if (!isDate(body.targetDate)) throw createError(400, "Choose the date of your test or interview");
    const ahead = daysBetween(today, body.targetDate);
    if (ahead < 0) throw createError(400, "That date has already passed");
    if (ahead > MAX_DAYS_AHEAD) throw createError(400, `Choose a date within ${MAX_DAYS_AHEAD} days`);
    const hours = Number(body.hoursPerDay);
    if (![1, 2, 3, 4].includes(hours)) throw createError(400, "Choose 1, 2, 3 or 4 hours a day");

    const { job, internship } = await resolveJob({ internshipId: body.internshipId, jobText: body.jobText });
    const title = internship ? job.title : String(body.jobTitle || "").trim().slice(0, 120);
    const company = internship ? job.company : String(body.company || "").trim().slice(0, 120);

    let resume = null;
    if (body.resumeId) resume = toPublic(await findOwn(user, body.resumeId));

    const terms = analyseJob(job.text, { listedSkills: job.listedSkills, keywords: jobKeywords(job.text) }).filter((t) => t.kind !== "keyword");
    const profile = new Set((user.skills || []).map((s) => s.toLowerCase()));
    const compared = resume
        ? compare(resume, terms, user.skills || [])
        : terms.map((t) => ({ ...t, status: profile.has(t.label.toLowerCase()) ? "profile" : "missing", where: [] }));

    // Topics the student chose come first, then the ones the job text points to
    const chosen = [...new Set((Array.isArray(body.topics) ? body.topics : []).map(String))].filter(trackOf).slice(0, MAX_TOPICS);
    const matched = findJobTopics(job.text).filter((t) => trackOf(t.topic) && !chosen.includes(t.topic));
    const found = [...chosen.map((topic) => ({ topic, hits: 2 })), ...matched].slice(0, MAX_TOPICS);
    if (!found.length) throw createError(400, "We could not tell which topics this job needs from the text. Choose the topics you want to practise under \"Topics\", or paste the responsibilities and requirements as well.");
    const topics = found.map((t) => ({ topic: t.topic, track: trackOf(t.topic), importance: t.hits >= 4 ? 3 : t.hits >= 2 ? 2 : 1, hits: t.hits }));

    const plan = new JobPlan({
        userId: user._id, title, company, internshipId: internship?._id || null, jobText: job.text.slice(0, 20000),
        resumeId: resume?._id || null, startDate: today, targetDate: body.targetDate, hoursPerDay: hours,
        rounds: { aptitude: Boolean(body.rounds?.aptitude), technical: true, hr: body.rounds?.hr !== false },
        topics,
        terms: compared.map((t) => ({ key: t.key, label: t.label, kind: t.kind, must: t.must, weight: t.weight, status: t.status, where: t.where || [], ready: false })),
    });
    await composeTasks(user, plan, today);
    await plan.save();
    return publicPlan(plan);
}

async function listPlansService(user) {
    const plans = await JobPlan.find({ userId: user._id }).sort({ updatedAt: -1 }).lean();
    return plans.map((p) => ({
        _id: p._id, title: p.title, company: p.company, targetDate: p.targetDate, startDate: p.startDate,
        done: p.tasks.filter((t) => t.done).length, total: p.tasks.length, updatedAt: p.updatedAt,
    }));
}

// ---------- Readiness ----------
const WEIGHTS = { topics: 0.45, requirements: 0.25, plan: 0.2, mock: 0.1 };

function readiness(plan, stats, mock) {
    const parts = [];
    const topicWeight = plan.topics.reduce((n, t) => n + t.importance, 0) || 1;
    const topicScore = plan.topics.reduce((n, t) => {
        const value = plan.confidentTopics.includes(t.topic) ? 70 : (stats[t.topic]?.average ?? 0);
        return n + value * t.importance;
    }, 0) / topicWeight;
    parts.push({ key: "topics", label: "Practice scores on the job's topics", value: Math.round(topicScore), weight: WEIGHTS.topics });

    const reqTotal = plan.terms.reduce((n, t) => n + t.weight, 0);
    if (reqTotal) {
        const got = plan.terms.reduce((n, t) => n + t.weight * (t.status === "found" || t.ready ? 1 : t.status === "profile" ? 0.5 : 0), 0);
        parts.push({ key: "requirements", label: "Requirements shown or ready", value: Math.round((got / reqTotal) * 100), weight: WEIGHTS.requirements });
    }
    const done = plan.tasks.filter((t) => t.done).length;
    parts.push({ key: "plan", label: "Plan tasks finished", value: plan.tasks.length ? Math.round((done / plan.tasks.length) * 100) : 0, weight: WEIGHTS.plan });
    parts.push({ key: "mock", label: "Mock interview score (aim for 70)", value: mock ? Math.min(100, Math.round((mock.averageScore / 70) * 100)) : 0, weight: WEIGHTS.mock });

    const totalWeight = parts.reduce((n, p) => n + p.weight, 0);
    const score = Math.round(parts.reduce((n, p) => n + p.value * p.weight, 0) / totalWeight);
    const label = score < 35 ? "Just starting" : score < 60 ? "Getting there" : score < 80 ? "Nearly ready" : "Ready";
    return { score, label, parts };
}

// ---------- Expected questions ----------
const firstNumber = (text) => (String(text).match(/\d+(?:\.\d+)?\s?%|\d+(?:\.\d+)?/) || [null])[0];

function projectQuestions(resume) {
    const projects = resume.sections.filter((s) => s.type === "projects").flatMap((s) => s.entries).slice(0, 3);
    return projects.flatMap((p) => {
        const name = p.name || "your project";
        const tool = String(p.tech || "").split(/[,/]/)[0].trim();
        const number = firstNumber(p.bullets.join(" "));
        const list = [
            { text: `Walk me through your project "${name}" in two minutes: what it does and what your part was.`, why: "Almost every interview starts with a project." },
            { text: tool ? `Why did you choose ${tool} for "${name}"? What else did you consider?` : `Why did you choose this approach for "${name}"? What else did you consider?`, why: "Shows you made choices, not just followed a tutorial." },
            { text: `What was the hardest problem in "${name}" and how did you solve it?`, why: "The best way to show real depth." },
            { text: number ? `You mention ${number.trim()} in "${name}". How did you measure or verify it?` : `How did you test that "${name}" worked, and how would you prove it to me?`, why: number ? "Interviewers always ask about numbers on a resume." : "Testing is what separates a project from a demo." },
            { text: `If you had two more weeks on "${name}", what would you improve?`, why: "Shows you can see the limits of your own work." },
        ];
        return list.map((q) => ({ ...q, kind: "project", project: name }));
    });
}

function requirementQuestions(terms) {
    // If the job text does not mark which are must-haves, use the most heavily weighted terms
    const musts = terms.filter((t) => t.must);
    const picks = (musts.length ? musts : [...terms].sort((a, b) => b.weight - a.weight)).slice(0, 6);
    return picks.map((t) => (t.status === "found" || t.ready)
        ? { kind: "requirement", text: `Where have you used ${t.label}? Give one example with what you did.`, why: `The job asks for ${t.label} and your resume shows it.` }
        : { kind: "requirement", text: `This job needs ${t.label}. What do you know about it, and how would you learn the rest?`, why: `${t.label} is not shown on your resume. Prepare an honest answer.` });
}

async function bankQuestions(user, plan) {
    const topics = plan.topics.slice(0, 4).map((t) => t.topic);
    if (!topics.length) return [];
    const tried = new Set((await Attempt.distinct("questionId", { userId: user._id, topic: { $in: topics } })).map(String));
    const questions = await Question.find({ topic: { $in: topics }, track: { $ne: "hr" }, ownerId: { $in: [null, user._id] } }).select("topic text difficulty track").lean();
    return topics.flatMap((topic) => {
        const own = questions.filter((q) => q.topic === topic).sort((a, b) => Number(tried.has(String(a._id))) - Number(tried.has(String(b._id))) || a.text.localeCompare(b.text));
        return own.slice(0, 4).map((q) => ({ kind: "bank", topic, track: q.track, text: q.text, difficulty: q.difficulty, tried: tried.has(String(q._id)) }));
    });
}

async function planView(user, plan) {
    const topics = plan.topics.map((t) => t.topic);
    const [stats, mock, internship, resumeDoc] = await Promise.all([
        practiceByTopic(user._id, topics),
        MockSession.findOne({ userId: user._id, status: "completed", finishedAt: { $gte: plan.createdAt } }).sort({ finishedAt: -1 }).lean(),
        plan.internshipId ? Internship.findById(plan.internshipId).select("deadline title companyName").lean() : null,
        plan.resumeId ? Resume.findOne({ _id: plan.resumeId, userId: user._id }).lean() : null,
    ]);
    const base = publicPlan(plan);

    const dates = [...plan.keyDates.map((d) => ({ label: d.label, date: d.date, custom: true }))];
    if (internship?.deadline) dates.push({ label: "Application deadline", date: new Date(internship.deadline).toISOString().slice(0, 10) });
    dates.push({ label: "Your test or interview", date: plan.targetDate });
    plan.tasks.filter((t) => t.type === "mock").forEach((t, i) => dates.push({ label: i ? "Second mock interview" : "Mock interview planned", date: t.date }));
    dates.push({ label: "Final revision day", date: addDays(plan.targetDate, -1) });
    dates.sort((a, b) => a.date.localeCompare(b.date));

    const expected = {
        project: resumeDoc ? projectQuestions(toPublic(resumeDoc)) : [],
        requirements: requirementQuestions(plan.terms),
        bank: await bankQuestions(user, plan),
    };
    return {
        ...base,
        resumeTitle: resumeDoc?.title || "",
        jobText: plan.jobText,
        topicStats: topics.map((t) => ({ topic: t, questions: stats[t]?.questions || 0, average: stats[t]?.questions ? stats[t].average : null })),
        readiness: readiness(plan, stats, mock?.summary),
        keyDates: dates,
        expectedQuestions: expected,
    };
}

const getPlanService = async (user, id) => planView(user, await findOwnPlan(user, id));

async function toggleTaskService(user, id, taskId, done) {
    const plan = await findOwnPlan(user, id);
    const task = plan.tasks.find((t) => t.id === String(taskId));
    if (!task) throw createError(404, "Task not found");
    task.done = Boolean(done);
    await plan.save();
    return planView(user, plan);
}

async function updatePlanService(user, id, body = {}) {
    const plan = await findOwnPlan(user, id);
    let replan = false;

    if (body.termKey !== undefined) {
        const term = plan.terms.find((t) => t.key === String(body.termKey));
        if (!term) throw createError(404, "Requirement not found");
        term.ready = Boolean(body.ready);
    }
    if (Array.isArray(body.confidentTopics)) {
        const allowed = new Set(plan.topics.map((t) => t.topic));
        plan.confidentTopics = [...new Set(body.confidentTopics.filter((t) => allowed.has(t)))];
        replan = true;
    }
    if (Array.isArray(body.customDates)) {
        plan.keyDates = body.customDates.filter((d) => isDate(d?.date) && String(d?.label || "").trim()).slice(0, 8)
            .map((d) => ({ label: String(d.label).trim().slice(0, 80), date: d.date }));
    }
    if (body.hoursPerDay !== undefined) {
        const h = Number(body.hoursPerDay);
        if (![1, 2, 3, 4].includes(h)) throw createError(400, "Choose 1, 2, 3 or 4 hours a day");
        plan.hoursPerDay = h; replan = true;
    }
    if (body.targetDate !== undefined) {
        if (!isDate(body.targetDate) || daysBetween(serverToday(), body.targetDate) < -1 || daysBetween(serverToday(), body.targetDate) > MAX_DAYS_AHEAD) throw createError(400, "Choose a valid date within the next 120 days");
        plan.targetDate = body.targetDate; replan = true;
    }
    if (body.rounds && typeof body.rounds === "object") {
        plan.rounds = { aptitude: Boolean(body.rounds.aptitude), technical: true, hr: body.rounds.hr !== false };
        replan = true;
    }
    if (body.replan === true) replan = true;

    if (replan) {
        await composeTasks(user, plan, pickToday(body.today));
        plan.startDate = plan.tasks[0]?.date || plan.startDate;
    }
    await plan.save();
    return planView(user, plan);
}

async function deletePlanService(user, id) {
    const plan = await findOwnPlan(user, id);
    await plan.deleteOne();
    return { deleted: true };
}

module.exports = { createPlanService, listPlansService, getPlanService, toggleTaskService, updatePlanService, deletePlanService, projectQuestions, MAX_PLANS };
