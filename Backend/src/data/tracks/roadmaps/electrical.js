// Core electrical placements, GATE and public sector jobs. Pattern figures are for GATE 2027.
const topic = (id, text, module) => ({ id, text, module });
const proof = (id, text) => ({ id, text });

module.exports = {
    method: [
        "Read the official GATE syllabus and the last notification of each company you want, then plan around them.",
        "For each subject: lesson first, solve the worked example on paper, then the questions.",
        "Keep a mistake notebook and revise it every week.",
        "After a subject is done, solve previous year GATE questions on it from the official papers.",
    ],
    weekly: [
        "Four sessions on one core subject",
        "Two sessions on engineering mathematics or aptitude",
        "One timed test and a review of every wrong answer",
    ],
    stages: [
        {
            id: "s1", title: "Know the exams", priority: "Do first", weeks: "1",
            why: "GATE EE is 3 hours, 65 questions and 100 marks: 15 aptitude, 13 engineering mathematics, 72 electrical. Wrong MCQ answers lose a third of the marks; numerical and multiple-select questions do not. Many public sector companies recruit on the GATE score, and which ones do changes each year.",
            topics: [
                topic("s1-syllabus", "Official GATE EE syllabus, dates and eligibility"),
                topic("s1-psu", "List of public sector companies you would join, with their last notifications"),
                topic("s1-core", "Core private companies that visit your campus and what their tests ask"),
            ],
            build: "A one page sheet: target exams, their dates, eligibility and your weekly hours.",
            proof: [proof("s1-p1", "I know the next registration date for every exam I want")],
        },
        {
            id: "s2", title: "Mathematics and aptitude", priority: "High", weeks: "6, then ongoing",
            why: "Together they are 28 of the 100 marks, and aptitude is also asked in company tests.",
            topics: [
                topic("s2-linear", "Linear algebra and calculus"),
                topic("s2-de", "Differential equations and complex variables"),
                topic("s2-prob", "Probability and numerical methods"),
                topic("s2-apt", "Quantitative, logical and verbal aptitude (use the Aptitude page)"),
            ],
            build: "A formula sheet in your own handwriting.",
            proof: [proof("s2-p1", "I score at least three quarters on aptitude practice")],
        },
        {
            id: "s3", title: "Foundations", priority: "Critical", weeks: "8",
            why: "Every later subject uses circuits and signals.",
            topics: [
                topic("s3-network", "Network theory", "network-theory"),
                topic("s3-signals", "Signals and systems", "signals-systems"),
                topic("s3-emft", "Electromagnetics", "electromagnetics"),
                topic("s3-meas", "Measurements", "measurements"),
            ],
            build: "Verify Thevenin and resonance in a circuit simulator.",
            proof: [proof("s3-p1", "I can solve a transient and an AC power question without notes")],
        },
        {
            id: "s4", title: "Power subjects", priority: "Critical", weeks: "10",
            why: "Machines, power systems and power electronics carry a large share of the electrical marks and most PSU interview questions.",
            topics: [
                topic("s4-machines", "Electrical machines", "machines"),
                topic("s4-power", "Power systems", "power-systems"),
                topic("s4-protection", "Protection and switchgear", "protection"),
                topic("s4-pe", "Power electronics", "power-electronics"),
                topic("s4-renewables", "Renewable energy and grid", "renewables"),
            ],
            build: "Explain the single line diagram of a substation near you.",
            proof: [proof("s4-p1", "I can explain transformer, induction motor and protection basics aloud")],
        },
        {
            id: "s5", title: "Electronics and control", priority: "High", weeks: "8",
            why: "Control is heavily asked, and electronics opens embedded and core roles too.",
            topics: [
                topic("s5-control", "Control systems", "control"),
                topic("s5-analog", "Analog electronics", "analog"),
                topic("s5-digital", "Digital electronics", "digital"),
                topic("s5-micro", "Microprocessors", "microprocessors"),
            ],
            build: "Simulate a second order system and an op-amp filter.",
            proof: [proof("s5-p1", "I can judge stability and design a simple op-amp circuit")],
        },
        {
            id: "s6", title: "Previous papers and interviews", priority: "Critical", weeks: "8 before the exam",
            why: "Speed and accuracy come from full papers. The lessons here are a base, not the whole GATE depth.",
            topics: [
                topic("s6-pyq", "Previous year GATE EE papers from the official site, timed"),
                topic("s6-mocks", "Full length mock tests with error analysis"),
                topic("s6-interview", "Interview: favourite subject, final year project and basics"),
            ],
            build: "A log of every mock: score, weak topics and what you changed.",
            proof: [proof("s6-p1", "I have solved at least ten years of papers"), proof("s6-p2", "I can speak for five minutes on my favourite subject")],
        },
    ],
    projects: [
        {
            id: "p1", title: "A core electrical project you can defend", after: "stage 4",
            build: "For example an energy meter, a motor speed controller or a small solar charge controller.",
            deliver: [proof("p1-d1", "Circuit diagram with component reasons"), proof("p1-d2", "Measured results"), proof("p1-d3", "A two minute explanation")],
        },
    ],
};
