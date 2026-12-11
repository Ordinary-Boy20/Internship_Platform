const path = require("path");
const PDFDocument = require("pdfkit");
const { richSegments, listItemSegments, hasBody } = require("./resumeData");
const { trimOne } = require("./resumeTrim");

// Draws the resume as a PDF that matches the LaTeX template's layout, using the same Computer Modern
// font family, so students get a download without needing LaTeX installed. Text stays selectable,
// which screening software (ATS) needs.

const FONT_DIR = path.join(__dirname, "../../assets/fonts");
const FONTS = {
    roman: path.join(FONT_DIR, "cmu-serif-500-roman.ttf"),
    italic: path.join(FONT_DIR, "cmu-serif-500-italic.ttf"),
    bold: path.join(FONT_DIR, "cmu-serif-700-roman.ttf"),
    boldItalic: path.join(FONT_DIR, "cmu-serif-700-italic.ttf"),
};
const PAGE = { width: 612, height: 792 }; // US Letter, as in the template
const DEFAULT_LAYOUT = { x: 36, top: 30, bottom: 28 };
const LINK_COLOR = "#1a3fbf";
const SCALES = [1, 0.97, 0.94, 0.91, 0.88, 0.85];
// "fi" and "fl" ligatures look nice but make copied text read "efcient", which confuses screening software
const NO_LIGATURES = { liga: false, clig: false, dlig: false };

// Characters the font lacks are swapped for close ones
const tidy = (s) => String(s || "").replace(/[●▪]/g, "•").replace(/ /g, " ");

