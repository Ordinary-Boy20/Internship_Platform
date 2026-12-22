const prepService = require("../services/prep.service");
const mockService = require("../services/mock.service");
const storyService = require("../services/story.service");
const { jobMatchService } = require("../services/jobMatch.service");
const aptitudeService = require("../services/aptitude.service");
const experienceService = require("../services/experience.service");
const resumeBuilder = require("../services/resumeBuilder.service");
const resumeAi = require("../services/resumeAi.service");
const planService = require("../services/plan.service");
const companyInsights = require("../services/companyInsight.service");
const commService = require("../services/comm.service");
const internService = require("../services/intern.service");
const { APTITUDE_SECTIONS } = require("../data/aptitudeQuestions");
const { PREP_COMPANIES, PREP_TOPICS_BY_TRACK, STORY_TAGS } = require("../config/prepCatalog");
const { STUDY_RESOURCES } = require("../config/studyResources");
const { REVISION_SHEETS } = require("../config/revisionSheets");
const { COMPANY_GUIDES } = require("../config/companyGuides");
const Question = require("../models/question.model");

async function listQuestions(req, res, next) {
    try {
        const data = await prepService.listQuestionsService(req.user, {
            track: req.query.track || "core",
            topic: req.query.topic,
            company: req.query.company,
        });
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function submitAttempt(req, res, next) {
    try {
        const data = await prepService.submitAttemptService(req.user, req.params.id, req.body.answer, req.body.speech, req.body.sessionId);
        return res.status(201).json({ success: true, message: "Answer scored", data });
    } catch (err) { next(err); }
}

async function listAttempts(req, res, next) {
    try {
        const data = await prepService.listAttemptsService(req.user, req.query.questionId);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function getProgress(req, res, next) {
    try {
        const data = await prepService.getProgressService(req.user);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function getCompanyInsights(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await companyInsights.getInsightService(req.query.company, req.query.role) });
    } catch (err) { next(err); }
}

async function buildCompanyInsights(req, res, next) {
    try {
        const data = await companyInsights.buildInsightService(req.body?.company, { role: req.body?.role, refresh: Boolean(req.body?.refresh) });
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function commToday(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await commService.getTodayService(req.user, req.query) });
    } catch (err) { next(err); }
}

async function commSummary(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await commService.getSummaryService(req.user, req.query.day) });
    } catch (err) { next(err); }
}

async function commCreate(req, res, next) {
    try {
        return res.status(201).json({ success: true, message: "Answer saved", data: await commService.createEntryService(req.user, req.body) });
    } catch (err) { next(err); }
}

async function commAnswers(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await commService.getAnswersService(req.user, req.params.promptId) });
    } catch (err) { next(err); }
}

async function commSaveOwn(req, res, next) {
    try {
        return res.status(200).json({ success: true, message: "Your answer is saved", data: await commService.saveOwnAnswerService(req.user, req.params.promptId, req.body) });
    } catch (err) { next(err); }
}

async function commDeleteOwn(req, res, next) {
    try {
        await commService.deleteOwnAnswerService(req.user, req.params.promptId);
        return res.status(200).json({ success: true, message: "Your answer is deleted" });
    } catch (err) { next(err); }
}

async function internsList(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await internService.getInternsService(req.user) });
    } catch (err) { next(err); }
}

async function internsSave(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await internService.saveEntryService(req.user, req.params.targetId, req.body) });
    } catch (err) { next(err); }
}

async function internsCreate(req, res, next) {
    try {
        return res.status(201).json({ success: true, data: await internService.createCustomService(req.user, req.body) });
    } catch (err) { next(err); }
}

async function internsDelete(req, res, next) {
    try {
        await internService.deleteEntryService(req.user, req.params.targetId);
        return res.status(200).json({ success: true, message: "Removed from your tracker" });
    } catch (err) { next(err); }
}

async function commDelete(req, res, next) {
    try {
        await commService.deleteEntryService(req.user, req.params.id);
        return res.status(200).json({ success: true, message: "Entry deleted" });
    } catch (err) { next(err); }
}

