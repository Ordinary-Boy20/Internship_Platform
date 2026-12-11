// Every practice question with its track and model answer. Seed and loader both use this list.
const { CORE_QUESTIONS } = require("./coreQuestions");
const { TECH_QUESTIONS } = require("./techQuestions");
const { HR_QUESTIONS } = require("./hrQuestions");
const { MODEL_ANSWERS } = require("./modelAnswers");

const ALL_QUESTIONS = [
    ...CORE_QUESTIONS.map((q) => ({ ...q, track: "core" })),
    ...TECH_QUESTIONS.map((q) => ({ ...q, track: "tech" })),
    ...HR_QUESTIONS.map((q) => ({ ...q, track: "hr" })),
].map((q) => {
    const modelAnswer = q.modelAnswer || MODEL_ANSWERS[q.text];
    if (!modelAnswer) throw new Error(`Missing model answer for: ${q.text}`);
    return { ...q, modelAnswer };
});

const unused = Object.keys(MODEL_ANSWERS).filter((text) => !ALL_QUESTIONS.some((q) => q.text === text));
if (unused.length) throw new Error(`Model answers with no matching question: ${unused.join(" | ")}`);

module.exports = { ALL_QUESTIONS };
