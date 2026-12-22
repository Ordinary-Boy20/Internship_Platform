// Finds public posts about interviewing at a company. Sources, all through official APIs:
//   Groq's built-in web search (needs GROQ_API_KEY), and optionally Reddit (REDDIT_CLIENT_ID and
//   REDDIT_CLIENT_SECRET) and Brave web search (BRAVE_SEARCH_API_KEY).
// LinkedIn is not used: it has no public API for this and scraping it breaks its terms.
// Only the company name is ever sent out. Nothing about the student leaves the server.
const ai = require("./ai.service");
const REDDIT_AGENT = process.env.REDDIT_USER_AGENT || "internship-portal/1.0 (placement preparation)";
const SUBREDDITS = (process.env.REDDIT_SUBREDDITS
    || "developersIndia+cscareerquestionsIndia+cscareerquestions+ElectricalEngineering+embedded+dataanalysis+datascience+jobs").trim();
const TIMEOUT_MS = 15000;
const MAX_REDDIT_POSTS = 8;
const MAX_WEB_RESULTS = 8;
const MAX_TEXT = 3500;
// Groq's free plan allows few tokens a minute, so the pages it finds are kept short
const MAX_GROQ_PAGES = 4;
const MAX_GROQ_TEXT = 3000;
// Sites whose terms do not allow collecting their pages this way, and Reddit again (already covered above)
const BLOCKED_HOSTS = ["linkedin.com", "reddit.com", "glassdoor.com", "glassdoor.co.in", "ambitionbox.com", "facebook.com", "instagram.com"];

const hasReddit = () => Boolean(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET);
const hasWeb = () => Boolean(process.env.BRAVE_SEARCH_API_KEY);
const hasGroq = () => Boolean(process.env.GROQ_API_KEY);

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// The company name as a whole word, so "Arm" does not match "alarm"
const mentions = (text, company) => new RegExp(`(?<![a-z0-9])${escapeRegex(company)}(?![a-z0-9])`, "i").test(text);

const clean = (text) => String(text || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const get = (url, headers) => fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });

let token = { value: "", until: 0 };

async function redditToken() {
    if (token.value && Date.now() < token.until) return token.value;
    const basic = Buffer.from(`${process.env.REDDIT_CLIENT_ID}:${process.env.REDDIT_CLIENT_SECRET}`).toString("base64");
    const response = await fetch("https://www.reddit.com/api/v1/access_token", {
        method: "POST",
        headers: { authorization: `Basic ${basic}`, "content-type": "application/x-www-form-urlencoded", "user-agent": REDDIT_AGENT },
        body: "grant_type=client_credentials",
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Reddit sign-in failed (${response.status})`);
    const data = await response.json();
    if (!data.access_token) throw new Error("Reddit did not give a token");
    token = { value: data.access_token, until: Date.now() + Math.max(60, (data.expires_in || 3600) - 60) * 1000 };
    return token.value;
}

async function redditGet(path, params) {
    const url = `https://oauth.reddit.com${path}?${new URLSearchParams({ raw_json: "1", ...params })}`;
    const response = await get(url, { authorization: `bearer ${await redditToken()}`, "user-agent": REDDIT_AGENT });
    if (!response.ok) throw new Error(`Reddit answered ${response.status}`);
    return response.json();
}

async function topComments(postId) {
    try {
        const data = await redditGet(`/comments/${postId}`, { limit: "6", depth: "1", sort: "top" });
        return (data?.[1]?.data?.children || [])
            .filter((c) => c.kind === "t1" && c.data?.body && !["[removed]", "[deleted]"].includes(c.data.body))
            .slice(0, 3)
            .map((c) => clean(c.data.body).slice(0, 400));
    } catch (err) {
        return [];
    }
}

// Posts that name the company and are long enough to hold something useful, with their best replies
async function searchReddit(company) {
    const seen = new Map();
    for (const query of [`"${company}" interview`, `"${company}" interview experience OR "online assessment" OR "technical round"`]) {
        const data = await redditGet(`/r/${SUBREDDITS}/search`, { q: query, restrict_sr: "1", sort: "relevance", t: "all", limit: "25", type: "link" });
        for (const child of data?.data?.children || []) {
            const post = child.data;
            if (!post || post.over_18 || seen.has(post.id)) continue;
            const body = clean(post.selftext);
            if (["[removed]", "[deleted]"].includes(post.selftext) || body.length < 150) continue;
            if (!mentions(`${post.title} ${body}`, company)) continue;
            seen.set(post.id, { post, body });
        }
    }
    const best = [...seen.values()].sort((a, b) => (b.post.score || 0) - (a.post.score || 0)).slice(0, MAX_REDDIT_POSTS);
    const comments = await Promise.all(best.slice(0, 4).map(({ post }) => topComments(post.id)));
    return best.map(({ post, body }, i) => ({
        type: "reddit",
        site: `r/${post.subreddit}`,
        title: clean(post.title).slice(0, 160),
        url: `https://www.reddit.com${post.permalink}`,
        date: post.created_utc ? new Date(post.created_utc * 1000).toISOString().slice(0, 10) : "",
        text: [clean(post.title), body, ...(comments[i] || []).map((c) => `Reply: ${c}`)].join("\n").slice(0, MAX_TEXT),
    }));
}

const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch (err) { return ""; } };

const isBlocked = (host) => BLOCKED_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));