async function getCompany(req, res, next) {
    try {
        const company = PREP_COMPANIES.find((c) => c.slug === req.params.slug);
        const guide = COMPANY_GUIDES[req.params.slug];
        if (!company || !guide) return res.status(404).json({ success: false, message: "Company not found" });
        const rows = await Question.aggregate([
            { $match: { ownerId: null, companies: company.slug } },
            { $group: { _id: { track: "$track", topic: "$topic" }, questions: { $sum: 1 } } },
        ]);
        const tagged = Object.fromEntries(rows.map((r) => [`${r._id.track}|${r._id.topic}`, r.questions]));
        const topics = guide.focusTopics.map((t) => ({ ...t, questions: tagged[`${t.track}|${t.topic}`] || 0 }));
        return res.status(200).json({ success: true, data: { ...company, ...guide, focusTopics: topics } });
    } catch (err) { next(err); }
}

function getCatalog(req, res) {
    return res.status(200).json({ success: true, data: { companies: PREP_COMPANIES, topicsByTrack: PREP_TOPICS_BY_TRACK, studyByTopic: STUDY_RESOURCES, revisionByTopic: REVISION_SHEETS, storyTags: STORY_TAGS, aptitudeSections: APTITUDE_SECTIONS } });
}

async function createMockSession(req, res, next) {
    try {
        const data = await mockService.createMockSessionService(req.user, req.body || {});
        return res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
}

async function listMockSessions(req, res, next) {
    try {
        const data = await mockService.listMockSessionsService(req.user);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function getMockSession(req, res, next) {
    try {
        const data = await mockService.getMockSessionService(req.user, req.params.id);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function answerMockTurn(req, res, next) {
    try {
        const data = await mockService.answerTurnService(req.user, req.params.id, req.params.turnId, req.body || {});
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function finishMockSession(req, res, next) {
    try {
        const data = await mockService.finishMockSessionService(req.user, req.params.id);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function listStories(req, res, next) {
    try {
        const data = await storyService.listStoriesService(req.user);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function createStory(req, res, next) {
    try {
        const data = await storyService.createStoryService(req.user, req.body);
        return res.status(201).json({ success: true, message: "Story saved", data });
    } catch (err) { next(err); }
}

async function updateStory(req, res, next) {
    try {
        const data = await storyService.updateStoryService(req.user, req.params.id, req.body);
        return res.status(200).json({ success: true, message: "Story updated", data });
    } catch (err) { next(err); }
}

async function deleteStory(req, res, next) {
    try {
        await storyService.deleteStoryService(req.user, req.params.id);
        return res.status(200).json({ success: true, message: "Story deleted" });
    } catch (err) { next(err); }
}

async function jobMatch(req, res, next) {
    try {
        const data = await jobMatchService(req.user, req.body, req.file);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function startAptitudeTest(req, res, next) {
    try {
        const data = await aptitudeService.startAptitudeTestService(req.user, req.body);
        return res.status(201).json({ success: true, data });
    } catch (err) { next(err); }
}

async function submitAptitudeTest(req, res, next) {
    try {
        const data = await aptitudeService.submitAptitudeTestService(req.user, req.params.id, req.body);
        return res.status(200).json({ success: true, message: "Test submitted", data });
    } catch (err) { next(err); }
}

async function getAptitudeTest(req, res, next) {
    try {
        const data = await aptitudeService.getAptitudeTestService(req.user, req.params.id);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function listAptitudeTests(req, res, next) {
    try {
        const data = await aptitudeService.listAptitudeTestsService(req.user);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function extractExperience(req, res, next) {
    try {
        const data = await experienceService.extractExperienceService(req.user, req.body, req.files || []);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function saveExperience(req, res, next) {
    try {
        const data = await experienceService.saveExperienceService(req.user, req.body);
        return res.status(201).json({ success: true, message: "Experience saved", data });
    } catch (err) { next(err); }
}

async function listExperiences(req, res, next) {
    try {
        const data = await experienceService.listExperiencesService(req.user);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function getExperience(req, res, next) {
    try {
        const data = await experienceService.getExperienceService(req.user, req.params.id);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function deleteExperience(req, res, next) {
    try {
        const data = await experienceService.deleteExperienceService(req.user, req.params.id);
        return res.status(200).json({ success: true, message: "Experience deleted", data });
    } catch (err) { next(err); }
}

// Resume builder: import an old resume, edit it in sections, download PDF or LaTeX
async function importResume(req, res, next) {
    try {
        const data = await resumeBuilder.importResumeService(req.file);
        return res.status(200).json({ success: true, data });
    } catch (err) { next(err); }
}

async function listResumes(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await resumeBuilder.listResumesService(req.user) });
    } catch (err) { next(err); }
}

async function createResume(req, res, next) {
    try {
        const data = await resumeBuilder.createResumeService(req.user, req.body);
        return res.status(201).json({ success: true, message: "Resume saved", data });
    } catch (err) { next(err); }
}

async function getResume(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await resumeBuilder.getResumeService(req.user, req.params.id) });
    } catch (err) { next(err); }
}

async function updateResume(req, res, next) {
    try {
        const data = await resumeBuilder.updateResumeService(req.user, req.params.id, req.body);
        return res.status(200).json({ success: true, message: "Resume saved", data });
    } catch (err) { next(err); }
}

async function deleteResume(req, res, next) {
    try {
        const data = await resumeBuilder.deleteResumeService(req.user, req.params.id);
        return res.status(200).json({ success: true, message: "Resume deleted", data });
    } catch (err) { next(err); }
}

async function aiResumeSummary(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await resumeAi.suggestSummaryService(req.user, req.body) });
    } catch (err) { next(err); }
}

async function aiResumeBullets(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await resumeAi.suggestBulletsService(req.user, req.body) });
    } catch (err) { next(err); }
}

const planHandler = (fn, status = 200) => async (req, res, next) => {
    try {
        return res.status(status).json({ success: true, data: await fn(req) });
    } catch (err) { next(err); }
};
const createPlan = planHandler((req) => planService.createPlanService(req.user, req.body), 201);
const listPlans = planHandler((req) => planService.listPlansService(req.user));
const getPlan = planHandler((req) => planService.getPlanService(req.user, req.params.id));
const updatePlan = planHandler((req) => planService.updatePlanService(req.user, req.params.id, req.body));
const toggleTask = planHandler((req) => planService.toggleTaskService(req.user, req.params.id, req.params.taskId, req.body.done));
const deletePlan = planHandler((req) => planService.deletePlanService(req.user, req.params.id));

async function tailorResume(req, res, next) {
    try {
        return res.status(200).json({ success: true, data: await resumeBuilder.tailorResumeService(req.user, req.body) });
    } catch (err) { next(err); }
}

async function renderResume(req, res, next) {
    try {
        const format = req.query.format === "tex" ? "tex" : "pdf";
        const file = await resumeBuilder.renderResumeService(req.body, format);
        res.set({
            "Content-Type": file.type,
            "Content-Disposition": `attachment; filename="${file.fileName}"`,
            "Cache-Control": "no-store",
        });
        if (file.pages) res.set("X-Resume-Pages", String(file.pages));
        // What was left out to keep one page, as URL-encoded JSON (header values must be plain ASCII)
        res.set("X-Resume-Trimmed", encodeURIComponent(JSON.stringify((file.trimmed || []).slice(0, 25))));
        return res.status(200).send(file.content);
    } catch (err) { next(err); }
}

module.exports = { getCompany, commToday, commSummary, commCreate, commDelete, commAnswers, commSaveOwn, commDeleteOwn, internsList, internsSave, internsCreate, internsDelete, getCompanyInsights, buildCompanyInsights,
    createPlan, listPlans, getPlan, updatePlan, toggleTask, deletePlan, aiResumeSummary, aiResumeBullets, tailorResume, importResume, listResumes, createResume, getResume, updateResume, deleteResume, renderResume,
    extractExperience, saveExperience, listExperiences, getExperience, deleteExperience,
    startAptitudeTest, submitAptitudeTest, getAptitudeTest, listAptitudeTests,
    jobMatch,
    listQuestions, submitAttempt, listAttempts, getProgress, getCatalog,
    createMockSession, listMockSessions, getMockSession, finishMockSession, answerMockTurn,
    listStories, createStory, updateStory, deleteStory,
};
