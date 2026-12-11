// Fills the database with realistic SAMPLE data for demos.
// Usage:  npm run seed          -> adds sample data (skips if already seeded)
//         npm run seed -- --reset  -> wipes users, internships, applications and notices first
// All companies, names and emails below are fictional.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const User = require("./models/user.model");
const Internship = require("./models/internship.model");
const Application = require("./models/application.model");
const Notice = require("./models/notice.model");
const Question = require("./models/question.model");
const Attempt = require("./models/attempt.model");
const { ALL_QUESTIONS } = require("./data/allQuestions");
const AptitudeQuestion = require("./models/aptitudeQuestion.model");
const AptitudeTest = require("./models/aptitudeTest.model");
const Experience = require("./models/experience.model");
const { APTITUDE_QUESTIONS } = require("./data/aptitudeQuestions");

const ADMIN = { name: "Training & Placement Cell", email: "placement@nita.demo", password: "Admin@123" };
const STUDENT_PASSWORD = "Student@123";

const students = [
    { name: "Aditi Debbarma", email: "aditi_24ucs001@ug.nita.ac.in", rollNumber: "24UCS001", cgpa: 9.1, branch: "CSE", skills: ["React", "Node.js", "MongoDB", "Python"] },
    { name: "Rohan Das", email: "rohan_24uit014@ug.nita.ac.in", rollNumber: "24UIT014", cgpa: 8.4, branch: "IT", skills: ["Java", "Spring", "SQL", "Docker"] },
    { name: "Priya Chakraborty", email: "priya_24uec007@ug.nita.ac.in", rollNumber: "24UEC007", cgpa: 8.8, branch: "ECE", skills: ["Embedded C", "Verilog", "Python"] },
    { name: "Sourav Deb", email: "sourav_24uee022@ug.nita.ac.in", rollNumber: "24UEE022", cgpa: 7.6, branch: "EE", skills: ["MATLAB", "PLC", "Power Systems"] },
    { name: "Mousumi Nath", email: "mousumi_24uce005@ug.nita.ac.in", rollNumber: "24UCE005", cgpa: 8.1, branch: "Civil", skills: ["AutoCAD", "STAAD Pro", "Surveying"] },
    { name: "Rahul Sarkar", email: "rahul_24ume011@ug.nita.ac.in", rollNumber: "24UME011", cgpa: 7.2, branch: "ME", skills: ["SolidWorks", "ANSYS", "CAD"] },
    { name: "Ankita Roy", email: "ankita_24ucs003@ug.nita.ac.in", rollNumber: "24UCS003", cgpa: 9.4, branch: "CSE", skills: ["Machine Learning", "Python", "TensorFlow", "SQL"] },
    { name: "Bikash Saha", email: "bikash_24uch009@ug.nita.ac.in", rollNumber: "24UCH009", cgpa: 6.9, branch: "Chemical", skills: ["Aspen Plus", "Process Design"] }
];

const inDays = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

const internshipTemplates = (adminId) => [
    {
        title: "Full Stack Developer Intern", companyName: "Brahmaputra Tech Labs", location: "Agartala (On-site)", applyMode: "google_form", formLink: "https://forms.gle/demo-fullstack",
        type: "full-time", stipend: 15000, deadline: inDays(12),
        description: "Build and maintain web applications with React and Node.js. You will work with a small product team on real features.",
        eligibility: { minCgpa: 7, branches: ["CSE", "IT", "ECE"], preferredSkills: ["React", "Node.js", "MongoDB"] },
        formFields: [
            { key: "why_hire_you", label: "Why should we hire you?", type: "text", required: true },
            { key: "portfolio", label: "Portfolio or GitHub link", type: "url", required: false }
        ]
    },
    {
        title: "Data Science Intern", companyName: "Meghna Analytics", location: "Remote",
        type: "remote", stipend: 20000, deadline: inDays(7),
        description: "Work on forecasting and classification models with the analytics team. Strong Python and statistics fundamentals expected.",
        eligibility: { minCgpa: 8, branches: ["CSE", "IT", "ECE", "EE"], preferredSkills: ["Python", "Machine Learning", "SQL"] },
        formFields: [
            { key: "project", label: "Describe a data project you have completed", type: "text", required: true }
        ]
    },
    {
        title: "Embedded Systems Intern", companyName: "Northeast Semiconductor Works", location: "Guwahati",
        type: "full-time", stipend: 18000, deadline: inDays(20),
        description: "Firmware development for sensor boards, bring-up and testing on microcontrollers.",
        eligibility: { minCgpa: 7.5, branches: ["ECE", "EE"], preferredSkills: ["Embedded C", "Verilog"] },
        formFields: [
            { key: "hardware_projects", label: "List hardware projects you have built", type: "text", required: true }
        ]
    },
    {
        title: "Power Systems Trainee", companyName: "Tripura Energy Systems", location: "Agartala (On-site)", applyMode: "google_form", formLink: "https://forms.gle/demo-power",
        type: "full-time", stipend: 12000, deadline: inDays(15),
        description: "Assist the protection and substation engineering team with studies and site visits.",
        eligibility: { minCgpa: 7, branches: ["EE"], preferredSkills: ["Power Systems", "MATLAB"] },
        formFields: [
            { key: "interest", label: "Why are you interested in power systems?", type: "text", required: true }
        ]
    },
    {
        title: "Structural Design Intern", companyName: "Agartala Civil Consultants", location: "Agartala (On-site)",
        type: "part-time", stipend: 10000, deadline: inDays(9),
        description: "Support structural analysis and drawings for residential and commercial projects.",
        eligibility: { minCgpa: 7, branches: ["Civil"], preferredSkills: ["AutoCAD", "STAAD Pro"] },
        formFields: [
            { key: "software", label: "Which design software have you used?", type: "text", required: true }
        ]
    },
    {
        title: "Product Design Intern (Mechanical)", companyName: "Sepahijala Machine Tools", location: "Agartala (On-site)",
        type: "full-time", stipend: 14000, deadline: inDays(-3),
        description: "Design support for machine components using CAD and simulation. (Closed for demo.)",
        eligibility: { minCgpa: 6.5, branches: ["ME"], preferredSkills: ["SolidWorks", "ANSYS"] },
        formFields: [
            { key: "cad_experience", label: "Describe your CAD experience", type: "text", required: true }
        ]
    }
];

