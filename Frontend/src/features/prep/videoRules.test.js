import test from "node:test";
import assert from "node:assert/strict";
import { MAX_VIDEO_BYTES, newestFirst, sizeText, videoFileName, videoProblem } from "./videoRules.js";

test("only a real video that fits is accepted", () => {
    assert.equal(videoProblem({ name: "a.mp4", type: "video/mp4", size: 1000 }), "");
    assert.equal(videoProblem({ name: "phone.MOV", type: "", size: 1000 }), "");
    assert.match(videoProblem({ name: "a.pdf", type: "application/pdf", size: 1000 }), /not a video/);
    assert.match(videoProblem({ name: "a.mp4", type: "video/mp4", size: 0 }), /empty/);
    assert.match(videoProblem(null), /empty/);
    assert.match(videoProblem({ name: "a.mp4", type: "video/mp4", size: MAX_VIDEO_BYTES + 1 }), /limit is 300 MB/);
    assert.match(videoProblem({ name: "a.mp4", type: "video/mp4", size: 1000 }, 500), /not enough space/);
});

test("sizes read naturally", () => {
    assert.equal(sizeText(0), "0.0 MB");
    assert.equal(sizeText(2000), "0.1 MB");
    assert.equal(sizeText(4.25 * 1024 * 1024), "4.3 MB");
    assert.equal(sizeText(25 * 1024 * 1024), "25 MB");
    assert.equal(sizeText(1.5 * 1024 ** 3), "1.5 GB");
});

test("downloaded files get a safe name with the right ending", () => {
    assert.equal(videoFileName({ day: "2026-12-30", title: "What is your favourite food, and who makes it best?", type: "video/webm;codecs=vp8" }), "2026-12-30-What-is-your-favourite-food-and-who-makes-it-best.webm");
    assert.equal(videoFileName({ day: "2026-12-30", title: "../../??", type: "video/quicktime" }), "2026-12-30-practice.mov");
});

test("newest videos come first and the list given is not changed", () => {
    const list = [{ createdAt: 1 }, { createdAt: 3 }, { createdAt: 2 }];
    assert.deepEqual(newestFirst(list).map((v) => v.createdAt), [3, 2, 1]);
    assert.equal(list[0].createdAt, 1);
});
