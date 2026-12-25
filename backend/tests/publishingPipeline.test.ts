import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert";
import mongoose from "mongoose";
import "../services/social/index.js";
import zernio from "../config/zernio.js";
import { Account } from "../models/Account.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { Post } from "../models/Post.js";
import { publishPost, reconcilePost } from "../services/social/publishing/socialPublishingService.js";
import { runLimited } from "../services/schedulerService.js";
import { withTimeout } from "../services/social/publishing/zernioPostState.js";

const originals = {
    find: Account.find,
    updateMany: Account.updateMany,
    log: ActivityLog.create,
    create: zernio.posts.createPost,
    get: zernio.posts.getPost
};

let activity: any[];
let disconnected: any[];

const connect = (...platforms: string[]) => {
    (Account as any).find = async () => platforms.map((platform) => ({
        _id: `acc_${platform}`, platform, zernioAccountId: `z_${platform}`, status: "connected"
    }));
};

const makePost = (platforms: string[], extra: object = {}): any => ({
    _id: new mongoose.Types.ObjectId(),
    user: "user_1",
    platforms,
    content: "Pipeline test",
    status: "publishing",
    saves: 0,
    async save() { this.saves++; },
    ...extra
});

const sdkError = (message: string, statusCode: number, extra: object = {}) =>
    Object.assign(new Error(message), { name: "ZernioApiError", statusCode, ...extra });

