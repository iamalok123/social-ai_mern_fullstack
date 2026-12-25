import { afterEach, describe, it } from "node:test";
import assert from "node:assert";
import "../services/social/index.js";
import zernio from "../config/zernio.js";
import { User } from "../models/User.js";
import { Post } from "../models/Post.js";
import { describeCreator, sanitizeCreatorProfile } from "../services/ai/creatorProfile.js";
import { askAi, AiUnavailableError, parseJson } from "../services/ai/gemini.js";
import { PLATFORM_RULES } from "../services/ai/writingRules.js";
import { planPosts, rewriteText, tailorForPlatforms } from "../controllers/aiController.js";
import { updateProfile } from "../controllers/profileController.js";
import { googleAuth } from "../controllers/authController.js";
import { getDashboardAnalytics, updatePost } from "../controllers/postController.js";
import { postValidationMiddleware } from "../middlewares/postValidationMiddleware.js";
import { clearBestTimesCache, getBestTimes } from "../services/bestTimesService.js";
import { parseRangeDays } from "../services/analyticsSummaryService.js";

const mockRes = () => {
    const res: any = { code: 200, body: null };
    res.status = (code: number) => { res.code = code; return res; };
    res.json = (body: any) => { res.body = body; return res; };
    return res;
};

const originals = {
    update: User.findByIdAndUpdate, findUser: User.findOne, createUser: User.create,
    findPost: Post.findOne, updatePost: Post.findOneAndUpdate,
    best: zernio.analytics.getBestTimeToPost, key: process.env.GEMINI_API_KEY, client: process.env.GOOGLE_CLIENT_ID
};

