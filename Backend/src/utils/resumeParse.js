const path = require("path");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

// Turns an existing resume (PDF, DOCX or TXT) into structured sections the student can edit.
// PDFs are read with text positions, so right-aligned dates, locations and links separate cleanly,
// and the real addresses behind "GitHub" / "LinkedIn" labels are kept.

const COL = "\t"; // column break inside a line
const BULLET_RE = /^\s*[•●▪◦‣∙·*–-]\s+/;
const BULLET_ONLY_RE = /^\s*[•●▪◦‣∙·*]\s*$/;
const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const DATE_RE = new RegExp(`(?:${MONTH}\\s*'?\\d{2,4}|\\b(?:19|20)\\d{2}\\b|present|current|ongoing)`, "i");
const LINK_WORDS = /^(github|git|code|repo|repository|live|live demo|demo|website|site|link|paper|report|video|certificate|linkedin|leetcode|portfolio|kaggle|codeforces|codechef|hackerrank)$/i;
const HEADING_WORDS = /^(professional summary|summary|objective|career objective|profile|about me|education|academic|academics|projects?|.*projects|experience|.*experience|internships?|work|employment|leadership|positions? of responsibility|por|skills|.*skills|technical skills|technical strengths|strengths|coursework|relevant coursework.*|achievements|.*achievements|awards.*|certifications?|extra.?curricular.*|activities|interests|hobbies|publications|languages|volunteering)$/i;

const SECTION_TYPES = [
    { type: "list", re: /coursework|interest|achievement|award|certific|strength|activit|hobb|language|publication/i },
    { type: "text", re: /summary|objective|profile|about/i },
    { type: "education", re: /education|academic/i },
    { type: "projects", re: /project/i },
    { type: "experience", re: /experience|internship|employment|work|leadership|responsibilit|position|volunteer/i },
    { type: "skills", re: /skill/i },
];

const clean = (s) => String(s || "").replace(/\s*•\s*/g, " • ").replace(/\s+/g, " ").trim();
const isDateLike = (s) => DATE_RE.test(s) && clean(s).length <= 40;

// ---------- reading the file into rows ----------

// pdf.js page renderer: groups text items into visual rows and marks wide gaps as column breaks
function makePageRenderer(collect) {
    return async function render(page) {
        const [annotations, content] = await Promise.all([
            page.getAnnotations(),
            page.getTextContent({ normalizeWhitespace: true }),
        ]);
        const links = annotations.filter((a) => a.url && a.rect).map((a) => ({ url: a.url, rect: a.rect }));
        const rows = [];
        for (const item of content.items) {
            if (!item.str || !item.str.trim()) continue;
            const [, , , d, x, y] = item.transform;
            let row = rows.find((r) => Math.abs(r.y - y) < 2.5);
            if (!row) rows.push((row = { y, items: [] }));
            row.items.push({ x, w: item.width, s: item.str, h: Math.abs(d) });
        }
        rows.sort((a, b) => b.y - a.y);
        for (const row of rows) {
            row.items.sort((a, b) => a.x - b.x);
            let text = "";
            let end = null;
            for (const it of row.items) {
                if (end !== null) {
                    const gap = it.x - end;
                    if (gap > 25) text += COL;
                    else if (gap > 1 && !/\s$/.test(text) && !/^\s/.test(it.s)) text += " ";
                }
                text += it.s;
                end = it.x + it.w;
            }
            const rowLinks = links
                .filter((l) => row.y >= Math.min(l.rect[1], l.rect[3]) - 3 && row.y <= Math.max(l.rect[1], l.rect[3]) + 3)
                .sort((a, b) => a.rect[0] - b.rect[0])
                .map((l) => l.url);
            collect.push({
                text,
                size: Math.max(...row.items.map((i) => i.h)),
                left: row.items[0].x,
                right: end,
                links: [...new Set(rowLinks)],
            });
        }
        return "";
    };
}

