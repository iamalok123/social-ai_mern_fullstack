import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert";
import zernio from "../config/zernio.js";
import { buildSummary, clearAnalyticsSummaryCache, getAnalyticsSummary } from "../services/analyticsSummaryService.js";

const NOW = Date.parse("2026-12-25T12:00:00Z");
const user = { _id: "u1", zernioProfileId: "profile_1" };

describe("Dashboard analytics summary", () => {
    const analytics = zernio.analytics as any;
    const original = { daily: analytics.getDailyMetrics, list: analytics.getAnalytics };
    let calls: any[] = [];

    const stub = (daily: any, list: any) => {
        analytics.getDailyMetrics = async (options: any) => { calls.push(options.query); return { data: daily }; };
        analytics.getAnalytics = async (options: any) => { calls.push(options.query); return { data: list }; };
    };

    beforeEach(() => { calls = []; clearAnalyticsSummaryCache(); });
    afterEach(() => { analytics.getDailyMetrics = original.daily; analytics.getAnalytics = original.list; });

    it("returns null metrics, not estimates, when nothing is reported", () => {
        const summary = buildSummary({ dailyData: [] }, { posts: [] }, NOW);
        assert.strictEqual(summary.status, "empty");
        assert.deepStrictEqual(summary.totals, { impressions: null, reach: null, likes: null, shares: null });
        assert.strictEqual(summary.daily.length, 7);
    });

    it("keeps a reported zero separate from a missing metric", () => {
        const summary = buildSummary({ dailyData: [{ date: "2026-12-25", metrics: { impressions: 0 } }] }, {}, NOW);
        assert.strictEqual(summary.status, "ok");
        assert.strictEqual(summary.totals.impressions, 0);
        assert.strictEqual(summary.totals.reach, null);
        assert.strictEqual(summary.daily[5].impressions, null);
    });

    it("sums only days inside the range and drops posts without metrics", () => {
        const summary = buildSummary(
            { dailyData: [
                { date: "2026-12-01", metrics: { impressions: 999 } },
                { date: "2026-12-19", metrics: { impressions: 10, likes: 2 } },
                { date: "2026-12-25T00:00:00.000Z", metrics: { impressions: 5 } }
            ] },
            { posts: [
                { _id: "a", content: "Hi", platforms: [{ platform: "twitter" }], analytics: { likes: 3 } },
                { _id: "b", content: "No numbers", platform: "linkedin" }
            ] },
            NOW
        );
        assert.strictEqual(summary.totals.impressions, 15);
        assert.strictEqual(summary.totals.likes, 2);
        assert.deepStrictEqual(summary.topPosts.map((post) => post.id), ["a"]);
        assert.strictEqual(summary.topPosts[0].impressions, null);
    });

    it("never queries Zernio without a profile", async () => {
        stub({}, {});
        const summary = await getAnalyticsSummary({ _id: "u2" }, NOW);
        assert.strictEqual(summary.status, "empty");
        assert.strictEqual(calls.length, 0);
    });

    it("scopes every query to the user's profile and caches the result", async () => {
        stub({ dailyData: [{ date: "2026-12-25", metrics: { likes: 1 } }] }, { posts: [] });
        await getAnalyticsSummary(user, NOW);
        await getAnalyticsSummary(user, NOW + 1000);
        assert.strictEqual(calls.length, 2);
        assert.ok(calls.every((query) => query.profileId === "profile_1"));
    });

    it("reports unavailable without data when access is off or Zernio fails", async () => {
        stub({}, { hasAnalyticsAccess: false });
        assert.strictEqual((await getAnalyticsSummary(user, NOW)).status, "unavailable");

        clearAnalyticsSummaryCache();
        analytics.getAnalytics = async () => { throw new Error("upstream down"); };
        const failed = await getAnalyticsSummary(user, NOW);
        assert.strictEqual(failed.status, "unavailable");
        assert.strictEqual(failed.totals.impressions, null);
    });
});
