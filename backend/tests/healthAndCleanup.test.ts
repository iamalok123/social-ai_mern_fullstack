import { describe, it } from "node:test";
import assert from "node:assert";
import mongoose from "mongoose";
import { getHealth, getHealthLive, getHealthReady } from "../controllers/healthController.js";
import { cleanupOrphanMedia, isMediaReferencedInDatabase } from "../services/mediaCleanupService.js";
import { cloudinary } from "../config/cloudinary.js";
import { Post } from "../models/Post.js";
import { Generation } from "../models/Generation.js";
import { Idea } from "../models/Idea.js";

describe("Health Check Probes & Orphan Media Cleanup Suite", () => {
    describe("Dual Health Check Probes (getHealth, getHealthLive & getHealthReady)", () => {
        it("getHealth returns 200 with status ok and uptime", async () => {
            const req: any = {};
            let statusCode: number = 0;
            let responseData: any = null;
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return {
                        json: (data: any) => { responseData = data; }
                    };
                }
            };

            getHealth(req, res);

            assert.strictEqual(statusCode, 200);
            assert.strictEqual(responseData.status, "ok");
            assert.ok(typeof responseData.uptime === "number");
        });

        it("getHealthLive returns 200 with live: true and uptime", async () => {
            const req: any = {};
            let statusCode: number = 0;
            let responseData: any = null;
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return {
                        json: (data: any) => { responseData = data; }
                    };
                }
            };

            getHealthLive(req, res);

            assert.strictEqual(statusCode, 200);
            assert.strictEqual(responseData.status, "ok");
            assert.strictEqual(responseData.live, true);
            assert.ok(typeof responseData.uptime === "number");
        });

        it("getHealthReady returns 200 when MongoDB is connected (readyState = 1)", async () => {
            const originalReadyState = mongoose.connection.readyState;
            Object.defineProperty(mongoose.connection, "readyState", {
                value: 1,
                configurable: true
            });

            try {
                let statusCode: number = 0;
                let responseData: any = null;
                const req: any = {};
                const res: any = {
                    status: (code: number) => {
                        statusCode = code;
                        return {
                            json: (data: any) => { responseData = data; }
                        };
                    }
                };

                getHealthReady(req, res);

                assert.strictEqual(statusCode, 200);
                assert.strictEqual(responseData.status, "ok");
                assert.strictEqual(responseData.ready, true);
                assert.strictEqual(responseData.database, "connected");
            } finally {
                Object.defineProperty(mongoose.connection, "readyState", {
                    value: originalReadyState,
                    configurable: true
                });
            }
        });

        it("getHealthReady returns 503 degraded when MongoDB is disconnected (readyState = 0)", async () => {
            const originalReadyState = mongoose.connection.readyState;
            Object.defineProperty(mongoose.connection, "readyState", {
                value: 0,
                configurable: true
            });

            try {
                let statusCode: number = 0;
                let responseData: any = null;
                const req: any = {};
                const res: any = {
                    status: (code: number) => {
                        statusCode = code;
                        return {
                            json: (data: any) => { responseData = data; }
                        };
                    }
                };

                getHealthReady(req, res);

                assert.strictEqual(statusCode, 503);
                assert.strictEqual(responseData.status, "degraded");
                assert.strictEqual(responseData.ready, false);
                assert.strictEqual(responseData.database, "disconnected");
            } finally {
                Object.defineProperty(mongoose.connection, "readyState", {
                    value: originalReadyState,
                    configurable: true
                });
            }
        });

        it("sets Cache-Control no-store headers on health responses so proxies never cache stale status", async () => {
            const headers: Record<string, string> = {};
            const req: any = {};
            const res: any = {
                setHeader: (name: string, val: string) => { headers[name.toLowerCase()] = val; },
                status: () => ({ json: () => {} })
            };

            getHealth(req, res);
            assert.ok(headers["cache-control"]?.includes("no-store"));

            headers["cache-control"] = "";
            getHealthLive(req, res);
            assert.ok(headers["cache-control"]?.includes("no-store"));

            headers["cache-control"] = "";
            getHealthReady(req, res);
            assert.ok(headers["cache-control"]?.includes("no-store"));
        });
    });

    describe("Automated Cloudinary Orphan Media Garbage Collection", () => {
        it("isMediaReferencedInDatabase returns true when asset is used in Post, Generation, or Idea", async () => {
            const originalPostExists = Post.exists;
            const originalGenExists = Generation.exists;
            const originalIdeaExists = Idea.exists;

            try {
                // Mock Post match
                (Post as any).exists = async () => ({ _id: "post_123" });
                (Generation as any).exists = async () => null;
                (Idea as any).exists = async () => null;

                const matchInPost = await isMediaReferencedInDatabase("social-ai/sample_123");
                assert.strictEqual(matchInPost, true);

                // Mock Generation match
                (Post as any).exists = async () => null;
                (Generation as any).exists = async () => ({ _id: "gen_456" });
                const matchInGen = await isMediaReferencedInDatabase("social-ai/gen_pic");
                assert.strictEqual(matchInGen, true);

                // Mock Idea match
                (Generation as any).exists = async () => null;
                (Idea as any).exists = async () => ({ _id: "idea_789" });
                const matchInIdea = await isMediaReferencedInDatabase("social-ai/idea_banner");
                assert.strictEqual(matchInIdea, true);

                // Unreferenced asset
                (Idea as any).exists = async () => null;
                const matchNone = await isMediaReferencedInDatabase("social-ai/unreferenced_abandoned");
                assert.strictEqual(matchNone, false);
            } finally {
                (Post as any).exists = originalPostExists;
                (Generation as any).exists = originalGenExists;
                (Idea as any).exists = originalIdeaExists;
            }
        });

        it("cleanupOrphanMedia skips assets within the grace window and destroys verified unreferenced orphans", async () => {
            const originalResources = (cloudinary.api as any).resources;
            const originalDestroy = (cloudinary.uploader as any).destroy;
            const originalPostExists = Post.exists;
            const originalGenExists = Generation.exists;
            const originalIdeaExists = Idea.exists;
            const originalReadyState = mongoose.connection.readyState;

            Object.defineProperty(mongoose.connection, "readyState", {
                value: 1,
                configurable: true
            });

            const originalKey = process.env.CLOUDINARY_API_KEY;
            const originalSecret = process.env.CLOUDINARY_API_SECRET;
            const originalCloud = process.env.CLOUDINARY_CLOUD_NAME;

            process.env.CLOUDINARY_API_KEY = "test_key";
            process.env.CLOUDINARY_API_SECRET = "test_secret";
            process.env.CLOUDINARY_CLOUD_NAME = "test_cloud";

            const destroyedIds: string[] = [];
            const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
            const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

            (cloudinary.api as any).resources = async (opts: any) => {
                if (opts.resource_type === "image") {
                    return {
                        resources: [
                            // 1. Fresh asset (10m ago) -> Must be SKIPPED (in active composition)
                            { public_id: "social-ai/recent_draft", created_at: tenMinutesAgo, secure_url: "https://res.cloudinary.com/demo/image/upload/recent_draft.jpg" },
                            // 2. Old asset (3h ago) & Referenced in DB -> Must be SKIPPED
                            { public_id: "social-ai/active_post_media", created_at: threeHoursAgo, secure_url: "https://res.cloudinary.com/demo/image/upload/active.jpg" },
                            // 3. Old asset (3h ago) & NOT in DB -> Must be DESTROYED (orphan)
                            { public_id: "social-ai/abandoned_orphan", created_at: threeHoursAgo, secure_url: "https://res.cloudinary.com/demo/image/upload/orphan.jpg" },
                        ]
                    };
                }
                return { resources: [] };
            };

            (cloudinary.uploader as any).destroy = async (publicId: string) => {
                destroyedIds.push(publicId);
                return { result: "ok" };
            };

            (Post as any).exists = async (query: any) => {
                const isMatch = query?.$or?.some((cond: any) => {
                    const regex = cond?.mediaUrl || cond?.mediaUrls;
                    return regex && regex.test && regex.test("social-ai/active_post_media");
                });
                return isMatch ? { _id: "post_active" } : null;
            };
            (Generation as any).exists = async () => null;
            (Idea as any).exists = async () => null;

            try {
                const result = await cleanupOrphanMedia({ graceHours: 2, dryRun: false });

                assert.strictEqual(result.scanned, 3);
                assert.strictEqual(result.skipped, 2, "Should skip recent draft and active post media");
                assert.strictEqual(result.deleted, 1, "Should delete exactly 1 orphaned asset");
                assert.deepStrictEqual(destroyedIds, ["social-ai/abandoned_orphan"]);
            } finally {
                (cloudinary.api as any).resources = originalResources;
                (cloudinary.uploader as any).destroy = originalDestroy;
                (Post as any).exists = originalPostExists;
                (Generation as any).exists = originalGenExists;
                (Idea as any).exists = originalIdeaExists;
                Object.defineProperty(mongoose.connection, "readyState", {
                    value: originalReadyState,
                    configurable: true
                });
                process.env.CLOUDINARY_API_KEY = originalKey;
                process.env.CLOUDINARY_API_SECRET = originalSecret;
                process.env.CLOUDINARY_CLOUD_NAME = originalCloud;
            }
        });

        it("aborts cleanup safely when MongoDB is disconnected to prevent accidental asset deletion", async () => {
            const originalReadyState = mongoose.connection.readyState;
            Object.defineProperty(mongoose.connection, "readyState", {
                value: 0,
                configurable: true
            });

            try {
                const result = await cleanupOrphanMedia();
                assert.strictEqual(result.scanned, 0);
                assert.strictEqual(result.deleted, 0);
                assert.strictEqual(result.message, "MongoDB disconnected");
            } finally {
                Object.defineProperty(mongoose.connection, "readyState", {
                    value: originalReadyState,
                    configurable: true
                });
            }
        });

        it("sets Cache-Control no-store headers on health responses so proxies never cache stale status", async () => {
            const headers: Record<string, string> = {};
            const req: any = {};
            const res: any = {
                setHeader: (name: string, val: string) => { headers[name.toLowerCase()] = val; },
                status: () => ({ json: () => {} })
            };

            getHealth(req, res);
            assert.ok(headers["cache-control"]?.includes("no-store"));

            headers["cache-control"] = "";
            getHealthLive(req, res);
            assert.ok(headers["cache-control"]?.includes("no-store"));

            headers["cache-control"] = "";
            getHealthReady(req, res);
            assert.ok(headers["cache-control"]?.includes("no-store"));
        });
    });
});
