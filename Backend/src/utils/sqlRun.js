const path = require("path");
const { execFile } = require("child_process");

const CHILD = path.join(__dirname, "sqlChild.js");
const TIMEOUT_MS = 4000;

// Returns { columns, rows, truncated } or { error }
function runSql(setup, query) {
    const text = String(query || "").trim();
    const bare = text.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (!/^(select|with)\b/i.test(bare)) return Promise.resolve({ error: "Write a query that starts with SELECT." });
    if (text.length > 4000) return Promise.resolve({ error: "That query is too long." });

    return new Promise((resolve) => {
        const child = execFile(process.execPath, ["--no-warnings", CHILD], { timeout: TIMEOUT_MS, maxBuffer: 1_000_000, env: {} },
            (err, stdout) => {
                if (err) return resolve({ error: "The query took too long or returned too much data." });
                try {
                    return resolve(JSON.parse(stdout));
                } catch {
                    return resolve({ error: "Could not run the query." });
                }
            });
        child.stdin.end(JSON.stringify({ setup, query: text }));
    });
}

const cell = (v) => (v === null ? "∅" : typeof v === "number" ? String(Math.round(v * 10000) / 10000) : String(v));

// Column names are not compared, so a different alias is still accepted
function sameResult(got, expected, ordered) {
    if (got.truncated || got.columns.length !== expected.columns.length) return false;
    const rows = (r) => {
        const out = r.rows.map((row) => JSON.stringify(row.map(cell)));
        return ordered ? out : out.sort();
    };
    return JSON.stringify(rows(got)) === JSON.stringify(rows(expected));
}

module.exports = { runSql, sameResult };