async function readRows(file) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (ext === ".pdf") {
        const rows = [];
        await pdfParse(file.buffer, { pagerender: makePageRenderer(rows) });
        return rows;
    }
    let text;
    if (ext === ".docx") text = (await mammoth.extractRawText({ buffer: file.buffer })).value || "";
    else if (ext === ".txt") text = file.buffer.toString("utf8");
    else {
        const err = new Error("Upload a PDF, Word (.docx) or text (.txt) resume");
        err.statusCode = 400;
        throw err;
    }
    // No positions here: two or more spaces or a tab count as a column break
    return text.split(/\r?\n/).filter((l) => l.trim()).map((l) => ({
        text: l.replace(/\t+| {3,}/g, COL), size: 0, left: 0, right: 0, links: [],
    }));
}

// ---------- structure ----------

const parts = (row) => row.text.split(COL).map(clean).filter(Boolean);

function mode(values) {
    const counts = new Map();
    values.forEach((v) => counts.set(v, (counts.get(v) || 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
}

function sectionTypeFor(title) {
    return SECTION_TYPES.find((s) => s.re.test(title))?.type || "list";
}

// Pairs label words ("GitHub | Live Demo") with the link addresses found on the same row
function labelLinks(labelText, urls, used) {
    const labels = labelText.split(/\s*[|,]\s*/).map(clean).filter(Boolean);
    const free = urls.filter((u) => !used.has(u) && !u.startsWith("mailto:") && !u.startsWith("tel:"));
    return labels.map((label, i) => {
        const url = free[i] || "";
        if (url) used.add(url);
        return { label, url };
    });
}

function parseHeader(rows, nameIndex, contactRows) {
    const header = { name: "", headline: "", phone: "", email: "", location: "", links: [] };
    header.name = clean(rows[nameIndex]?.text.replace(/\t/g, " "));
    const used = new Set();
    for (const row of contactRows) {
        const text = clean(row.text.replace(/\t/g, " | "));
        const looksContact = /@|\+?\d[\d\s-]{8,}|\||linkedin|github/i.test(text);
        if (!looksContact) {
            if (!header.headline) header.headline = text;
            continue;
        }
        const linkUrls = row.links;
        const pieces = text.split(/\s*\|\s*|\s{2,}|\s+[•·]\s+/).map(clean).filter(Boolean);
        for (const piece of pieces) {
            const email = piece.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/);
            if (email && !header.email) { header.email = email[0]; continue; }
            if (/^\+?[\d\s()-]{10,}$/.test(piece) && !header.phone) { header.phone = piece; continue; }
            if (LINK_WORDS.test(piece) || /^https?:\/\/|\.(com|in|io|dev|me)\b/i.test(piece)) {
                let url = /^https?:\/\//i.test(piece) ? piece : "";
                if (!url) {
                    const key = piece.toLowerCase().replace(/\s+/g, "");
                    url = linkUrls.find((u) => !used.has(u) && u.toLowerCase().includes(key)) ||
                        linkUrls.find((u) => !used.has(u) && !u.startsWith("mailto:")) || "";
                }
                if (url) used.add(url);
                header.links.push({ label: piece, url });
                continue;
            }
            if (!header.location) header.location = piece;
        }
    }
    return header;
}

// Education and experience: a line with dates is the second line of an entry, other lines start one
function parseDatedEntries(rows, type) {
    const entries = [];
    let current = null;
    let lastBullet = null;
    const maxRight = Math.max(...rows.map((r) => r.right || 0));
    rows.forEach((row) => {
        const text = clean(row.text.replace(/\t/g, " "));
        if (BULLET_RE.test(row.text) && current) {
            const bullet = clean(row.text.replace(BULLET_RE, "").replace(/\t/g, " "));
            current.bullets.push(bullet);
            lastBullet = row;
            return;
        }
        if (lastBullet && current && isContinuation(row, lastBullet, maxRight)) {
            current.bullets[current.bullets.length - 1] += ` ${text}`;
            lastBullet = row;
            return;
        }
        lastBullet = null;
        const cols = parts(row);
        const dateCol = cols.length > 1 ? cols.findIndex((c, i) => i > 0 && isDateLike(c)) : -1;
        if (dateCol > 0 && current && !current._second) {
            current._second = true;
            if (type === "education") current.degree = cols.slice(0, dateCol).join(" ");
            else current.role = cols.slice(0, dateCol).join(" ");
            current.dates = cols.slice(dateCol).join(" ");
            return;
        }
        current = type === "education"
            ? { institution: cols[0] || text, location: "", degree: "", score: "", dates: "", bullets: [] }
            : { org: cols[0] || text, location: "", role: "", dates: "", bullets: [] };
        if (cols.length > 1) {
            if (dateCol > 0) current.dates = cols.slice(dateCol).join(" ");
            else current.location = cols.slice(1).join(" ");
        }
        entries.push(current);
    });
    return entries.map((e) => {
        delete e._second;
        if (type === "education") {
            // "(CGPA: 8.1)", "— CGPA: 8.1/10", "(Percentage: 86.2%)" become the score
            const score = e.degree.match(/[(—–-]?\s*\(?((?:c?gpa|cpi|sgpa|percentage|score|marks)\s*[:\-–]?\s*[\d.]+\s*(?:\/\s*10|%)?)\)?/i);
            if (score) {
                e.score = clean(score[1]);
                e.degree = clean(e.degree.replace(score[0], "").replace(/[\s—–,-]+$/, ""));
            }
            const pct = !e.score && e.degree.match(/\(?([\d.]+\s*%)\)?\s*$/);
            if (pct) {
                e.score = pct[1];
                e.degree = clean(e.degree.replace(pct[0], "").replace(/[\s—–,-]+$/, ""));
            }
            delete e.bullets;
        }
        return e;
    });
}

// A wrapped line: the previous line ran to the right edge and this one is not a new item
function isContinuation(row, previous, maxRight) {
    if (BULLET_RE.test(row.text) || row.text.includes(COL)) return false;
    if (!previous.right || !maxRight) return /^[a-z(]/.test(row.text.trim());
    return previous.right > maxRight * 0.88 || /^[a-z(]/.test(row.text.trim());
}

function parseProjects(rows) {
    const entries = [];
    let current = null;
    let lastBullet = null;
    const maxRight = Math.max(...rows.map((r) => r.right || 0));
    rows.forEach((row) => {
        const text = clean(row.text.replace(/\t/g, " "));
        if (BULLET_RE.test(row.text) && current) {
            current.bullets.push(clean(row.text.replace(BULLET_RE, "").replace(/\t/g, " ")));
            lastBullet = row;
            return;
        }
        if (lastBullet && current && isContinuation(row, lastBullet, maxRight)) {
            current.bullets[current.bullets.length - 1] += ` ${text}`;
            lastBullet = row;
            return;
        }
        lastBullet = null;
        // A separate tech line right under the title, before any bullet
        if (current && !current.bullets.length && !current.tech && !row.text.includes(COL) && text.includes(",")) {
            current.tech = text;
            return;
        }
        const cols = parts(row);
        const used = new Set();
        let [left, ...rest] = cols;
        current = { name: left || text, tech: "", dates: "", links: [], bullets: [] };
        const pipe = left.split(/\s*\|\s*/);
        if (pipe.length > 1) {
            current.name = pipe[0];
            current.tech = pipe.slice(1).join(", ");
        }
        rest.forEach((col) => {
            const words = col.split(/\s*\|\s*/).map(clean).filter(Boolean);
            if (words.every((w) => LINK_WORDS.test(w))) current.links.push(...labelLinks(col, row.links, used));
            else if (isDateLike(col) && col.length < 30) current.dates = col;
            else current.tech = current.tech ? `${current.tech}, ${col}` : col;
        });
        entries.push(current);
    });
    return entries;
}

function parseSkills(rows) {
    const entries = [];
    rows.forEach((row) => {
        const text = clean(row.text.replace(BULLET_RE, "").replace(/\t/g, " "));
        const m = text.match(/^([^:]{2,45}):\s*(.+)$/);
        if (m) entries.push({ label: m[1].trim(), value: m[2].trim() });
        else if (entries.length && !BULLET_RE.test(row.text)) entries[entries.length - 1].value += ` ${text}`;
        else entries.push({ label: "", value: text });
    });
    return entries;
}

function parseList(rows) {
    const items = [];
    let last = null;
    const maxRight = Math.max(...rows.map((r) => r.right || 0));
    rows.forEach((row) => {
        const text = clean(row.text.replace(BULLET_RE, "").replace(/\t/g, " "));
        if (last && items.length && isContinuation(row, last, maxRight)) items[items.length - 1] += ` ${text}`;
        else items.push(text);
        last = row;
    });
    return items;
}

// Joins "•" rows that pdf.js returned on their own with the text that follows
function mergeLoneBullets(rows) {
    const out = [];
    for (let i = 0; i < rows.length; i++) {
        if (BULLET_ONLY_RE.test(rows[i].text) && rows[i + 1]) {
            out.push({ ...rows[i + 1], text: `• ${rows[i + 1].text}` });
            i++;
        } else out.push(rows[i]);
    }
    return out;
}

function structure(rawRows) {
    const rows = mergeLoneBullets(rawRows);
    if (!rows.length) return null;
    const sized = rows.some((r) => r.size > 0);
    const bodySize = sized ? mode(rows.map((r) => Math.round(r.size))) : 0;
    const nameIndex = sized
        ? rows.slice(0, 4).reduce((best, r, i, arr) => (r.size > arr[best].size ? i : best), 0)
        : 0;
    const nameSize = rows[nameIndex].size;

    const isHeading = (row, i) => {
        if (i <= nameIndex) return false;
        const text = clean(row.text.replace(/\t/g, " "));
        if (BULLET_RE.test(row.text) || text.length > 50 || /[.:]$/.test(text)) return false;
        if (sized) return row.size >= bodySize + 1.5 && row.size < nameSize - 1;
        return HEADING_WORDS.test(text) || (/^[A-Z][A-Z &/]+$/.test(text) && text.length < 40);
    };

    const headingIdx = rows.map((r, i) => (isHeading(r, i) ? i : -1)).filter((i) => i >= 0);
    const firstHeading = headingIdx[0] ?? rows.length;
    const header = parseHeader(rows, nameIndex, rows.slice(nameIndex + 1, firstHeading));

    const sections = headingIdx.map((start, k) => {
        const end = headingIdx[k + 1] ?? rows.length;
        const title = clean(rows[start].text.replace(/\t/g, " "));
        const body = rows.slice(start + 1, end);
        const type = sectionTypeFor(title);
        const section = { title, type };
        if (type === "text") section.text = clean(body.map((r) => r.text.replace(/\t/g, " ")).join(" "));
        else if (type === "education" || type === "experience") section.entries = parseDatedEntries(body, type);
        else if (type === "projects") section.entries = parseProjects(body);
        else if (type === "skills") section.entries = parseSkills(body);
        else {
            // One inline line such as "Power Systems • Machines • ..." reads better as text
            const single = body.length <= 2 && !body.some((r) => BULLET_RE.test(r.text));
            if (single) {
                section.type = "text";
                section.text = clean(body.map((r) => r.text.replace(/\t/g, " ")).join(" "));
            } else section.items = parseList(body);
        }
        return section;
    });
    return { header, sections };
}

async function parseResumeFile(file) {
    const rows = await readRows(file);
    const result = structure(rows);
    if (!result || (!result.header.name && !result.sections.length)) {
        const err = new Error("No readable text found. A scanned PDF cannot be read, so start from a blank resume.");
        err.statusCode = 422;
        throw err;
    }
    return result;
}

module.exports = { parseResumeFile, structure };