function createRenderer(doc, scale, reserve = 0, layout = {}) {
    const MARGIN_X = layout.x ?? DEFAULT_LAYOUT.x;
    const MARGIN_TOP = layout.top ?? DEFAULT_LAYOUT.top;
    const MARGIN_BOTTOM = layout.bottom ?? DEFAULT_LAYOUT.bottom;
    const width = PAGE.width - MARGIN_X * 2;
    const size = { name: 24.9 * scale, section: 12 * scale, normal: 11 * scale, small: 10 * scale };
    const gap = (pt) => pt * scale;
    let y = MARGIN_TOP;

    const font = (bold, italic) => (bold ? (italic ? "boldItalic" : "bold") : (italic ? "italic" : "roman"));
    const lineHeight = (pt) => pt * 1.18;

    const ensure = (height) => {
        if (y + height > PAGE.height - MARGIN_BOTTOM - reserve) {
            doc.addPage({ size: [PAGE.width, PAGE.height], margin: 0 });
            y = MARGIN_TOP;
        }
    };

    // One line of runs with no wrapping; returns its width. Runs may carry a link.
    const runWidth = (runs, pt) => runs.reduce((w, r) => w + doc.font(font(r.bold, r.italic)).fontSize(pt).widthOfString(tidy(r.text), { features: NO_LIGATURES }), 0);
    const drawRuns = (runs, x, top, pt) => {
        let cx = x;
        runs.forEach((r) => {
            const text = tidy(r.text);
            doc.font(font(r.bold, r.italic)).fontSize(pt).fillColor(r.url ? LINK_COLOR : "black");
            doc.text(text, cx, top, { lineBreak: false, features: NO_LIGATURES });
            const w = doc.widthOfString(text, { features: NO_LIGATURES });
            if (r.url) doc.link(cx, top, w, pt, r.url);
            cx += w;
        });
        doc.fillColor("black");
    };

    // Wrapped paragraph of bold/normal segments
    const paragraph = (segments, x, pt, w = width - (x - MARGIN_X)) => {
        const plain = segments.map((s) => tidy(s.text)).join("");
        doc.font("roman").fontSize(pt);
        const height = doc.heightOfString(plain, { width: w, lineGap: gap(0.6) });
        ensure(height);
        segments.forEach((s, i) => {
            doc.font(font(s.bold)).fontSize(pt);
            const opts = { width: w, lineGap: gap(0.6), continued: i < segments.length - 1, features: NO_LIGATURES };
            if (i === 0) doc.text(tidy(s.text), x, y, opts);
            else doc.text(tidy(s.text), opts);
        });
        // pdfkit moves doc.y below what it actually drew, which is exact even when bold text wraps differently
        y = Math.max(doc.y, y + lineHeight(pt));
    };

    const bulletList = (bullets, x, segmenter = richSegments) => {
        bullets.forEach((b) => {
            const pt = size.small;
            ensure(lineHeight(pt));
            doc.font("roman").fontSize(pt).text("•", x, y, { lineBreak: false });
            paragraph(segmenter(b), x + gap(9), pt);
            y += gap(0.8);
        });
    };

    // Left and right content on one line; the left side wraps if it is too long
    const splitLine = (leftRuns, rightRuns, x, pt) => {
        const rightW = runWidth(rightRuns, pt);
        const leftMax = width - (x - MARGIN_X) - rightW - gap(10);
        const leftPlain = leftRuns.map((r) => tidy(r.text)).join("");
        doc.font(font(leftRuns[0]?.bold, leftRuns[0]?.italic)).fontSize(pt);
        const fits = runWidth(leftRuns, pt) <= leftMax;
        const height = fits ? lineHeight(pt) : doc.heightOfString(leftPlain, { width: leftMax });
        ensure(height);
        if (fits) drawRuns(leftRuns, x, y, pt);
        else doc.text(leftPlain, x, y, { width: leftMax, features: NO_LIGATURES });
        drawRuns(rightRuns, MARGIN_X + width - rightW, y, pt);
        y += height;
    };

    const header = (h) => {
        doc.font("bold").fontSize(size.name);
        const nameW = doc.widthOfString(tidy(h.name || "Your Name"), { features: NO_LIGATURES });
        doc.text(tidy(h.name || "Your Name"), (PAGE.width - nameW) / 2, y, { lineBreak: false, features: NO_LIGATURES });
        y += size.name * 1.08;
        if (h.headline) {
            const runs = [{ text: h.headline }];
            drawRuns(runs, (PAGE.width - runWidth(runs, size.small)) / 2, y, size.small);
            y += lineHeight(size.small);
        }
        const runs = [];
        const push = (r) => { if (runs.length) runs.push({ text: " | " }); runs.push(r); };
        if (h.phone) push({ text: h.phone });
        if (h.email) push({ text: h.email, url: `mailto:${h.email}` });
        h.links.forEach((l) => push({ text: l.label, url: l.url }));
        if (h.location) push({ text: h.location });
        if (runs.length) {
            drawRuns(runs, (PAGE.width - runWidth(runs, size.small)) / 2, y, size.small);
            y += lineHeight(size.small);
        }
    };

    const sectionTitle = (title) => {
        y += gap(7);
        ensure(size.section + gap(30));
        doc.font("roman").fontSize(size.section).fillColor("black").text(tidy(title), MARGIN_X, y, { lineBreak: false });
        y += size.section * 1.12;
        doc.moveTo(MARGIN_X, y).lineTo(MARGIN_X + width, y).lineWidth(0.4).stroke();
        y += gap(4);
    };

    const indent = MARGIN_X + gap(10.8);
    const bulletX = indent + gap(4);

    const section = (s) => {
        sectionTitle(s.title);
        if (s.type === "text") {
            paragraph(richSegments(s.text), MARGIN_X, size.small);
            return;
        }
        if (s.type === "list") {
            bulletList(s.items, MARGIN_X + gap(4), listItemSegments);
            return;
        }
        if (s.type === "skills") {
            s.entries.forEach((e) => {
                const segments = e.label ? [{ text: `${e.label}: `, bold: true }, ...richSegments(e.value)] : richSegments(e.value);
                paragraph(segments, indent, size.small);
            });
            return;
        }
        s.entries.forEach((e, i) => {
            if (i > 0) y += gap(3);
            if (s.type === "education" || s.type === "experience") {
                const first = s.type === "education" ? e.institution : e.org;
                const second = s.type === "education" ? [e.degree, e.score && `(${e.score})`].filter(Boolean).join(" ") : e.role;
                ensure(lineHeight(size.normal) + lineHeight(size.small));
                splitLine([{ text: first, bold: true }], e.location ? [{ text: e.location }] : [], indent, size.normal);
                if (second || e.dates) {
                    splitLine([{ text: second || " ", italic: true }], e.dates ? [{ text: e.dates, italic: true }] : [], indent, size.small);
                }
                if (e.bullets?.length) {
                    y += gap(1);
                    bulletList(e.bullets, bulletX);
                }
                return;
            }
            // project
            const left = [{ text: e.name, bold: true }];
            if (e.tech) left.push({ text: " | " }, { text: e.tech, italic: true });
            const right = [];
            e.links.forEach((l) => { if (right.length) right.push({ text: " | " }); right.push({ text: l.label, url: l.url, italic: true }); });
            if (e.dates) { if (right.length) right.push({ text: " | " }); right.push({ text: e.dates, italic: true }); }
            ensure(lineHeight(size.small) * 2);
            splitLine(left, right, indent, size.small);
            if (e.bullets.length) {
                y += gap(1);
                bulletList(e.bullets, bulletX);
            }
        });
    };

    return { header, section };
}

