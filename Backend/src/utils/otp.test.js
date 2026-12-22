const test = require("node:test");
const assert = require("node:assert/strict");
const otp = require("./otp");
const { emailEnabled } = require("./mailer");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-for-hashing-only";

test("codes are always six digits and vary", () => {
    const codes = new Set(Array.from({ length: 200 }, otp.newCode));
    for (const c of codes) assert.match(c, /^\d{6}$/);
    assert.ok(codes.size > 190);
});

test("the stored hash depends on both the address and the code, and hides the code", () => {
    const h = otp.hashCode("a@ug.nita.ac.in", "123456");
    assert.equal(h, otp.hashCode("a@ug.nita.ac.in", "123456"));
    assert.notEqual(h, otp.hashCode("b@ug.nita.ac.in", "123456"));
    assert.notEqual(h, otp.hashCode("a@ug.nita.ac.in", "123457"));
    assert.ok(!h.includes("123456"));
});

test("a new code waits 60 seconds, and stops after five in a day", () => {
    const now = Date.now();
    const at = (secondsAgo, sentCount = 1, hoursAgo = 0) => ({ lastSentAt: new Date(now - secondsAgo * 1000), windowStart: new Date(now - hoursAgo * 3600000), sentCount });
    assert.equal(otp.sendBlock(null, now), "");
    assert.match(otp.sendBlock(at(10), now), /Wait 50 seconds/);
    assert.equal(otp.sendBlock(at(61), now), "");
    assert.match(otp.sendBlock(at(61, 5, 2), now), /today/);
    assert.equal(otp.sendBlock(at(61, 5, 25), now), "");
});

test("email is on only when both the key and the sender address are set", () => {
    const saved = [process.env.BREVO_API_KEY, process.env.BREVO_SENDER_EMAIL];
    const set = (k, s) => { for (const [n, v] of [["BREVO_API_KEY", k], ["BREVO_SENDER_EMAIL", s]]) { if (v) process.env[n] = v; else delete process.env[n]; } };
    set("", ""); assert.equal(emailEnabled(), false);
    set("k", ""); assert.equal(emailEnabled(), false);
    set("", "a@b.co"); assert.equal(emailEnabled(), false);
    set("k", "a@b.co"); assert.equal(emailEnabled(), true);
    set(...saved);
});