const noticeTemplates = (adminId) => [
    { title: "[Sample] Placement season 2026-27 registration opens", body: "Students must complete their profile (CGPA, branch and skills) before applying. Profiles are used for eligibility checks.", category: "placement", pinned: true, createdBy: adminId },
    { title: "[Sample] Resume review workshop", body: "The Training & Placement Cell will hold a resume review session in the seminar hall. Bring a printed copy of your resume.", category: "general", pinned: false, createdBy: adminId },
    { title: "[Sample] Deadline: Full Stack Developer Intern", body: "Applications for the Full Stack Developer Intern close in 12 days. Apply early.", category: "deadline", pinned: false, createdBy: adminId, expiresAt: inDays(12) },
    { title: "[Sample] New internships added this week", body: "Five new internship opportunities from partner companies are now visible on the Internships page.", category: "internship", pinned: false, createdBy: adminId }
];

async function seed() {
    const reset = process.argv.includes("--reset");
    await connectDB();

    if (reset) {
        await Promise.all([User.deleteMany({}), Internship.deleteMany({}), Application.deleteMany({}), Notice.deleteMany({}), Question.deleteMany({}), Attempt.deleteMany({}), AptitudeQuestion.deleteMany({}), AptitudeTest.deleteMany({}), Experience.deleteMany({})]);
        console.log("Existing data wiped (--reset).");
    } else if (await User.exists({ email: ADMIN.email })) {
        console.log("Sample data already present. Use `npm run seed -- --reset` to start over.");
        process.exit(0);
    }

    const adminHash = await bcrypt.hash(ADMIN.password, 10);
    const admin = await User.create({ ...ADMIN, password: adminHash, role: "admin" });

    const studentHash = await bcrypt.hash(STUDENT_PASSWORD, 10);
    const createdStudents = await User.insertMany(students.map((s) => ({ ...s, password: studentHash, role: "student" })));

    const internships = await Internship.insertMany(internshipTemplates(admin._id).map((i) => ({ ...i, createdBy: admin._id })));
    await Notice.insertMany(noticeTemplates(admin._id));
    await Question.insertMany(ALL_QUESTIONS);
    await AptitudeQuestion.insertMany(APTITUDE_QUESTIONS);

    // A few realistic applications (only for open internships, respecting eligibility)
    const open = internships.filter((i) => i.deadline > new Date());
    const applications = [];
    createdStudents.forEach((student, idx) => {
        open.forEach((internship, j) => {
            if ((idx + j) % 3 !== 0) return; // roughly a third of combinations apply
            const meetsCgpa = student.cgpa >= internship.eligibility.minCgpa;
            const meetsBranch = internship.eligibility.branches.length === 0 || internship.eligibility.branches.includes(student.branch);
            if (!meetsCgpa || !meetsBranch) return;
            applications.push({
                studentId: student._id,
                internshipId: internship._id,
                cgpa: student.cgpa,
                skills: student.skills,
                branch: student.branch,
                answers: internship.applyMode === "google_form" ? [] : internship.formFields.filter((f) => f.required).map((f) => ({ fieldKey: f.key, answer: "Sample answer for demo purposes." })),
                resumeUrl: internship.applyMode === "google_form" ? "" : `https://example.com/resumes/${student.email.split("@")[0]}.pdf`,
                source: internship.applyMode === "google_form" ? "google_form" : "portal",
                status: ["applied", "shortlisted", "oa", "interview"][applications.length % 4]
            });
        });
    });
    if (applications.length) await Application.insertMany(applications);

    console.log(`Seeded: 1 admin, ${createdStudents.length} students, ${internships.length} internships, ${applications.length} applications, 4 notices.`);
    console.log(`Admin login:   ${ADMIN.email} / ${ADMIN.password}`);
    console.log(`Student login: any student college email (e.g. aditi_24ucs001@ug.nita.ac.in) / ${STUDENT_PASSWORD}`);
    process.exit(0);
}

seed().catch((err) => {
    console.error("Seeding failed:", err.message);
    process.exit(1);
});
