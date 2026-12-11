// Deterministic eligibility + match scoring. Used for student eligibility, admin ranking
// and as the grounding facts given to the AI features.
//
// Score = 40% academics (CGPA / 10) + 20% branch fit + 40% preferred-skill overlap.
const WEIGHTS = { cgpa: 0.4, branch: 0.2, skills: 0.4 };

const normalise = (value) => String(value).trim().toLowerCase();

function computeMatch(internship, student) {
    const eligibility = internship.eligibility || {};
    const minCgpa = eligibility.minCgpa ?? 0;
    const branches = eligibility.branches || [];
    const preferredSkills = eligibility.preferredSkills || [];

    const studentCgpa = Number(student.cgpa) || 0;
    const studentSkills = (student.skills || []).map(normalise);
    const reasons = [];

    const cgpaOk = studentCgpa >= minCgpa;
    if (!cgpaOk) reasons.push(`CGPA ${studentCgpa} is below the minimum of ${minCgpa}`);

    const branchOk = branches.length === 0 || branches.includes(student.branch);
    if (!branchOk) reasons.push(`Branch ${student.branch} is not eligible`);

    const matchedSkills = preferredSkills.filter((skill) => studentSkills.includes(normalise(skill)));
    const missingSkills = preferredSkills.filter((skill) => !matchedSkills.includes(skill));

    // With no preferred skills listed, skills are neutral (0.5) rather than a free full score.
    const skillScore = preferredSkills.length ? matchedSkills.length / preferredSkills.length : 0.5;
    if (missingSkills.length) reasons.push(`Missing preferred skills: ${missingSkills.join(", ")}`);

    const raw =
        WEIGHTS.cgpa * Math.min(studentCgpa / 10, 1) +
        WEIGHTS.branch * (branchOk ? 1 : 0) +
        WEIGHTS.skills * skillScore;

    return {
        score: Math.round(raw * 100),
        eligible: cgpaOk && branchOk,
        matchedSkills,
        missingSkills,
        reasons,
    };
}

module.exports = { computeMatch };
