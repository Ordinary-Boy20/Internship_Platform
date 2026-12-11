// Skills the resume parser can recognise, grouped by discipline.
// Each entry: canonical name plus the spellings people actually write in a resume.
// Matching is whole-word and case-insensitive, so "C" alone is not counted (too common).
const SKILL_CATALOG = [
    // Programming languages
    { name: "Python", aliases: ["python"] },
    { name: "Java", aliases: ["java"] },
    { name: "JavaScript", aliases: ["javascript", "js"] },
    { name: "TypeScript", aliases: ["typescript", "ts"] },
    { name: "C++", aliases: ["c++", "cpp"] },
    { name: "C", aliases: ["c language", "c programming"] },
    { name: "C#", aliases: ["c#"] },
    { name: "SQL", aliases: ["sql", "mysql", "postgresql", "postgres"] },
    { name: "MATLAB", aliases: ["matlab"] },
    { name: "Embedded C", aliases: ["embedded c"] },
    { name: "Verilog", aliases: ["verilog"] },
    { name: "VHDL", aliases: ["vhdl"] },

    // Web and backend
    { name: "React", aliases: ["react", "react.js", "reactjs"] },
    { name: "Node.js", aliases: ["node.js", "nodejs", "node"] },
    { name: "Express", aliases: ["express", "express.js"] },
    { name: "MongoDB", aliases: ["mongodb", "mongo db"] },
    { name: "HTML", aliases: ["html", "html5"] },
    { name: "CSS", aliases: ["css", "css3"] },
    { name: "Next.js", aliases: ["next.js", "nextjs"] },
    { name: "Django", aliases: ["django"] },
    { name: "Spring", aliases: ["spring", "spring boot"] },
    { name: "REST APIs", aliases: ["rest api", "rest apis", "restful"] },

    // Data and AI
    { name: "Machine Learning", aliases: ["machine learning"] },
    { name: "Deep Learning", aliases: ["deep learning"] },
    { name: "TensorFlow", aliases: ["tensorflow"] },
    { name: "PyTorch", aliases: ["pytorch"] },
    { name: "Scikit-learn", aliases: ["scikit-learn", "sklearn"] },
    { name: "Pandas", aliases: ["pandas"] },
    { name: "NumPy", aliases: ["numpy"] },
    { name: "Power BI", aliases: ["power bi", "powerbi"] },
    { name: "Excel", aliases: ["excel", "ms excel", "microsoft excel"] },
    { name: "Statistics", aliases: ["statistics", "statistical analysis"] },

    // Tools and cloud
    { name: "Git", aliases: ["git", "github"] },
    { name: "Docker", aliases: ["docker"] },
    { name: "Linux", aliases: ["linux", "unix"] },
    { name: "AWS", aliases: ["aws", "amazon web services"] },
    { name: "Figma", aliases: ["figma"] },
    { name: "Jira", aliases: ["jira"] },

    // Electrical and electronics
    { name: "PLC", aliases: ["plc", "plc programming", "ladder logic"] },
    { name: "SCADA", aliases: ["scada"] },
    { name: "Power Systems", aliases: ["power systems", "power system"] },
    { name: "Arduino", aliases: ["arduino"] },
    { name: "Raspberry Pi", aliases: ["raspberry pi"] },
    { name: "PCB Design", aliases: ["pcb design", "pcb layout"] },
    { name: "Altium", aliases: ["altium"] },
    { name: "Simulink", aliases: ["simulink"] },
    { name: "LabVIEW", aliases: ["labview"] },
    { name: "Circuit Design", aliases: ["circuit design", "analog circuits", "digital circuits"] },
    { name: "Embedded Systems", aliases: ["embedded systems"] },
    { name: "Control Systems", aliases: ["control systems"] },

    // Mechanical and civil
    { name: "AutoCAD", aliases: ["autocad"] },
    { name: "SolidWorks", aliases: ["solidworks", "solid works"] },
    { name: "ANSYS", aliases: ["ansys"] },
    { name: "CATIA", aliases: ["catia"] },
    { name: "STAAD Pro", aliases: ["staad pro", "staad.pro", "staad"] },
    { name: "Revit", aliases: ["revit"] },
    { name: "ETABS", aliases: ["etabs"] },
    { name: "Surveying", aliases: ["surveying", "total station"] },
    { name: "CAD", aliases: ["cad"] },

    // Chemical and process
    { name: "Aspen Plus", aliases: ["aspen plus", "aspen hysys", "hysys"] },
    { name: "Process Design", aliases: ["process design"] },
];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Build one matcher per skill. Boundaries stop "java" matching inside "javascript", and
// "node" matching inside "nodemon".
const MATCHERS = SKILL_CATALOG.map((skill) => ({
    name: skill.name,
    patterns: skill.aliases.map((alias) => new RegExp(`(?<![a-z0-9+#])${escapeRegex(alias)}(?![a-z0-9+#])`, "i")),
}));

// Returns the canonical skill names found in the text, in catalogue order (no duplicates).
function findSkills(text) {
    const haystack = String(text || "");
    return MATCHERS.filter((m) => m.patterns.some((p) => p.test(haystack))).map((m) => m.name);
}

module.exports = { SKILL_CATALOG, findSkills };
