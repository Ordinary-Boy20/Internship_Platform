// Student emails must look like NAME_ENROLLMENT@ug.nita.ac.in, e.g. ANKIT_24UEE053@ug.nita.ac.in
// NAME is letters only. ENROLLMENT is the year (2 digits), a course code (1-3 letters) and a serial (3 digits).
const COLLEGE_EMAIL = /^([A-Z]+)_(\d{2}[A-Z]{1,3}\d{3})@UG\.NITA\.AC\.IN$/;

const COLLEGE_EMAIL_HINT = "Use your college email in the format NAME_ENROLLMENT@ug.nita.ac.in, e.g. ANKIT_24UEE053@ug.nita.ac.in";

// Returns { name, enrollment, email } when the address is valid, otherwise null.
// Matching is case-insensitive; the enrollment number is returned upper-case (used as roll number).
function parseCollegeEmail(email) {
    const value = String(email || "").trim().toUpperCase();
    const match = COLLEGE_EMAIL.exec(value);
    if (!match) return null;
    return { name: match[1], enrollment: match[2], email: value.toLowerCase() };
}

module.exports = { parseCollegeEmail, COLLEGE_EMAIL_HINT };
