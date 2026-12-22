// How ready a student is for one company's prep pack, from their answers in the tracks.
// `stats` maps "track:module" to { name, total, tried, correct } (from the tracks overview).
function readiness(pack, stats) {
    const modules = (pack || []).map((m) => {
        const s = stats[`${m.track}:${m.module}`] || { name: m.module, total: 0, tried: 0, correct: 0 };
        const total = s.total || 0;
        const correct = Math.min(s.correct || 0, total);
        return { track: m.track, module: m.module, name: s.name || m.module, why: m.why, total, tried: s.tried || 0, correct, pct: total > 0 ? Math.round((correct / total) * 100) : null };
    });
    const scored = modules.filter((m) => m.pct !== null);
    // The average of the modules that have questions; a module counts as 0% until the student answers something right
    const percent = scored.length ? Math.round(scored.reduce((n, m) => n + m.pct, 0) / scored.length) : null;
    return { modules, percent };
}

module.exports = { readiness };
