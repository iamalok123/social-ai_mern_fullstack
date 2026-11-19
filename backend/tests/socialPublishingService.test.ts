import { describe, it } from "node:test";
import assert from "node:assert";
import "../services/social/index.js";
import { SocialPlatformRegistry } from "../services/social/core/SocialPlatformRegistry.js";
import { publishPost } from "../services/social/publishing/socialPublishingService.js";
import { Account } from "../models/Account.js";
import { ActivityLog } from "../models/ActivityLog.js";
import mongoose from "mongoose";
import zernio from "../config/zernio.js";

describe("Multi-Platform Broadcasting & Error Normalization", () => {
    it("builds multi-platform payloads for Twitter, LinkedIn, Instagram, and Facebook simultaneously", () => {
        const twitter = SocialPlatformRegistry.get("twitter")!;
        const linkedin = SocialPlatformRegistry.get("linkedin")!;
        const instagram = SocialPlatformRegistry.get("instagram")!;
        const facebook = SocialPlatformRegistry.get("facebook")!;

        const mockPost = {
            content: "Check out our global product announcement! https://company.com/announcement",
            firstComment: "Link for quick access: https://company.com/announcement",
            disableLinkPreview: true,
            platformDetails: {
                twitter: {
                    replySettings: "following",
                },
                linkedin: {
                    documentTitle: "Product Overview",
                    disableLinkPreview: true
                },
                instagram: {
                    contentType: "reel",
                    reelCover: "https://example.com/cover.jpg"
                },
                facebook: {
                    title: "Announcement Video",
                    contentType: "reel"
                }
            }
        };

        const twPayload = twitter.buildZernioPlatformEntry({ platform: "twitter", zernioAccountId: "tw_1" }, mockPost);
        const liPayload = linkedin.buildZernioPlatformEntry({ platform: "linkedin", zernioAccountId: "li_1" }, mockPost);
        const igPayload = instagram.buildZernioPlatformEntry({ platform: "instagram", zernioAccountId: "ig_1" }, mockPost);
        const fbPayload = facebook.buildZernioPlatformEntry({ platform: "facebook", zernioAccountId: "fb_1" }, mockPost);

        // Twitter assertions
        assert.strictEqual(twPayload.platform, "twitter");
        assert.strictEqual(twPayload.accountId, "tw_1");
        assert.strictEqual(twPayload.platformSpecificData?.replySettings, "following");

        // LinkedIn assertions
        assert.strictEqual(liPayload.platform, "linkedin");
        assert.strictEqual(liPayload.accountId, "li_1");
        assert.strictEqual(liPayload.platformSpecificData?.documentTitle, "Product Overview");
        assert.strictEqual(liPayload.platformSpecificData?.disableLinkPreview, true);
        assert.strictEqual(liPayload.platformSpecificData?.firstComment, "Link for quick access: https://company.com/announcement");

        // Instagram assertions
        assert.strictEqual(igPayload.platform, "instagram");
        assert.strictEqual(igPayload.accountId, "ig_1");
        assert.strictEqual(igPayload.platformSpecificData?.reelCover, "https://example.com/cover.jpg");

        // Facebook assertions
        assert.strictEqual(fbPayload.platform, "facebook");
        assert.strictEqual(fbPayload.accountId, "fb_1");
        assert.strictEqual(fbPayload.platformSpecificData?.title, "Announcement Video");
        assert.strictEqual(fbPayload.platformSpecificData?.contentType, "reel");
    });

    describe("Per-Platform Error Normalization", () => {
        it("LinkedIn: recognizes 422 duplicate content error", () => {
            const linkedin = SocialPlatformRegistry.get("linkedin")!;
            const error = {
                response: {
                    status: 422,
                    data: { message: "urn:li:share: Duplicate content detected" }
                }
            };
            const normalized = linkedin.normalizeError(error);
            assert.ok(normalized?.includes("LinkedIn duplicate content error (422)"));
            assert.ok(normalized?.includes("modify the text meaningfully"));
        });

        it("LinkedIn: recognizes 401 token expiration error", () => {
            const linkedin = SocialPlatformRegistry.get("linkedin")!;
            const error = {
                response: {
                    status: 401,
                    data: { message: "Token expired or revoked" }
                }
            };
            const normalized = linkedin.normalizeError(error);
            assert.ok(normalized?.includes("token expired or revoked"));
            assert.ok(normalized?.includes("Channels & Accounts to reconnect"));
        });

        it("Twitter: recognizes duplicate tweet status error", () => {
            const twitter = SocialPlatformRegistry.get("twitter")!;
            const error = {
                response: {
                    status: 403,
                    data: { message: "Status is a duplicate." }
                }
            };
            const normalized = twitter.normalizeError(error);
            assert.ok(normalized?.includes("Duplicate tweet detected"));
        });

        it("Twitter: recognizes 429 rate limit error", () => {
            const twitter = SocialPlatformRegistry.get("twitter")!;
            const error = {
                response: {
                    status: 429,
                    data: { message: "Rate limit exceeded" }
                }
            };
            const normalized = twitter.normalizeError(error);
            assert.ok(normalized?.includes("Rate limit exceeded"));
        });

        it("Instagram: recognizes aspect ratio mismatch error", () => {
            const instagram = SocialPlatformRegistry.get("instagram")!;
            const error = {
                response: {
                    status: 400,
                    data: { message: "Invalid media aspect ratio: 2.39:1" }
                }
            };
            const normalized = instagram.normalizeError(error);
            assert.ok(normalized?.includes("Media aspect ratio is not supported"));
            assert.ok(normalized?.includes("1:1 square, 4:5 portrait, or 16:9 landscape"));
        });

        it("Facebook: recognizes page permission error", () => {
            const facebook = SocialPlatformRegistry.get("facebook")!;
            const error = {
                response: {
                    status: 403,
                    data: { message: "User does not have permission to manage this page" }
                }
            };
            const normalized = facebook.normalizeError(error);
            assert.ok(normalized?.includes("Insufficient permissions for the selected Facebook Page"));
        });
    });

    describe("Selective Account Disconnection on 401", () => {
        it("disconnects only the failing account when multiple accounts are targeted", async () => {
            const originalAccountFind = Account.find;
            const originalAccountUpdateMany = Account.updateMany;
            const originalZernioCreate = zernio.posts.createPost;
            const originalActivityLogCreate = ActivityLog.create;

            const fakeAccounts = [
                { _id: new mongoose.Types.ObjectId(), platform: "twitter", zernioAccountId: "tw_123", status: "connected" },
                { _id: new mongoose.Types.ObjectId(), platform: "linkedin", zernioAccountId: "li_456", status: "connected" }
            ];

            let disconnectedIds: any[] = [];

            (Account as any).find = async () => fakeAccounts;
            (Account as any).updateMany = async (query: any) => {
                disconnectedIds = query._id.$in;
                return { modifiedCount: disconnectedIds.length };
            };
            (ActivityLog as any).create = async () => ({});

            // Mock Zernio 401 error that mentions LinkedIn token expired
            (zernio.posts as any).createPost = async () => {
                const err: any = new Error("LinkedIn access token expired or revoked");
                err.response = {
                    status: 401,
                    data: { message: "LinkedIn token expired" }
                };
                throw err;
            };

            const mockPost: any = {
                _id: new mongoose.Types.ObjectId(),
                user: new mongoose.Types.ObjectId(),
                platforms: ["twitter", "linkedin"],
                content: "Multi-platform test",
                save: async () => {}
            };

            try {
                const result = await publishPost(mockPost);
                assert.strictEqual(result.success, false);
                assert.strictEqual(disconnectedIds.length, 1, "Should only disconnect 1 account");
                assert.strictEqual(disconnectedIds[0].toString(), fakeAccounts[1]._id.toString(), "Should specifically disconnect the LinkedIn account");
            } finally {
                (Account as any).find = originalAccountFind;
                (Account as any).updateMany = originalAccountUpdateMany;
                (zernio.posts as any).createPost = originalZernioCreate;
                (ActivityLog as any).create = originalActivityLogCreate;
            }
        });
    });

    describe("Publishing Retry Engine with Exponential Backoff", () => {
        it("reschedules post with exponential backoff on transient 503 gateway error", async () => {
            const originalAccountFind = Account.find;
            const originalZernioCreate = zernio.posts.createPost;
            const originalActivityLogCreate = ActivityLog.create;

            const fakeAccount = {
                _id: new mongoose.Types.ObjectId(),
                platform: "twitter",
                zernioAccountId: "tw_retry_1",
                status: "connected"
            };

            (Account as any).find = async () => [fakeAccount];
            (ActivityLog as any).create = async () => ({});

            // Mock transient 503 service unavailable
            (zernio.posts as any).createPost = async () => {
                const err: any = new Error("Zernio upstream gateway timeout");
                err.response = { status: 503, data: { message: "Service temporarily unavailable" } };
                throw err;
            };

            const initialTime = new Date();
            const mockPost: any = {
                _id: new mongoose.Types.ObjectId(),
                user: new mongoose.Types.ObjectId(),
                platforms: ["twitter"],
                content: "Retry test post",
                retryCount: 0,
                maxRetries: 3,
                scheduledFor: initialTime,
                status: "publishing",
                save: async () => {}
            };

            try {
                const result = await publishPost(mockPost);
                assert.strictEqual(result.success, false);
                assert.strictEqual(result.retried, true);
                assert.strictEqual(mockPost.retryCount, 1);
                assert.strictEqual(mockPost.status, "scheduled");
                // Math.pow(2, 1) = 2 minutes delay
                const delayMs = mockPost.scheduledFor.getTime() - Date.now();
                assert.ok(delayMs > 110 * 1000 && delayMs <= 125 * 1000, `Expected ~120s backoff, got ${delayMs}ms`);
            } finally {
                (Account as any).find = originalAccountFind;
                (zernio.posts as any).createPost = originalZernioCreate;
                (ActivityLog as any).create = originalActivityLogCreate;
            }
        });

        it("marks post as failed when maxRetries threshold is reached", async () => {
            const originalAccountFind = Account.find;
            const originalZernioCreate = zernio.posts.createPost;
            const originalActivityLogCreate = ActivityLog.create;

            const fakeAccount = {
                _id: new mongoose.Types.ObjectId(),
                platform: "twitter",
                zernioAccountId: "tw_retry_max",
                status: "connected"
            };

            (Account as any).find = async () => [fakeAccount];
            (ActivityLog as any).create = async () => ({});

            (zernio.posts as any).createPost = async () => {
                const err: any = new Error("Gateway timeout");
                err.response = { status: 504, data: { message: "Gateway timeout" } };
                throw err;
            };

            const mockPost: any = {
                _id: new mongoose.Types.ObjectId(),
                user: new mongoose.Types.ObjectId(),
                platforms: ["twitter"],
                content: "Max retries test post",
                retryCount: 3,
                maxRetries: 3,
                scheduledFor: new Date(),
                status: "publishing",
                save: async () => {}
            };

            try {
                const result = await publishPost(mockPost);
                assert.strictEqual(result.success, false);
                assert.strictEqual(result.retried, undefined);
                assert.strictEqual(mockPost.status, "failed");
                assert.ok(mockPost.failedReason?.includes("Gateway timeout"));
            } finally {
                (Account as any).find = originalAccountFind;
                (zernio.posts as any).createPost = originalZernioCreate;
                (ActivityLog as any).create = originalActivityLogCreate;
            }
        });
    });
});
