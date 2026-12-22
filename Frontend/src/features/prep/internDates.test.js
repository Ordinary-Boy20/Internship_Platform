import test from "node:test";
import assert from "node:assert/strict";
import { upcoming, dayWords } from "./internDates.js";

const name = (e) => e.name || e.targetId;

test("upcoming dates are sorted earliest first, and past ones stay visible as overdue", () => {
    const entries = [
        { targetId: "a", name: "A", status: "interested", applyBy: "2027-01-20" },
        { targetId: "b", name: "B", status: "interview", nextStepOn: "2027-01-05", nextStep: "Round 2" },
        { targetId: "c", name: "C", status: "applied", nextStepOn: "2026-12-30" },
    ];
    const list = upcoming(entries, "2027-01-01", name);
    assert.deepEqual(list.map((i) => [i.id, i.days]), [["c", -2], ["b", 4], ["a", 19]]);
    assert.equal(list[1].what, "Round 2");
});

test("finished entries and apply-by dates after applying are not shown", () => {
    const entries = [
        { targetId: "a", name: "A", status: "offer", nextStepOn: "2027-01-05" },
        { targetId: "b", name: "B", status: "rejected", nextStepOn: "2027-01-05" },
        { targetId: "c", name: "C", status: "applied", applyBy: "2027-01-05" },
    ];
    assert.deepEqual(upcoming(entries, "2027-01-01", name), []);
});

test("a researched closing date shows only for a tracked target not yet applied to", () => {
    const targets = [{ id: "t", name: "T", deadline: "2027-02-16" }, { id: "u", name: "U", deadline: "2027-02-16" }];
    assert.equal(upcoming([{ targetId: "t", status: "interested" }], "2027-02-10", name, targets)[0].days, 6);
    assert.equal(upcoming([{ targetId: "t", status: "applied" }], "2027-02-10", name, targets).length, 0);
    assert.equal(upcoming([], "2027-02-10", name, targets).length, 0);
    // The student's own apply-by date wins over the listed one
    assert.equal(upcoming([{ targetId: "t", status: "interested", applyBy: "2027-02-12" }], "2027-02-10", name, targets).length, 1);
});

test("month and leap-day gaps are counted in real days", () => {
    const e = [{ targetId: "a", status: "interested", applyBy: "2028-03-01" }];
    assert.equal(upcoming(e, "2028-02-28", name)[0].days, 2);
});

test("day wording", () => {
    assert.equal(dayWords(0), "today");
    assert.equal(dayWords(1), "tomorrow");
    assert.equal(dayWords(9), "in 9 days");
    assert.equal(dayWords(-1), "1 day ago");
    assert.equal(dayWords(-3), "3 days ago");
});
