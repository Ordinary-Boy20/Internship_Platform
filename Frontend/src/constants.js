// Branches offered at NIT Agartala; must match Backend/src/config/constants.js
export const BRANCHES = ["CSE", "IT", "ECE", "EE", "ME", "Civil", "Chemical", "Other"];

export const NOTICE_CATEGORIES = [
    { value: "general", label: "General" },
    { value: "placement", label: "Placement" },
    { value: "internship", label: "Internship" },
    { value: "deadline", label: "Deadline" }
];

// Application pipeline, in order. Matches the real process: Google Form -> shortlist -> OA -> interview -> result
export const STAGES = [
    { value: "applied", label: "Applied" },
    { value: "shortlisted", label: "Shortlisted" },
    { value: "oa", label: "Online assessment" },
    { value: "interview", label: "Interview" },
    { value: "selected", label: "Selected" }
];

export const STAGE_LABEL = Object.fromEntries([
    ...STAGES.map((s) => [s.value, s.label]),
    ["under_review", "Under review"],
    ["rejected", "Not selected"]
]);