function draw(resume, scale, reserve = 0, layout = {}) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: [PAGE.width, PAGE.height], margin: 0, bufferPages: true,
            info: { Title: `${resume.header.name || "Resume"} - Resume`, Author: resume.header.name || "", Creator: "NIT Agartala internship portal" },
        });
        Object.entries(FONTS).forEach(([name, file]) => doc.registerFont(name, file));
        const chunks = [];
        doc.on("data", (c) => chunks.push(c));
        doc.on("error", reject);
        const r = createRenderer(doc, scale, reserve, layout);
        r.header(resume.header);
        resume.sections.filter(hasBody).forEach(r.section);
        const pages = doc.bufferedPageRange().count;
        doc.on("end", () => resolve({ buffer: Buffer.concat(chunks), pages, scale }));
        doc.end();
    });
}

// Fits the resume on exactly one page, always:
//  1. shrink spacing and type a little at a time (down to a still-readable size)
//  2. if it still does not fit, leave out the least important content, one piece at a time
// The student's saved resume is never changed; the caller gets a list of what was left out.
// `scales` and `reserve` let the LaTeX output ask for a safer fit (real LaTeX lays text out slightly differently).
async function fitToOnePage(resume, { tiers = SCALES.map((scale) => ({ scale })), reserve = 0 } = {}) {
    let result;
    for (const tier of tiers) {
        result = await draw(resume, tier.scale, reserve, tier.layout);
        if (result.pages === 1) return { ...result, tier, resume, trimmed: [] };
    }
    // Plan every possible cut first (cheap), then binary-search how many are needed (a few draws, not dozens)
    const last = tiers[tiers.length - 1];
    const states = [resume];
    const notes = [];
    for (let current = resume; states.length < 400;) {
        const cut = trimOne(current);
        if (!cut) break;
        current = cut.resume;
        states.push(current);
        notes.push(cut.note);
    }
    let lo = 1; // states[0] is known not to fit
    let hi = states.length - 1;
    let best = null;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const attempt = await draw(states[mid], last.scale, reserve, last.layout);
        if (attempt.pages === 1) { best = { attempt, mid }; hi = mid - 1; } else lo = mid + 1;
    }
    if (best) return { ...best.attempt, tier: last, resume: states[best.mid], trimmed: notes.slice(0, best.mid) };
    // Nothing fits (only possible if even an empty resume overflows); keep the smallest attempt
    return { ...result, tier: last, resume: states[states.length - 1], trimmed: notes };
}

async function renderPdf(resume) {
    const fit = await fitToOnePage(resume);
    return { buffer: fit.buffer, pages: fit.pages, scale: fit.scale, trimmed: fit.trimmed };
}

module.exports = { renderPdf, fitToOnePage, SCALES };
