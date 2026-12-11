const prepService = require("../services/prep.service");
const mockService = require("../services/mock.service");
const storyService = require("../services/story.service");
const { jobMatchService } = require("../services/jobMatch.service");
const aptitudeService = require("../services/aptitude.service");
const experienceService = require("../services/experience.service");
const { APTITUDE_SECTIONS } = require("../data/aptitudeQuestions");
const { PREP_COMPANIES, PREP_TOPICS_BY_TRACK, STORY_TAGS } = require("../config/prepCatalog");
const { STUDY_RESOURCES } = require("../config/studyResources");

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

function getCatalog(req, res) {
    return res.status(200).json({ success: true, data: { companies: PREP_COMPANIES, topicsByTrack: PREP_TOPICS_BY_TRACK, studyByTopic: STUDY_RESOURCES, storyTags: STORY_TAGS, aptitudeSections: APTITUDE_SECTIONS } });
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

module.exports = {
    extractExperience, saveExperience, listExperiences, getExperience, deleteExperience,
    startAptitudeTest, submitAptitudeTest, getAptitudeTest, listAptitudeTests,
    jobMatch,
    listQuestions, submitAttempt, listAttempts, getProgress, getCatalog,
    createMockSession, listMockSessions, getMockSession, finishMockSession,
    listStories, createStory, updateStory, deleteStory,
};
