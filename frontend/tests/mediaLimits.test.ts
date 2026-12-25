import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, sortBySize } from "../src/utils/mediaLimits.ts";

const file = (name: string, type: string, size: number) => ({ name, type, size });

describe("sortBySize", () => {
    it("accepts files up to and including the limit", () => {
        const files = [file("a.jpg", "image/jpeg", MAX_IMAGE_BYTES), file("b.mp4", "video/mp4", MAX_VIDEO_BYTES)];
        assert.deepEqual(sortBySize(files), { accepted: files, problem: null });
    });

    it("names the file and the limit when one file is too large", () => {
        const good = file("a.jpg", "image/jpeg", 1000);
        const { accepted, problem } = sortBySize([good, file("trip.mp4", "video/mp4", MAX_VIDEO_BYTES + 1)]);
        assert.deepEqual(accepted, [good]);
        assert.equal(problem, '"trip.mp4" is too large. Videos can be up to 100 MB.');
    });

    it("uses the smaller limit for pictures", () => {
        const { accepted, problem } = sortBySize([file("big.png", "image/png", MAX_IMAGE_BYTES + 1)]);
        assert.equal(accepted.length, 0);
        assert.match(problem ?? "", /Pictures can be up to 10 MB/);
    });

    it("gives one message for several files", () => {
        const { problem } = sortBySize([1, 2].map((n) => file(`${n}.png`, "image/png", MAX_IMAGE_BYTES + 1)));
        assert.match(problem ?? "", /^2 files are too large/);
    });
});
