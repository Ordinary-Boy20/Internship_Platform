// Builds ready-to-paste prompts for Claude (or any chat AI) from a student's plan, job and resume.
// Nothing is sent anywhere: the text is only copied when the student presses the button.
// Contact details (phone, email, links) are left out on purpose.

const RULES = "Rules: be honest and specific. Never invent skills, projects or numbers that are not in my resume. If something is missing, tell me instead of guessing. Use simple English.";

export function resumeToText(resume) {
    if (!resume) return "";
    const out = [];
    resume.sections.forEach((s) => {
        out.push(`## ${s.title}`);
        if (s.type === "text") out.push(s.text);
        else if (s.type === "list") s.items.forEach((i) => out.push(`- ${i}`));
        else if (s.type === "education") s.entries.forEach((e) => out.push(`- ${[e.degree, e.institution, e.score, e.dates].filter(Boolean).join(", ")}`));
        else if (s.type === "skills") s.entries.forEach((e) => out.push(`- ${e.label}: ${e.value}`));
        else s.entries.forEach((e) => {
            out.push(`### ${[e.role || e.name, e.org, e.tech && `(${e.tech})`, e.dates].filter(Boolean).join(" | ")}`);
            e.bullets.forEach((b) => out.push(`- ${b.replace(/\*\*/g, "")}`));
        });
    });
    return out.join("\n");
}

const context = (plan, resume) => [
    `I am a 3rd-year B.Tech student preparing for this job${plan.title ? `: ${plan.title}` : ""}${plan.company ? ` at ${plan.company}` : ""}.`,
    `My test or interview is on ${plan.targetDate}. I can study ${plan.hoursPerDay} hour(s) a day.`,
    "",
    "JOB DESCRIPTION:",
    plan.jobText || "(not available)",
    "",
    resume ? `MY RESUME:\n${resumeToText(resume)}` : "I have no resume attached to this plan.",
].join("\n");

const weakTopics = (plan) => plan.topicStats
    .map((t) => `- ${t.topic}: ${t.questions ? `${t.average}% over ${t.questions} practice questions` : "not tried yet"}${plan.confidentTopics.includes(t.topic) ? " (I feel confident)" : ""}`)
    .join("\n");

export const PROMPTS = [
    {
        key: "mock",
        label: "Mock interview",
        hint: "Claude interviews you one question at a time and scores each answer.",
        build: (plan, resume) => `${context(plan, resume)}\n\nTASK: Act as the interviewer for this job. Ask me ONE question at a time, mixing technical questions on the job's topics with questions about my own projects. Wait for my answer. After each answer, give a score out of 10, what was good, what was missing and a better way to say it. Start with an easy question and get harder. Ask 10 questions in total, then summarise my weak areas.\n\nMy current practice level:\n${weakTopics(plan)}\n\n${RULES}`,
    },
    {
        key: "resume",
        label: "Improve my resume",
        hint: "Honest suggestions to fit this job on one page.",
        build: (plan, resume) => `${context(plan, resume)}\n\nTASK: Compare my resume with the job description. List (1) requirements the resume already shows, (2) requirements it does not show, (3) the 5 bullets that most need rewriting, with a stronger version of each. Keep the one-page limit in mind. Only reword what is already true; if a bullet needs a number I did not give, put [X] and ask me for it.\n\n${RULES}`,
    },
    {
        key: "projects",
        label: "Questions on my projects",
        hint: "Practise explaining your own projects.",
        build: (plan, resume) => `${context(plan, resume)}\n\nTASK: For each project on my resume, ask the 5 hardest questions an interviewer for this job would ask. Ask them one at a time, wait for my answer, then tell me what a strong answer would include. Start with the project most relevant to the job.\n\n${RULES}`,
    },
    {
        key: "study",
        label: "Teach me my weak topics",
        hint: "Short lessons and a quiz for the topics you are weakest at.",
        build: (plan) => `I am preparing for ${plan.title || "a job"}${plan.company ? ` at ${plan.company}` : ""}. My test is on ${plan.targetDate}. These are the job's topics and my practice level:\n${weakTopics(plan)}\n\nJOB DESCRIPTION:\n${plan.jobText || "(not available)"}\n\nTASK: Start with my weakest topic. Teach the 5 most important ideas in simple words with one small example each, then quiz me with 5 questions one at a time. Move to the next topic when I score well.\n\n${RULES}`,
    },
    {
        key: "intro",
        label: "Tell me about yourself",
        hint: "A 90-second introduction written from your real resume.",
        build: (plan, resume) => `${context(plan, resume)}\n\nTASK: Write a 90-second "tell me about yourself" for this interview, using only facts from my resume. Then write two shorter versions (30 seconds and 60 seconds) and 3 likely follow-up questions with advice on answering them.\n\n${RULES}`,
    },
];
