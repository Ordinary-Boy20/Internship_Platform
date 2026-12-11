// Pulls interview questions out of a pasted interview experience (a senior's notes, a Reddit,
// GfG or LinkedIn write-up). Plain text rules, no AI: the student reviews every result before saving.
const { findJobTopics } = require("../config/jobTopics");
const { PREP_TOPICS_BY_TRACK } = require("../config/prepCatalog");

const MAX_QUESTIONS = 40;

const STARTERS = /^(tell me about|what|why|how|when|which|where|who|explain|describe|tell me|tell us|walk me through|difference between|what's|whats|define|derive|design|write|implement|find|compare|draw|calculate|give an example|list|name|can you|could you|do you|have you|are you|is it|state)\b/i;

const ROUND_LABEL = /^[a-z0-9 &/-]{0,30}\bround\s*\d*\s*[:-]\s*/i;
const SHORT_LABEL = /^(?:hr|tr|mr|technical|tech|managerial|core|coding|aptitude)\s*[:-]\s*/i;
const PREFIX = /^\s*(?:[-*•>·]+|\(?\d{1,2}[.)]|q\s*\d*\s*[:.)-]|question\s*\d*\s*[:.)-])\s*/i;
const LEAD_INS = [
    /^(?:then|next|after that|after this|finally|also|and|so|first|firstly|later)[,:]?\s+/i,
    /^(?:the\s+)?(?:interviewer|he|she|they|panel|hr|sir|ma'?am)\s+(?:also\s+)?(?:asked|asks)\s+(?:me\s+)?(?:about\s+|to\s+|that\s+|whether\s+)?/i,
    /^(?:i\s+was|we\s+were)\s+asked\s+(?:about\s+|to\s+)?/i,
    /^asked\s+(?:me\s+)?(?:about\s+|to\s+)?/i,
];

const HR_RULES = [
    { topic: "Career goals", re: /\b(five years|5 years|future plans?|career goals?|higher stud\w*|questions for us|any questions)\b/i },
    { topic: "Introduction", re: /\b(about yourself|introduce yourself|your background|your (final year |major |best )?project|walk me through your resume)\b/i },
    { topic: "Strengths and weaknesses", re: /\b(strengths?|weakness(es)?)\b/i },
    { topic: "Motivation", re: /\b(why (do you want|should we|this company|join|our company|core|not software|did you choose|tata|qualcomm|us|this role)|hire you|relocat\w*|bond|salary|night shifts?)\b/i },
    { topic: "Behavioural", re: /\b(a time (when|you)|situation where|conflict|failure|failed|team ?work|challenge|pressure|deadline|leader|disagree|mistake)\b/i },
];

function cleanLine(raw) {
    let line = raw.replace(PREFIX, "").replace(ROUND_LABEL, "").replace(SHORT_LABEL, "").trim();
    // "They asked about my final year project" becomes "Tell me about your final year project."
    const about = line.match(/\basked\s+(?:me\s+)?about\s+(.+)/i);
    if (about && !line.endsWith("?")) {
        line = `Tell me about ${about[1].replace(/\bmy\b/gi, "your").replace(/\bI\b/g, "you").replace(/\bme\b/gi, "you").replace(/[.!]+$/, "")}.`;
        return line;
    }
    LEAD_INS.forEach((re) => { line = line.replace(re, ""); });
    line = line.replace(/^["'“‘(]+|["'”’)]+$/g, "").trim();
    if (!line) return "";
    return line.charAt(0).toUpperCase() + line.slice(1);
}

function looksLikeQuestion(line) {
    if (line.length < 12 || line.length > 300) return false;
    if (line.endsWith("?")) return true;
    return STARTERS.test(line);
}

// Suggests a track and topic for one question. topic is null when nothing fits; the student picks.
function classify(text, fallbackTrack) {
    const hr = HR_RULES.find((r) => r.re.test(text));
    if (hr) return { track: "hr", topic: hr.topic };
    const [best] = findJobTopics(text);
    if (best) {
        const track = Object.keys(PREP_TOPICS_BY_TRACK).find((t) => PREP_TOPICS_BY_TRACK[t].includes(best.topic));
        return { track, topic: best.topic };
    }
    return { track: fallbackTrack, topic: null };
}

function extractQuestions(text, fallbackTrack = "core") {
    const pieces = String(text || "")
        .split(/\r?\n/)
        // Split sentences after ? always, and after . or ! when a new sentence starts with a capital letter
        .flatMap((line) => line.split(/(?<=\?)\s+|(?<=[.!])\s+(?=[A-Z])/));
    const seen = new Set();
    const questions = [];
    for (const piece of pieces) {
        const line = cleanLine(piece);
        if (!looksLikeQuestion(line)) continue;
        const key = line.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
        if (seen.has(key)) continue;
        seen.add(key);
        questions.push({ text: line.slice(0, 300), ...classify(line, fallbackTrack) });
        if (questions.length >= MAX_QUESTIONS) break;
    }
    return questions;
}

module.exports = { extractQuestions, classify };
