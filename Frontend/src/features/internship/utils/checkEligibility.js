export const checkEligibility = (internship, user) => {
    if (!user || !internship?.eligibility) {
        return {
            cgpaMatch: false,
            branchMatch: false,
            skillsMatch: false,
            reasons: []
        };
    }

    const reasons = [];
    const userSkills = user.skills || [];

    const {
        minCgpa = 0,
        branches = [],
        preferredSkills = [],
        requiredSkills = []
    } = internship.eligibility;

    const skillsList = preferredSkills.length ? preferredSkills : requiredSkills;

    const cgpaMatch = user.cgpa >= minCgpa;
    if (!cgpaMatch) reasons.push(`CGPA ${user.cgpa} < ${minCgpa}`);

    const branchMatch =
        branches.length === 0 || branches.includes(user.branch);
    if (!branchMatch) reasons.push(`Branch ${user.branch} not allowed`);

    const skillsMatch =
        skillsList.length === 0 ||
        skillsList.some((skill) => userSkills.includes(skill));
    if (!skillsMatch)
        reasons.push(`Skills mismatch (${skillsList.join(", ")})`);

    return {
        cgpaMatch,
        branchMatch,
        skillsMatch,
        reasons
    };
};
