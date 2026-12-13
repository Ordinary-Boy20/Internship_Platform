// Runs one SELECT against a throwaway in-memory database. It is a separate process so that a query
// that never ends can be killed without touching the server.
const { DatabaseSync } = require("node:sqlite");

const MAX_ROWS = 100;

function run({ setup, query }) {
    const db = new DatabaseSync(":memory:");
    db.function("regexp", (pattern, value) => (new RegExp(pattern, "i").test(String(value ?? "")) ? 1 : 0));
    db.exec(setup);
    db.exec("PRAGMA hard_heap_limit = 60000000; PRAGMA query_only = 1;");

    const statement = db.prepare(query);
    statement.setReturnArrays(true);
    const columns = statement.columns().map((c) => c.name);
    const rows = [];
    for (const row of statement.iterate()) {
        if (rows.length === MAX_ROWS) return { columns, rows, truncated: true };
        rows.push(row);
    }
    return { columns, rows, truncated: false };
}

let input = "";
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
    let result;
    try {
        result = run(JSON.parse(input));
    } catch (err) {
        result = { error: err.message };
    }
    process.stdout.write(JSON.stringify(result, (key, value) => (typeof value === "bigint" ? Number(value) : value)));
});
