const test = require("node:test");
const assert = require("node:assert/strict");
const { LECTURES } = require("../data/tracks/lectures");
const { lessonsFor } = require("../data/tracks");

test("every lecture shows on lessons that exist, with a question and an answer", () => {
    for (const key of ["id", "number"]) assert.equal(new Set(LECTURES.map((l) => l[key])).size, LECTURES.length);
    for (const l of LECTURES) {
        assert.match(l.id, /^[\w-]{11}$/);
        assert.ok(l.question && l.answer && l.minutes > 0 && l.at.length, `L${l.number}`);
        for (const at of l.at) {
            const [module, lessonId] = at.split("/");
            const lesson = lessonsFor("embedded", module).find((x) => x.id === lessonId);
            assert.ok(lesson, `no lesson ${at}`);
            assert.equal(lesson.lectures.filter((x) => x.id === l.id).length, 1, at);
        }
    }
});

test("other tracks are left alone", () => {
    assert.ok(lessonsFor("electrical", "digital").every((l) => !l.lectures));
});
