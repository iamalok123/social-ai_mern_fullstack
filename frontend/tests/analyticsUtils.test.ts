import { describe, it } from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { barHeight, formatDay, formatMetric } from "../src/utils/analyticsUtils.ts";

describe("Dashboard analytics display", () => {
    it("shows a dash for missing metrics and keeps real zeros", () => {
        assert.strictEqual(formatMetric(null), "—");
        assert.strictEqual(formatMetric(undefined), "—");
        assert.strictEqual(formatMetric(0), "0");
        assert.strictEqual(formatMetric(12345), "12,345");
    });

    it("draws no bar for a missing day", () => {
        assert.strictEqual(barHeight(null, 10), null);
        assert.strictEqual(barHeight(0, 0), 0);
        assert.strictEqual(barHeight(5, 10), 50);
    });

    it("keeps the reported day in every time zone", () => {
        assert.strictEqual(formatDay("2026-12-25"), "Fri");
    });

    it("shows no invented engagement in post previews", () => {
        for (const name of ["Twitter", "Linkedin", "Instagram", "Facebook", "YouTube"]) {
            const preview = readFileSync(new URL(`../src/components/Media/${name}.tsx`, import.meta.url), "utf8");
            assert.doesNotMatch(preview, /\d others|[1-9][\d.]*K? (subscribers|comments|reposts|shares)|>\d[\d.,]*K?<\/span>/i, name);
        }
    });

    it("never derives numbers from post IDs again", () => {
        const dashboard = readFileSync(new URL("../src/pages/Dashboard.tsx", import.meta.url), "utf8");
        assert.doesNotMatch(dashboard, /pseudoSeed|charCodeAt|multiplier/);
    });
});
