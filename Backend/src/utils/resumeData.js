// Shape and limits of a structured resume. Everything sent by the browser passes through
// sanitizeResume before it is saved or rendered, so the renderers can trust the data.

const SECTION_TYPES = ["text", "education", "experience", "projects", "skills", "list"];

const LIMITS = {
    sections: 12, education: 6, experience: 8, projects: 8, skills: 10, list: 12,
    bullets: 8, links: 6, projectLinks: 3,
};

const str = (value, max) => String(value ?? "").replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim().slice(0, max);

// Only web and mail addresses can become links in the PDF or LaTeX
function url(value) {
    const v = str(value, 300);
    if (!v) return "";
    if (/^mailto:[^\s@]+@[^\s@]+$/i.test(v)) return v;
    if (/^https?:\/\/[^\s]+$/i.test(v)) return v;
    if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)) return `https://${v}`;
    return "";
}

const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);
const links = (value, max) => list(value, max)
    .map((l) => ({ label: str(l?.label, 30), url: url(l?.url) }))
    .filter((l) => l.label || l.url)
    .map((l) => ({ ...l, label: l.label || "Link" }));
const bullets = (value) => list(value, LIMITS.bullets).map((b) => str(b, 400)).filter(Boolean);

const ENTRY = {
    education: (e) => ({
        institution: str(e?.institution, 120), location: str(e?.location, 60),
        degree: str(e?.degree, 160), score: str(e?.score, 40), dates: str(e?.dates, 40),
    }),
    experience: (e) => ({
        org: str(e?.org, 120), location: str(e?.location, 60), role: str(e?.role, 120),
        dates: str(e?.dates, 40), bullets: bullets(e?.bullets),
    }),
    projects: (e) => ({
        name: str(e?.name, 120), tech: str(e?.tech, 200), dates: str(e?.dates, 40),
        links: links(e?.links, LIMITS.projectLinks), bullets: bullets(e?.bullets),
    }),
    skills: (e) => ({ label: str(e?.label, 60), value: str(e?.value, 400) }),
};

const hasContent = (obj) => Object.values(obj).some((v) => (Array.isArray(v) ? v.length : Boolean(v)));

function sanitizeSection(section) {
    const type = SECTION_TYPES.includes(section?.type) ? section.type : "list";
    const out = { title: str(section?.title, 60) || "Section", type };
    if (type === "text") out.text = str(section?.text, 1500);
    else if (type === "list") out.items = list(section?.items, LIMITS.list).map((i) => str(i, 400)).filter(Boolean);
    else out.entries = list(section?.entries, LIMITS[type]).map(ENTRY[type]).filter(hasContent);
    return out;
}

function sanitizeResume(input = {}) {
    const h = input.header || {};
    return {
        title: str(input.title, 60) || "My resume",
        header: {
            name: str(h.name, 80), headline: str(h.headline, 160), phone: str(h.phone, 30),
            email: str(h.email, 100), location: str(h.location, 80), links: links(h.links, LIMITS.links),
        },
        sections: list(input.sections, LIMITS.sections).map(sanitizeSection),
    };
}

// "**word**" marks bold text inside bullets, summaries and lists
function richSegments(text) {
    return String(text || "").split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((part) => (
        /^\*\*[^*]+\*\*$/.test(part) ? { text: part.slice(2, -2), bold: true } : { text: part, bold: false }
    ));
}

// List items such as "Top 10 Finalist ... : details" show the part before the colon in bold
function listItemSegments(item) {
    if (item.includes("**")) return richSegments(item);
    const colon = item.indexOf(":");
    if (colon > 2 && colon <= 90) {
        return [{ text: item.slice(0, colon + 1), bold: true }, ...richSegments(item.slice(colon + 1))];
    }
    return richSegments(item);
}

// A section with nothing in it prints no heading (and would break the LaTeX list), so renderers skip it
function hasBody(section) {
    if (section.type === "text") return Boolean(section.text);
    if (section.type === "list") return section.items.length > 0;
    return section.entries.length > 0;
}

module.exports = { hasBody, sanitizeResume, richSegments, listItemSegments, SECTION_TYPES, LIMITS };
