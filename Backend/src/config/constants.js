// Shared enums used by models, validation and services.
// Branches offered at NIT Agartala (plus Other for anything not listed)
const BRANCHES = ["CSE", "IT", "ECE", "EE", "ME", "Civil", "Chemical", "Other"];
const INTERNSHIP_TYPES = ["full-time", "part-time", "remote"];
// Pipeline: applied (Google Form / portal) -> shortlisted (PDF list) -> oa -> interview -> selected | rejected
const APPLICATION_STATUSES = ["applied", "under_review", "shortlisted", "oa", "interview", "selected", "rejected"];
// Statuses an admin is allowed to set manually ("applied" is the starting state only)
const ADMIN_REVIEWABLE_STATUSES = ["under_review", "shortlisted", "oa", "interview", "selected", "rejected"];
const APPLY_MODES = ["portal", "google_form"];
const FORM_FIELD_TYPES = ["text", "number", "file", "url"];
const NOTICE_CATEGORIES = ["general", "placement", "internship", "deadline"];

module.exports = {
    BRANCHES,
    INTERNSHIP_TYPES,
    APPLICATION_STATUSES,
    ADMIN_REVIEWABLE_STATUSES,
    FORM_FIELD_TYPES,
    NOTICE_CATEGORIES,
    APPLY_MODES,
};