describe("Publishing pipeline", () => {
    beforeEach(() => {
        activity = [];
        disconnected = [];
        (ActivityLog as any).create = async (entry: any) => { activity.push(entry); };
        (Account as any).updateMany = async (filter: any) => { disconnected.push(filter); return { modifiedCount: 1 }; };
    });

    afterEach(() => {
        (Account as any).find = originals.find;
        (Account as any).updateMany = originals.updateMany;
        (ActivityLog as any).create = originals.log;
        (zernio.posts as any).createPost = originals.create;
        (zernio.posts as any).getPost = originals.get;
    });

    it("saves the request id before sending and reuses it after a timeout", async () => {
        connect("twitter");
        const sent: any[] = [];
        const post = makePost(["twitter"]);
        (zernio.posts as any).createPost = async (options: any) => {
            assert.ok(post.saves > 0, "the request id must be stored before the call");
            sent.push(options);
            if (sent.length === 1) throw Object.assign(new Error("Publishing request timeout"), { code: "ETIMEDOUT" });
            return { data: { post: { _id: "z1", platforms: [{ platform: "twitter", status: "published", platformPostUrl: "https://x.com/p/1" }] } } };
        };

        assert.strictEqual((await publishPost(post)).retried, true);
        assert.strictEqual((await publishPost(post)).success, true);
        assert.ok(sent[0].headers["x-request-id"]);
        assert.strictEqual(sent[1].headers["x-request-id"], sent[0].headers["x-request-id"]);
        assert.strictEqual(sent[0].body.metadata.socialAiPostId, post._id.toString());
        assert.strictEqual(post.platformDetails.twitter.platformPostUrl, "https://x.com/p/1");
    });

    it("keeps a video that is still processing as publishing until Zernio confirms it", async () => {
        connect("youtube", "twitter");
        const post = makePost(["youtube", "twitter"]);
        (zernio.posts as any).createPost = async () => ({
            data: { post: { _id: "z2", status: "publishing", platforms: [
                { platform: "youtube", status: "publishing" },
                { platform: "twitter", status: "published" }
            ] } }
        });
        const first = await publishPost(post);
        assert.strictEqual(first.pending, true);
        assert.strictEqual(post.status, "publishing");
        assert.strictEqual(post.platformDetails.youtube.status, "publishing");
        assert.strictEqual(activity.length, 0);

        (zernio.posts as any).createPost = async () => { throw new Error("must not be sent again"); };
        (zernio.posts as any).getPost = async () => ({
            data: { post: { _id: "z2", status: "published", platforms: [
                { platform: "youtube", status: "published", platformPostUrl: "https://youtu.be/1" },
                { platform: "twitter", status: "published" }
            ] } }
        });
        assert.strictEqual((await publishPost(post)).success, true);
        assert.strictEqual(post.status, "published");
        assert.strictEqual(post.platformDetails.youtube.platformPostUrl, "https://youtu.be/1");
        assert.strictEqual(activity.length, 1);
    });

    it("continues with an earlier attempt that Zernio already has, but only if it is the same post", async () => {
        connect("twitter");
        (zernio.posts as any).createPost = async () => {
            throw sdkError("Duplicate content", 409, { details: { existingPostId: "z3" } });
        };
        const post = makePost(["twitter"]);
        (zernio.posts as any).getPost = async () => ({
            data: { post: { _id: "z3", metadata: { socialAiPostId: post._id.toString() }, platforms: [{ platform: "twitter", status: "published" }] } }
        });
        assert.strictEqual((await publishPost(post)).success, true);
        assert.strictEqual(post.zernioPostId, "z3");

        const other = makePost(["twitter"]);
        assert.strictEqual((await publishPost(other)).success, false);
        assert.strictEqual(other.status, "failed");
        assert.strictEqual(other.zernioPostId, undefined);
    });

    it("reports a channel that is not connected instead of counting it as published", async () => {
        connect("twitter");
        (zernio.posts as any).createPost = async () => ({
            data: { post: { _id: "z4", platforms: [{ platform: "twitter", status: "published" }] } }
        });
        const post = makePost(["twitter", "linkedin"]);
        await publishPost(post);
        assert.strictEqual(post.status, "partially_published");
        assert.strictEqual(post.platformDetails.linkedin.status, "failed");
        assert.match(post.failedReason, /linkedin: This channel is not connected/);
    });

    it("retries server errors as the Zernio SDK reports them", async () => {
        connect("twitter");
        (zernio.posts as any).createPost = async () => { throw sdkError("Something broke", 503); };
        assert.strictEqual((await publishPost(makePost(["twitter"]))).retried, true);
    });

    it("does not disconnect channels when Zernio refuses our own API key", async () => {
        connect("twitter", "linkedin");
        (zernio.posts as any).createPost = async () => { throw sdkError("Unauthorized", 401); };
        const post = makePost(["twitter", "linkedin"]);
        const result = await publishPost(post);
        assert.strictEqual(disconnected.length, 0);
        assert.strictEqual(result.retried, true);
        assert.match(post.failedReason, /channels are still connected/);
    });

    it("disconnects only the account whose sign-in expired", async () => {
        connect("twitter", "linkedin");
        (zernio.posts as any).createPost = async () => ({
            data: { post: { _id: "z5", status: "partial", platforms: [
                { platform: "twitter", status: "published" },
                { platform: "linkedin", status: "failed", errorMessage: "Token expired", errorCategory: "auth_expired", accountId: "z_linkedin" }
            ] } }
        });
        const post = makePost(["twitter", "linkedin"]);
        await publishPost(post);
        assert.strictEqual(post.status, "partially_published");
        assert.deepStrictEqual(disconnected, [{ user: "user_1", platform: "linkedin", zernioAccountId: "z_linkedin" }]);
    });

    it("uses a new request id after every network refused the post", async () => {
        connect("twitter");
        const keys: string[] = [];
        (zernio.posts as any).createPost = async (options: any) => {
            keys.push(options.headers["x-request-id"]);
            return { data: { post: { _id: `z${keys.length}`, status: "failed", platforms: [
                { platform: "twitter", status: "failed", errorMessage: "Down for maintenance", errorCategory: "platform_error" }
            ] } } };
        };
        const post = makePost(["twitter"]);
        assert.strictEqual((await publishPost(post)).retried, true);
        await publishPost(post);
        assert.notStrictEqual(keys[0], keys[1]);
    });

    it("keeps waiting while Zernio cannot be reached and gives up after a day", async () => {
        (zernio.posts as any).getPost = async () => { throw new Error("fetch failed"); };
        const fresh = makePost(["youtube"], { zernioPostId: "z6", publishStartedAt: new Date() });
        assert.strictEqual((await reconcilePost(fresh)).pending, true);
        assert.strictEqual(fresh.status, "publishing");

        const old = makePost(["youtube"], { zernioPostId: "z6", publishStartedAt: new Date(Date.now() - 25 * 3600 * 1000) });
        assert.strictEqual((await reconcilePost(old)).success, false);
        assert.strictEqual(old.status, "failed");
        assert.match(old.failedReason, /never confirmed/);
    });

    it("never runs more jobs at once than allowed, and one failure does not stop the rest", async () => {
        let running = 0;
        let most = 0;
        const done: number[] = [];
        await runLimited([1, 2, 3, 4, 5, 6, 7], 3, async (item) => {
            most = Math.max(most, ++running);
            await new Promise((resolve) => setTimeout(resolve, 5));
            running--;
            if (item === 2) throw new Error("one bad post");
            done.push(item);
        });
        assert.strictEqual(most, 3);
        assert.deepStrictEqual(done.sort(), [1, 3, 4, 5, 6, 7]);
    });

    it("stops waiting for a call that never answers", async () => {
        await assert.rejects(withTimeout(new Promise(() => {}), 10), { code: "ETIMEDOUT" });
    });

    it("stores every platform status and link the pipeline writes", () => {
        const post: any = new Post({ user: new mongoose.Types.ObjectId(), status: "draft", platforms: ["twitter", "instagram"] });
        for (const platform of ["twitter", "linkedin", "instagram", "facebook", "youtube"]) {
            post.platformDetails[platform].status = "publishing";
            post.platformDetails[platform].platformPostUrl = "https://example.com/1";
        }
        assert.strictEqual(post.validateSync(), undefined);
        assert.strictEqual(post.platformDetails.instagram.platformPostUrl, "https://example.com/1");
        assert.ok(new Post({ user: new mongoose.Types.ObjectId(), content: "x" }).validateSync()?.errors.scheduledFor);
    });
});
