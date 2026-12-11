const path = require("path");
const PDFDocument = require("pdfkit");
const { richSegments, listItemSegments } = require("./resumeData");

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
const MARGIN_X = 36;
const MARGIN_TOP = 30;
const MARGIN_BOTTOM = 28;
const LINK_COLOR = "#1a3fbf";
const SCALES = [1, 0.97, 0.94, 0.91, 0.88, 0.85];
// "fi" and "fl" ligatures look nice but make copied text read "efcient", which confuses screening software
const NO_LIGATURES = { liga: false, clig: false, dlig: false };

// Characters the font lacks are swapped for close ones
const tidy = (s) => String(s || "").replace(/[●▪]/g, "•").replace(/ /g, " ");

function createRenderer(doc, scale) {
    const width = PAGE.width - MARGIN_X * 2;
    const size = { name: 24.9 * scale, section: 12 * scale, normal: 11 * scale, small: 10 * scale };
    const gap = (pt) => pt * scale;
    let y = MARGIN_TOP;

    const font = (bold, italic) => (bold ? (italic ? "boldItalic" : "bold") : (italic ? "italic" : "roman"));
    const lineHeight = (pt) => pt * 1.18;

    const ensure = (height) => {
        if (y + height > PAGE.height - MARGIN_BOTTOM) {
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

function draw(resume, scale) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            size: [PAGE.width, PAGE.height], margin: 0, bufferPages: true,
            info: { Title: `${resume.header.name || "Resume"} - Resume`, Author: resume.header.name || "", Creator: "NIT Agartala internship portal" },
        });
        Object.entries(FONTS).forEach(([name, file]) => doc.registerFont(name, file));
        const chunks = [];
        doc.on("data", (c) => chunks.push(c));
        doc.on("error", reject);
        const r = createRenderer(doc, scale);
        r.header(resume.header);
        resume.sections.forEach(r.section);
        const pages = doc.bufferedPageRange().count;
        doc.on("end", () => resolve({ buffer: Buffer.concat(chunks), pages, scale }));
        doc.end();
    });
}

// Shrinks the layout a little at a time to keep the resume on one page, like adjusting spacing in LaTeX
async function renderPdf(resume) {
    let result;
    for (const scale of SCALES) {
        result = await draw(resume, scale);
        if (result.pages === 1) return result;
    }
    return result;
}

module.exports = { renderPdf };