afterEach(() => {
    (User as any).findByIdAndUpdate = originals.update;
    (User as any).findOne = originals.findUser;
    (User as any).create = originals.createUser;
    (Post as any).findOne = originals.findPost;
    (Post as any).findOneAndUpdate = originals.updatePost;
    (zernio.analytics as any).getBestTimeToPost = originals.best;
    if (originals.key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originals.key;
    if (originals.client === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originals.client;
});

describe("Creator profile", () => {
    it("keeps known fields only, within safe sizes", () => {
        const profile: any = sanitizeCreatorProfile({
            niche: `  Home baking\u0000 ${"x".repeat(500)}`, tones: ["Warm", 5, "", "Playful"],
            goals: { $gt: "" }, weeklyGoal: "4", isAdmin: true, about: { $ne: null }
        });
        assert.ok(profile.niche.startsWith("Home baking"));
        assert.ok(profile.niche.length <= 160);
        assert.deepStrictEqual(profile.tones, ["Warm", "Playful"]);
        assert.strictEqual(profile.weeklyGoal, 4);
        assert.deepStrictEqual(Object.keys(profile).sort(), ["niche", "tones", "weeklyGoal"]);
    });

    it("describes the creator for the AI, or nothing when nothing is known", () => {
        assert.strictEqual(describeCreator(null), "");
        assert.strictEqual(describeCreator({ weeklyGoal: 3 }), "");
        const text = describeCreator({ niche: "Home baking", tones: ["Warm"], avoid: "diets" });
        assert.match(text, /Home baking/);
        assert.match(text, /Never use or mention: diets/);
    });

    it("saves answers and lets the questions be skipped", async () => {
        const updates: any[] = [];
        (User as any).findByIdAndUpdate = async (_id: string, update: any) => { updates.push(update.$set); return update.$set; };
        const res = mockRes();
        await updateProfile({ user: { _id: "u" }, body: { niche: "Chess" } } as any, res);
        assert.deepStrictEqual(res.body, { creatorProfile: { niche: "Chess" }, needsOnboarding: false });
        await updateProfile({ user: { _id: "u" }, body: { skip: true } } as any, mockRes());
        assert.deepStrictEqual(updates[1], { onboardingStatus: "skipped" });
    });

    it("asks new Google accounts, and does not interrupt accounts that existed before", async () => {
        delete process.env.GOOGLE_CLIENT_ID;
        process.env.JWT_SECRET ||= "test-secret";
        (User as any).findOne = async () => null;
        (User as any).create = async (doc: any) => ({ _id: "new", ...doc });
        const created = mockRes();
        await googleAuth({ body: { email: "new@example.com", name: "New" } } as any, created);
        assert.strictEqual(created.body.needsOnboarding, true);

        (User as any).findOne = async () => ({ _id: "old", name: "Old", email: "old@example.com", authProvider: "google" });
        const existing = mockRes();
        await googleAuth({ body: { email: "old@example.com", name: "Old" } } as any, existing);
        assert.strictEqual(existing.body.needsOnboarding, false);
    });
});

describe("AI requests", () => {
    it("reads JSON with or without a code fence", () => {
        assert.deepStrictEqual(parseJson('```json\n{"a":[1]}\n```'), { a: [1] });
        assert.deepStrictEqual(parseJson('[{"b":2}]'), [{ b: 2 }]);
        assert.throws(() => parseJson("sorry"));
    });

    it("reports that the AI is unavailable instead of making something up", async () => {
        delete process.env.GEMINI_API_KEY;
        await assert.rejects(askAi("x", (reply) => reply), AiUnavailableError);
        const res = mockRes();
        await tailorForPlatforms({ user: {}, body: { content: "Hello", platforms: ["twitter"] } } as any, res);
        assert.strictEqual(res.code, 503);
    });

    it("checks its input", async () => {
        delete process.env.GEMINI_API_KEY;
        for (const [handler, body] of [
            [rewriteText, { content: "Hi", action: "explode" }],
            [rewriteText, { content: "Hi", action: "constructor" }],
            [rewriteText, { content: { $ne: 1 }, action: "shorter" }],
            [tailorForPlatforms, { content: "Hi", platforms: ["myspace", "constructor"] }],
            [planPosts, { platforms: ["twitter"] }],
            [planPosts, { focus: "Launch", platforms: [] }]
        ] as const) {
            const res = mockRes();
            await handler({ user: {}, body } as any, res);
            assert.strictEqual(res.code, 400);
        }
    });

    it("counts links and emoji the way X does", () => {
        assert.strictEqual(PLATFORM_RULES.twitter.fits(`https://example.com/${"a".repeat(400)} ok`), true);
        assert.strictEqual(PLATFORM_RULES.twitter.fits("😀".repeat(141)), false);
    });
});

describe("Drafts and editing", () => {
    const validate = (body: any) => {
        const res = mockRes();
        let passed = false;
        const req: any = { body };
        postValidationMiddleware(req, res, () => { passed = true; });
        return { passed, res, req };
    };

    it("accepts an unfinished draft but not an empty one", () => {
        const draft = validate({ status: "draft", content: "Just a thought", tags: ["launch", "launch", 4] });
        assert.strictEqual(draft.passed, true);
        assert.deepStrictEqual(draft.req.body.parsedTags, ["launch"]);
        assert.strictEqual(validate({ status: "draft", content: "" }).res.code, 400);
        assert.strictEqual(validate({ content: "Not a draft" }).res.code, 400);
    });

    it("does not edit a post that is being published", async () => {
        (Post as any).findOne = async () => ({ status: "publishing" });
        const busy = mockRes();
        await updatePost({ params: { id: "p" }, user: { _id: "u" }, body: {} } as any, busy);
        assert.strictEqual(busy.code, 409);

        (Post as any).findOne = async () => ({ status: "scheduled" });
        let filter: any;
        (Post as any).findOneAndUpdate = async (query: any) => { filter = query; return null; };
        const taken = mockRes();
        await updatePost({ params: { id: "p" }, user: { _id: "u" }, body: { content: "x", parsedPlatforms: ["twitter"], scheduledFor: new Date(Date.now() + 1e6) } } as any, taken);
        assert.strictEqual(taken.code, 409);
        assert.deepStrictEqual(filter, { _id: "p", user: "u", status: { $in: ["draft", "scheduled", "failed"] } });
    });
});

describe("Best times and ranges", () => {
    it("gives results for all channels when no channel is chosen", async () => {
        for (const query of [{ days: "7" }, { days: "30", platform: "unknown" }, { platform: ["x", "y"] }, undefined]) {
            let body: any;
            await getDashboardAnalytics({ user: { _id: "u1" }, query } as any, { json: (value: any) => { body = value; } } as any);
            assert.strictEqual(body.status, "empty");
        }
    });

    it("uses the user's own results and never asks without a profile", async () => {
        clearBestTimesCache();
        let calls = 0;
        (zernio.analytics as any).getBestTimeToPost = async () => {
            calls++;
            return { data: { slots: [{ day_of_week: 0, hour: 9, avg_engagement: 3, post_count: 2 }, { day_of_week: 2, hour: 17, avg_engagement: 9, post_count: 4 }, { day_of_week: 3, hour: 1, avg_engagement: 0 }] } };
        };
        assert.strictEqual((await getBestTimes({})).source, "none");
        assert.strictEqual(calls, 0);
        const times = await getBestTimes({ zernioProfileId: "p1" });
        assert.deepStrictEqual(times, { source: "results", slots: [{ day: 2, hour: 17, posts: 4 }, { day: 0, hour: 9, posts: 2 }] });
    });

    it("says so when Zernio has nothing", async () => {
        clearBestTimesCache();
        (zernio.analytics as any).getBestTimeToPost = async () => { throw new Error("requires add-on"); };
        assert.deepStrictEqual(await getBestTimes({ zernioProfileId: "p2" }), { source: "none", slots: [] });
    });

    it("accepts only the offered ranges", () => {
        assert.deepStrictEqual(["7", "30", "90", "9999", undefined].map(parseRangeDays), [7, 30, 90, 7, 7]);
    });
});
