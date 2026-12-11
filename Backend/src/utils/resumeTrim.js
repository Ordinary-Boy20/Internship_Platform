// Decides what to leave out when a resume cannot fit on one page even at the smallest readable size.
// Each call removes one piece and returns the shortened resume plus a plain-words note.
// Order, least important first:
//   1. extra points (beyond 2) in projects and experience, longest entries first
//   2. coursework, interests and similar filler sections
//   3. extra list items (beyond 2), such as achievements
//   4. second points down to 1 per entry
//   5. whole entries from the end of Projects/Experience (always keeping at least one project)
//   6. last resort: skills rows, then any remaining item from the end
// A caller can pass `relevance` (higher = more important, keyed by "section:entry:bullet" paths) so
// job-specific resumes drop what matters least to that job first.

const FILLER_TITLE = /coursework|interest|hobb|activit|language|reference/i;

const clone = (resume) => structuredClone(resume);
const cut = (resume, note) => ({ resume, note });
const bulletsOf = (section) => (section.entries || []).map((e) => e.bullets?.length || 0);

// Lower score = removed earlier. Falls back to position (later is cheaper) when no relevance is given.
function score(relevance, key, fallback) {
    return relevance && key in relevance ? relevance[key] : fallback;
}

function trimOne(resume, relevance) {
    const r = clone(resume);
    const bulletSections = r.sections.map((s, i) => ({ s, i })).filter(({ s }) => s.type === "projects" || s.type === "experience");

    // Removes one bullet beyond `keep` from the entry with the most bullets (later entries first on ties)
    const trimBullets = (keep) => {
        let best = null;
        bulletSections.forEach(({ s, i }) => s.entries.forEach((e, j) => {
            const n = e.bullets.length;
            if (n <= keep) return;
            const lastKey = `${i}:${j}:${n - 1}`;
            const rank = score(relevance, lastKey, 1000 - (i * 50 + j)) + 0.001 * -n;
            if (!best || rank < best.rank) best = { i, j, n, rank, e };
        }));
        if (!best) return null;
        const removed = best.e.bullets.pop();
        const label = best.e.name || best.e.org || "an entry";
        return cut(r, `Removed a point from "${label}": ${removed.slice(0, 60)}${removed.length > 60 ? "..." : ""}`);
    };

    // 1. extra points beyond 2
    let step = trimBullets(2);
    if (step) return step;

    // 2. filler sections (coursework, interests...)
    const filler = r.sections.findIndex((s) => FILLER_TITLE.test(s.title) && s.type !== "projects" && s.type !== "experience");
    if (filler >= 0) {
        const [gone] = r.sections.splice(filler, 1);
        return cut(r, `Left out the "${gone.title}" section`);
    }

    // 3. list items beyond 2
    const lists = r.sections.map((s, i) => ({ s, i })).filter(({ s }) => s.type === "list" && s.items.length > 2);
    if (lists.length) {
        const { s } = lists.sort((a, b) => b.s.items.length - a.s.items.length)[0];
        const removed = s.items.pop();
        return cut(r, `Removed from "${s.title}": ${removed.slice(0, 60)}${removed.length > 60 ? "..." : ""}`);
    }

    // 4. second points down to one per entry
    step = trimBullets(1);
    if (step) return step;

    // 5. whole entries from the end (keep one project)
    for (let k = bulletSections.length - 1; k >= 0; k--) {
        const { s } = bulletSections[k];
        const keepAtLeast = s.type === "projects" ? 1 : 0;
        if (s.entries.length > keepAtLeast) {
            const gone = s.entries.pop();
            if (!s.entries.length) r.sections.splice(r.sections.indexOf(s), 1);
            return cut(r, `Left out ${s.type === "projects" ? "project" : "entry"} "${gone.name || gone.org || "untitled"}"`);
        }
    }

    // 6. last resort
    const lastList = [...r.sections].reverse().find((s) => s.type === "list" && s.items.length);
    if (lastList) { return cut(r, `Removed from "${lastList.title}": ${lastList.items.pop().slice(0, 60)}`); }
    const skills = r.sections.find((s) => s.type === "skills" && s.entries.length > 1);
    if (skills) { const g = skills.entries.pop(); return cut(r, `Left out skills row "${g.label || g.value.slice(0, 30)}"`); }
    for (let i = r.sections.length - 1; i >= 0; i--) {
        const s = r.sections[i];
        if (s.type === "text") { if (s.text.length > 0) { const g = s.text.slice(0, 40); s.text = ""; r.sections.splice(i, 1); return cut(r, `Left out the "${s.title}" section (${g}...)`); } }
        else if (s.entries?.length) { const g = s.entries.pop(); if (!s.entries.length) r.sections.splice(i, 1); return cut(r, `Left out "${g.name || g.org || g.institution || g.label || "an entry"}"`); }
        else if (s.items?.length) { s.items.pop(); if (!s.items.length) r.sections.splice(i, 1); return cut(r, `Left out an item from "${s.title}"`); }
        else { r.sections.splice(i, 1); return cut(r, `Left out the empty "${s.title}" section`); }
    }
    return null;
}

module.exports = { trimOne };
