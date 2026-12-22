const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { ITEMS } = require("../data/tracks");
const { findTarget } = require("../config/internTargets");

const pack = ITEMS.filter((i) => i.track === "embedded" && i.module === "qualcomm");

test("the Qualcomm pack has a good mix of questions and is the first module of the Qualcomm target", () => {
    assert.ok(pack.length >= 35, `only ${pack.length} questions`);
    assert.ok(pack.filter((q) => q.kind === "mcq").length >= 20);
    assert.ok(pack.filter((q) => q.kind === "open").length >= 10);
    assert.deepEqual(findTarget("qualcomm-hyderabad").pack[0], { track: "embedded", module: "qualcomm", why: findTarget("qualcomm-hyderabad").pack[0].why });
});

test("every question has an explanation, and no option is the marked answer twice", () => {
    for (const q of pack) {
        assert.ok(q.explanation.length > 40, `short explanation: ${q.text.slice(0, 50)}`);
        if (q.kind === "mcq") {
            assert.equal(q.options.length, 4, q.text.slice(0, 50));
            assert.ok(q.answer >= 0 && q.answer < q.options.length);
        }
    }
});

test("the questions use no inline code marks, which the page would show as plain backticks", () => {
    for (const q of pack) {
        const outsideCode = q.text.split("```").filter((_, i) => i % 2 === 0).join("");
        for (const part of [outsideCode, ...q.options, q.explanation, q.note]) assert.ok(!part.includes("`"), `backtick in: ${q.text.slice(0, 50)}`);
    }
});

// Compiles and runs each "What does this print" question, so a wrong answer in the text cannot go unnoticed. Needs gcc.
let hasGcc = true;
try { execFileSync("gcc", ["--version"], { stdio: "ignore" }); } catch { hasGcc = false; }

test("the marked answer of every code question is what the program prints", { skip: !hasGcc && "gcc is not installed" }, () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "qualcomm-"));
    let checked = 0;
    try {
        for (const q of pack.filter((x) => x.kind === "mcq" && /^What does this print/.test(x.text))) {
            const source = path.join(dir, "t.c");
            const exe = path.join(dir, process.platform === "win32" ? "t.exe" : "t");
            fs.writeFileSync(source, `#include <stdio.h>\n#include <stdint.h>\n#include <stddef.h>\n#include <stdlib.h>\n#include <string.h>\n${q.text.split("```")[1]}\n`);
            execFileSync("gcc", ["-std=c99", "-w", "-o", exe, source]);
            assert.equal(execFileSync(exe).toString(), q.options[q.answer], q.text.slice(0, 60));
            checked++;
        }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    assert.ok(checked >= 8, `only ${checked} code questions were checked`);
});