// The paragraphs of a page that talk about questions, rounds or skills, so the AI reads less filler
function relevant(lines) {
    const paragraphs = lines.join("\n").split(/\n\s*\n/).map((p) => clean(p.replace(/【[^†】]*†([^†】]*)(†[^】]*)?】/g, "$1")));
    return paragraphs.filter((p) => /\?|\b(ask|asked|questions?|round|interview|skills?|test|assessment)\b/i.test(p)).join("\n").slice(0, MAX_GROQ_TEXT);
}

// One opened page as the search tool prints it: numbered lines, with the address after "URL:"
function parsePage(output) {
    const lines = String(output || "").split("\n").map((l) => l.replace(/^L\d+: ?/, ""));
    const at = lines.findIndex((l) => l.trim() === "URL:");
    if (at < 0) return null;
    const url = (lines[at + 1] || "").trim();
    const rest = lines.slice(at + 2);
    const end = rest.findIndex((l) => !l.trim());
    return { url, title: clean(rest.slice(0, end < 0 ? 1 : end).join(" ")).replace(/\\/g, ""), lines: rest };
}

// Web search run by Groq. Only pages it opened are used, and never ones from the blocked sites.
async function searchGroq(company, role = "") {
    const tools = await ai.groqWebSearch(
        `Find candidates' interview experiences and interview questions for the company "${company}" (${role ? `the role "${role}", ` : ""}graduate and fresher hiring, India if relevant). `
        + `Open up to 4 of the most useful pages. Do not open pages on ${BLOCKED_HOSTS.join(", ")}. Then reply with one word: done.`);
    const out = new Map();
    for (const tool of tools) {
        if (tool.name !== "browser.open") continue;
        const page = parsePage(tool.output);
        if (!page || !page.url.startsWith("https://") || out.has(page.url)) continue;
        const host = hostOf(page.url);
        if (!host || isBlocked(host)) continue;
        const text = relevant(page.lines);
        if (text.length < 80 || !mentions(`${page.title} ${text}`, company)) continue;
        out.set(page.url, { type: "web", site: host, title: (page.title || host).slice(0, 160), url: page.url, date: "", text });
    }
    return [...out.values()].slice(0, MAX_GROQ_PAGES);
}

// Search results from public pages. Only the title and the snippet the search engine shows are used, not the page itself.
async function searchWeb(company, role = "") {
    const params = new URLSearchParams({ q: `"${company}" ${role} interview questions experience`, count: "20", safesearch: "moderate" });
    const response = await get(`https://api.search.brave.com/res/v1/web/search?${params}`, {
        accept: "application/json", "x-subscription-token": process.env.BRAVE_SEARCH_API_KEY,
    });
    if (!response.ok) throw new Error(`Web search answered ${response.status}`);
    const data = await response.json();
    const out = [];
    for (const r of data?.web?.results || []) {
        const host = hostOf(r.url);
        if (!r.url?.startsWith("https://") || !host || isBlocked(host)) continue;
        const text = [clean(r.title), clean(r.description), ...(r.extra_snippets || []).map(clean)].filter(Boolean).join("\n");
        if (text.length < 80 || !mentions(text, company)) continue;
        out.push({ type: "web", site: host, title: clean(r.title).slice(0, 160), url: r.url, date: String(r.page_age || "").slice(0, 10), text: text.slice(0, MAX_TEXT) });
        if (out.length >= MAX_WEB_RESULTS) break;
    }
    return out;
}

module.exports = { hasReddit, hasWeb, hasGroq, searchGroq, searchReddit, searchWeb, mentions };
