const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { ITEMS } = require("../data/tracks");
const { findTarget, TARGETS } = require("../config/internTargets");

// One company prep pack = one module of the embedded track, and it must be the first item of that company's pack
const PACKS = [
    { module: "qualcomm", target: "qualcomm-hyderabad", questions: 35, open: 10, codeChecks: 8 },
    { module: "honeywell", target: "honeywell-hyderabad", questions: 35, open: 10, codeChecks: 8 },
    { module: "nxp", target: "nxp-hyderabad", questions: 25, open: 6, codeChecks: 5 },
    { module: "bosch", target: "bosch-hyderabad", questions: 24, open: 6, codeChecks: 0 },
    { module: "synopsys", target: "synopsys-hyderabad", questions: 22, open: 5, codeChecks: 2 },
    { module: "startups", target: "constelli-hyderabad", questions: 20, open: 5, codeChecks: 4 },
    { module: "govlabs", target: "drdo-dlrl-hyderabad", questions: 22, open: 5, codeChecks: 0 },
];
const itemsOf = (module) => ITEMS.filter((i) => i.track === "embedded" && i.module === module);

let hasGcc = true;
let hasGpp = true;
try { execFileSync("gcc", ["--version"], { stdio: "ignore" }); } catch { hasGcc = false; }
try { execFileSync("g++", ["--version"], { stdio: "ignore" }); } catch { hasGpp = false; }

for (const p of PACKS) {
    const pack = itemsOf(p.module);

    test(`${p.module}: a good mix of questions, and the first module of its company card`, () => {
        assert.ok(pack.length >= p.questions, `only ${pack.length} questions`);
        assert.ok(pack.filter((q) => q.kind === "mcq").length >= 15);
        assert.ok(pack.filter((q) => q.kind === "open").length >= p.open);
        const first = findTarget(p.target).pack[0];
        assert.equal(first.module, p.module);
        assert.equal(first.track, "embedded");
    });

    test(`${p.module}: every question has an explanation and four options with one marked`, () => {
        for (const q of pack) {
            assert.ok(q.explanation.length > 40, `short explanation: ${q.text.slice(0, 50)}`);
            if (q.kind === "mcq") {
                assert.equal(q.options.length, 4, q.text.slice(0, 50));
                assert.ok(q.answer >= 0 && q.answer < q.options.length);
            }
        }
    });

    test(`${p.module}: no inline code marks, which the page would show as plain backticks`, () => {
        for (const q of pack) {
            const outsideCode = q.text.split("```").filter((_, i) => i % 2 === 0).join("");
            for (const part of [outsideCode, ...q.options, q.explanation, q.note]) assert.ok(!part.includes("`"), `backtick in: ${q.text.slice(0, 50)}`);
        }
    });

    // Compiles and runs each "What does this print" question (C) or "What does this C++ program print" question, so a wrong
    // answer in the text cannot go unnoticed. Needs gcc and g++.
    test(`${p.module}: the marked answer of every code question is what the program prints`, { skip: (!hasGcc || !hasGpp) && "gcc or g++ is not installed" }, () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pack-"));
        let checked = 0;
        try {
            for (const q of pack.filter((x) => x.kind === "mcq" && /^What does this (C\+\+ program )?print/.test(x.text))) {
                const cpp = q.text.startsWith("What does this C++");
                const source = path.join(dir, cpp ? "t.cpp" : "t.c");
                const exe = path.join(dir, process.platform === "win32" ? "t.exe" : "t");
                const head = cpp ? "#include <iostream>\n" : "#include <stdio.h>\n#include <stdint.h>\n#include <stddef.h>\n#include <stdlib.h>\n#include <string.h>\n";
                fs.writeFileSync(source, `${head}${q.text.split("```")[1]}\n`);
                execFileSync(cpp ? "g++" : "gcc", cpp ? ["-std=c++11", "-w", "-o", exe, source] : ["-std=c99", "-w", "-o", exe, source]);
                assert.equal(execFileSync(exe).toString(), q.options[q.answer], q.text.slice(0, 60));
                checked++;
            }
        } finally { fs.rmSync(dir, { recursive: true, force: true }); }
        assert.ok(checked >= p.codeChecks, `only ${checked} code questions were checked`);
    });
}

test("each company pack lists a module that exists, and the packs do not repeat a question", () => {
    const texts = PACKS.flatMap((p) => itemsOf(p.module).map((q) => q.text));
    assert.equal(new Set(texts).size, texts.length);
});

test("every internship target starts with a company prep pack", () => {
    const modules = new Set(PACKS.map((p) => p.module));
    for (const t of TARGETS) assert.ok(t.pack[0].track === "embedded" && modules.has(t.pack[0].module), t.id);
});
