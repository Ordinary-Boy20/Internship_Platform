// Every practice question with its track and model answer. Seed and loader both use this list.
const { CORE_QUESTIONS } = require("./coreQuestions");
const { TECH_QUESTIONS } = require("./techQuestions");
const { HR_QUESTIONS } = require("./hrQuestions");
const { MODEL_ANSWERS } = require("./modelAnswers");
const { NEW_CORE_A } = require("./newCoreA");
const { NEW_CORE_B } = require("./newCoreB");
const { NEW_CORE_C } = require("./newCoreC");
const { NEW_TECH } = require("./newTech");
const { ROLE_QUESTIONS } = require("./roleQuestions");

const ALL_QUESTIONS = [
    ...[...CORE_QUESTIONS, ...NEW_CORE_A, ...NEW_CORE_B, ...NEW_CORE_C].map((q) => ({ ...q, track: "core" })),
    ...[...TECH_QUESTIONS, ...NEW_TECH, ...ROLE_QUESTIONS].map((q) => ({ ...q, track: "tech" })),
    ...HR_QUESTIONS.map((q) => ({ ...q, track: "hr" })),
].map((q) => {
    const modelAnswer = q.modelAnswer || MODEL_ANSWERS[q.text];
    if (!modelAnswer) throw new Error(`Missing model answer for: ${q.text}`);
    return { ...q, modelAnswer };
});

const unused = Object.keys(MODEL_ANSWERS).filter((text) => !ALL_QUESTIONS.some((q) => q.text === text));
if (unused.length) throw new Error(`Model answers with no matching question: ${unused.join(" | ")}`);

module.exports = { ALL_QUESTIONS };
