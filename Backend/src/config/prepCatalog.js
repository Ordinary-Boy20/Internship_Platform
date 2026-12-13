// Preparation catalogue: tracks, companies and topics.
// PREP_TRACKS are the tracks a student chooses (core and/or tech). The HR round applies to everyone,
// so questions and mock interviews can also use the "hr" track.
const PREP_TRACKS = ["core", "tech"];
const QUESTION_TRACKS = [...PREP_TRACKS, "hr"];

const PREP_COMPANIES = [
    { slug: "tata-power", name: "Tata Power", sector: "Power utility", focus: "Power systems, protection, renewables and grid operation" },
    { slug: "qualcomm", name: "Qualcomm", sector: "Semiconductors", focus: "Digital electronics, timing, CMOS and computer architecture" },
];
const PREP_COMPANY_SLUGS = PREP_COMPANIES.map((c) => c.slug);

const PREP_TOPICS_BY_TRACK = {
    core: [
        "Power systems",
        "Electrical machines",
        "Protection",
        "Control systems",
        "Power electronics",
        "Analog electronics",
        "Digital electronics",
        "Measurement",
        "Renewables and grid",
    ],
    tech: [
        "Data structures",
        "Algorithms",
        "DBMS",
        "Operating systems",
        "Computer networks",
        "Object-oriented programming",
        "Embedded systems",
        "SQL",
        "Statistics",
        "Data analysis",
        "Excel and BI",
    ],
    hr: [
        "Introduction",
        "Motivation",
        "Behavioural",
        "Strengths and weaknesses",
        "Career goals",
    ],
};
const PREP_TOPICS = [...new Set(Object.values(PREP_TOPICS_BY_TRACK).flat())];

// Kinds of personal story. Behavioural questions say which kinds fit, so the app can suggest stories.
const STORY_TAGS = ["teamwork", "leadership", "failure", "conflict", "pressure", "learning", "initiative", "project"];

module.exports = { PREP_TRACKS, QUESTION_TRACKS, PREP_COMPANIES, PREP_COMPANY_SLUGS, PREP_TOPICS, PREP_TOPICS_BY_TRACK, STORY_TAGS };
