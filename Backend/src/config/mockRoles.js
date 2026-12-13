// What a mock interview can be: the role applied for, which rounds it has, and how hard the interviewer pushes.
const ROLES = [
    { key: "embedded", name: "Embedded systems engineer", topics: ["Embedded systems", "Digital electronics", "Analog electronics", "Operating systems"] },
    { key: "data", name: "Data analyst", topics: ["SQL", "Statistics", "Data analysis", "Excel and BI", "DBMS"] },
    { key: "electrical", name: "Electrical (core) engineer", topics: ["Power systems", "Electrical machines", "Protection", "Power electronics", "Control systems", "Renewables and grid", "Measurement"] },
    { key: "software", name: "Software engineer", topics: ["Data structures", "Algorithms", "DBMS", "Operating systems", "Object-oriented programming", "Computer networks"] },
];

const MODES = [
    { key: "full", name: "Full interview", about: "Introduction, your projects, technical and behavioural questions, in that order." },
    { key: "technical", name: "Technical round", about: "Only technical questions for the role." },
    { key: "hr", name: "HR round", about: "Introduction, motivation and behavioural questions." },
    { key: "project", name: "Project deep dive", about: "Questions about the projects on your saved resume." },
    { key: "drill", name: "Retry weak answers", about: "Questions you scored under 60% on or skipped, asked again." },
];

// followUps: how many cross-questions the interviewer may ask. hideText: the question is only spoken.
const LEVELS = [
    { key: "warmup", name: "Warm-up", about: "More time, question stays on screen, few cross-questions.", timeLimitSec: 120, thinkSec: 30, followUps: 1, hideText: false, probeUnder: 60 },
    { key: "realistic", name: "Realistic", about: "Like a normal campus interview.", timeLimitSec: 90, thinkSec: 15, followUps: 3, hideText: false, probeUnder: 101 },
    { key: "pressure", name: "Pressure", about: "Short time, question only spoken, cross-questions on most answers.", timeLimitSec: 60, thinkSec: 5, followUps: 6, hideText: true, probeUnder: 101 },
];

const LENGTHS = [5, 8, 12];

module.exports = { ROLES, MODES, LEVELS, LENGTHS };
