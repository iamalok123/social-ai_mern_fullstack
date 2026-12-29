import { describe, it } from "node:test";
import assert from "node:assert";
import bcrypt from "bcrypt";
import "../services/social/index.js";
import { Idea } from "../models/Idea.js";
import { User } from "../models/User.js";
import { Post } from "../models/Post.js";
import { ActivityLog } from "../models/ActivityLog.js";
import {
    createIdea,
    getIdeas,
    updateIdea,
    deleteIdea,
    aiAssistantIdea,
    generateAiIdeas,
} from "../controllers/ideaController.js";
import {
    registerUser,
    changePassword,
} from "../controllers/authController.js";
import { getActivity, getPublishHistory } from "../controllers/activityController.js";
import {
    getAllPlatforms,
    getPlatformById,
} from "../controllers/platformController.js";

describe("Extended System Coverage & Deep Reliability Suite", () => {
    // -------------------------------------------------------------
    // Idea Controller & Content Ideation Suite
    // -------------------------------------------------------------
    describe("Idea Controller (CRUD, Kanban & AI Fallback)", () => {
        it("createIdea: rejects missing or empty title with 400", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            const req: any = {
                user: { _id: "usr_100" },
                body: { title: "   ", description: "Empty title" }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            await createIdea(req, res);
            assert.strictEqual(statusCode, 400);
            assert.strictEqual(responseBody?.message, "Idea title is required.");
        });

        it("createIdea: creates idea with backlog default column and trims whitespace", async () => {
            const originalCreate = Idea.create;
            let capturedDoc: any = null;

            (Idea as any).create = async (doc: any) => {
                capturedDoc = doc;
                return { _id: "idea_1", ...doc };
            };

            let statusCode = 200;
            let responseBody: any = null;
            const req: any = {
                user: { _id: "usr_100" },
                body: {
                    title: "  10 AI Prompts for Creators  ",
                    description: "High engagement carousel outline",
                    tags: ["AI", "Prompts"]
                }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                await createIdea(req, res);
                assert.strictEqual(statusCode, 201);
                assert.strictEqual(capturedDoc.title, "10 AI Prompts for Creators");
                assert.strictEqual(capturedDoc.columnId, "backlog");
                assert.deepStrictEqual(capturedDoc.tags, ["AI", "Prompts"]);
                assert.strictEqual(capturedDoc.user, "usr_100");
            } finally {
                Idea.create = originalCreate;
            }
        });

        it("getIdeas: enforces tenant isolation and sorts descending", async () => {
            const originalFind = Idea.find;
            let capturedFilter: any = null;
            let capturedSort: any = null;

            (Idea as any).find = (filter: any) => {
                capturedFilter = filter;
                return {
                    sort: (sortObj: any) => {
                        capturedSort = sortObj;
                        return Promise.resolve([
                            { _id: "i1", title: "Idea 1", user: "usr_100" },
                            { _id: "i2", title: "Idea 2", user: "usr_100" }
                        ]);
                    }
                };
            };

            let responseBody: any = null;
            const req: any = { user: { _id: "usr_100" } };
            const res: any = {
                status: () => ({ json: (d: any) => { responseBody = d; } }),
                json: (d: any) => { responseBody = d; }
            };

            try {
                await getIdeas(req, res);
                assert.strictEqual(capturedFilter.user, "usr_100");
                assert.deepStrictEqual(capturedSort, { createdAt: -1 });
                assert.strictEqual(responseBody.length, 2);
            } finally {
                Idea.find = originalFind;
            }
        });

        it("updateIdea: returns 404 when idea does not exist or user mismatch", async () => {
            const originalFindOne = Idea.findOne;
            (Idea as any).findOne = async () => null;

            let statusCode = 200;
            let responseBody: any = null;
            const req: any = {
                user: { _id: "usr_100" },
                params: { id: "non_existent_idea" },
                body: { title: "Updated" }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                await updateIdea(req, res);
                assert.strictEqual(statusCode, 404);
                assert.strictEqual(responseBody?.message, "Content idea not found.");
            } finally {
                Idea.findOne = originalFindOne;
            }
        });

        it("updateIdea: successfully transitions Kanban column and updates fields", async () => {
            let saved = false;
            const mockIdea: any = {
                _id: "idea_1",
                user: "usr_100",
                title: "Old Title",
                columnId: "backlog",
                tags: [],
                save: async () => { saved = true; }
            };

            const originalFindOne = Idea.findOne;
            (Idea as any).findOne = async () => mockIdea;

            let statusCode = 200;
            let responseBody: any = null;
            const req: any = {
                user: { _id: "usr_100" },
                params: { id: "idea_1" },
                body: {
                    title: "Brand New Title",
                    columnId: "ready",
                    tags: ["Urgent"]
                }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                await updateIdea(req, res);
                assert.strictEqual(statusCode, 200);
                assert.strictEqual(saved, true);
                assert.strictEqual(mockIdea.title, "Brand New Title");
                assert.strictEqual(mockIdea.columnId, "ready");
                assert.deepStrictEqual(mockIdea.tags, ["Urgent"]);
            } finally {
                Idea.findOne = originalFindOne;
            }
        });

        it("deleteIdea: deletes idea and returns 200 or 404", async () => {
            const originalFindOneAndDelete = Idea.findOneAndDelete;
            (Idea as any).findOneAndDelete = async (filter: any) => {
                if (filter._id === "idea_valid" && filter.user === "usr_100") {
                    return { _id: "idea_valid" };
                }
                return null;
            };

            let statusCode = 200;
            let responseBody: any = null;
            const req: any = {
                user: { _id: "usr_100" },
                params: { id: "idea_valid" }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                await deleteIdea(req, res);
                assert.strictEqual(statusCode, 200);
                assert.strictEqual(responseBody?.message, "Content idea deleted successfully.");

                // Test 404 path
                req.params.id = "idea_foreign";
                await deleteIdea(req, res);
                assert.strictEqual(statusCode, 404);
            } finally {
                Idea.findOneAndDelete = originalFindOneAndDelete;
            }
        });

        it("aiAssistantIdea: tests fallback grammar, longer, and shorter actions", async () => {
            const savedKey = process.env.GEMINI_API_KEY;
            process.env.GEMINI_API_KEY = "";

            let statusCode = 200;
            let responseBody: any = null;
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                // Test grammar action
                await aiAssistantIdea({ body: { content: "dont miss this im launching soon", action: "grammar" } } as any, res);
                assert.strictEqual(statusCode, 200);
                assert.ok(responseBody.modifiedContent.toLowerCase().includes("don't"));
                assert.ok(responseBody.modifiedContent.includes("I'm"));

                // Test longer action
                await aiAssistantIdea({ body: { content: "AI is reshaping marketing.", action: "longer" } } as any, res);
                assert.strictEqual(statusCode, 200);
                assert.ok(responseBody.modifiedContent.includes("Strategic Deep Dive"));
                assert.ok(responseBody.modifiedContent.includes("#ContentStrategy"));

                // Test shorter action
                await aiAssistantIdea({ body: { content: "Here is a long paragraph explaining complex workflows in detail.", action: "shorter" } } as any, res);
                assert.strictEqual(statusCode, 200);
                assert.ok(responseBody.modifiedContent.includes("Core Takeaway"));

                // Test invalid action
                await aiAssistantIdea({ body: { content: "Sample text", action: "invalid_action" } } as any, res);
                assert.strictEqual(statusCode, 400);
            } finally {
                process.env.GEMINI_API_KEY = savedKey;
            }
        });

        it("generateAiIdeas: validates input and returns 4 structured ideas via fallback", async () => {
            const savedKey = process.env.GEMINI_API_KEY;
            process.env.GEMINI_API_KEY = "";

            let statusCode = 200;
            let responseBody: any = null;
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                // Missing required params
                await generateAiIdeas({ body: {} } as any, res);
                assert.strictEqual(statusCode, 400);

                // Valid params with fallback engine
                await generateAiIdeas({ body: { businessType: "SaaS Dev", targetAudience: "Startups" } } as any, res);
                assert.strictEqual(statusCode, 200);
                assert.ok(Array.isArray(responseBody.ideas));
                assert.strictEqual(responseBody.ideas.length, 4);
                assert.ok(responseBody.ideas[0].title);
                assert.ok(responseBody.ideas[0].description);
            } finally {
                process.env.GEMINI_API_KEY = savedKey;
            }
        });
    });

    // -------------------------------------------------------------
    // Auth Controller & Password Management Suite
    // -------------------------------------------------------------
    describe("Auth Controller (Registration & Password Change)", () => {
        it("registerUser: normalizes email to lowercase and trims whitespace", async () => {
            const originalFindOne = User.findOne;
            const originalCreate = User.create;

            (User as any).findOne = async () => null;
            let capturedUserDoc: any = null;
            (User as any).create = async (doc: any) => {
                capturedUserDoc = doc;
                return {
                    _id: "usr_new_1",
                    name: doc.name,
                    email: doc.email,
                };
            };

            let statusCode = 200;
            let responseBody: any = null;
            const req: any = {
                body: {
                    name: "Alice Founder",
                    email: "   Alice.Founder@Example.COM   ",
                    password: "securePassword123"
                }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                await registerUser(req, res);
                assert.strictEqual(statusCode, 201);
                assert.strictEqual(capturedUserDoc.email, "alice.founder@example.com");
                assert.strictEqual(responseBody?.email, "alice.founder@example.com");
            } finally {
                User.findOne = originalFindOne;
                User.create = originalCreate;
            }
        });

        it("changePassword: validates password length and protects Google authProvider users", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            // Missing current or new password
            await changePassword({ user: { _id: "usr_1" }, body: { currentPassword: "" } } as any, res);
            assert.strictEqual(statusCode, 400);

            // Password length < 6
            await changePassword({ user: { _id: "usr_1" }, body: { currentPassword: "old", newPassword: "123" } } as any, res);
            assert.strictEqual(statusCode, 400);
            assert.strictEqual(responseBody?.message, "New password must be at least 6 characters.");

            // Google auth user rejection
            const originalFindById = User.findById;
            (User as any).findById = async () => ({
                _id: "usr_google",
                authProvider: "google",
                password: null
            });

            try {
                await changePassword({ user: { _id: "usr_google" }, body: { currentPassword: "pass", newPassword: "newSecurePassword123" } } as any, res);
                assert.strictEqual(statusCode, 400);
                assert.ok(responseBody?.message.includes("not available for accounts authenticated with Google"));
            } finally {
                User.findById = originalFindById;
            }
        });

        it("changePassword: successfully compares current password and hashes new password", async () => {
            const originalFindById = User.findById;
            const hashedOldPassword = await bcrypt.hash("currentSecretPassword", 10);
            let saved = false;

            const mockUser: any = {
                _id: "usr_email",
                authProvider: "email",
                password: hashedOldPassword,
                save: async () => { saved = true; }
            };
            (User as any).findById = async () => mockUser;

            let statusCode = 200;
            let responseBody: any = null;
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            try {
                // Incorrect current password
                await changePassword({
                    user: { _id: "usr_email" },
                    body: { currentPassword: "wrongPassword", newPassword: "brandNewPassword123" }
                } as any, res);
                assert.strictEqual(statusCode, 400);
                assert.strictEqual(responseBody?.message, "Incorrect current password.");

                // Correct current password
                await changePassword({
                    user: { _id: "usr_email" },
                    body: { currentPassword: "currentSecretPassword", newPassword: "brandNewPassword123" }
                } as any, res);
                assert.strictEqual(statusCode, 200);
                assert.strictEqual(saved, true);
                assert.strictEqual(responseBody?.message, "Password updated successfully!");

                // Verify new hash
                const isNewMatch = await bcrypt.compare("brandNewPassword123", mockUser.password);
                assert.strictEqual(isNewMatch, true);
            } finally {
                User.findById = originalFindById;
            }
        });
    });

    // -------------------------------------------------------------
    // Activity Controller Suite
    // -------------------------------------------------------------
    describe("Activity Controller", () => {
        it("getActivity: enforces user tenant isolation and limits to 10 events", async () => {
            const originalFind = ActivityLog.find;
            let capturedFilter: any = null;
            let capturedLimit: number = 0;

            (ActivityLog as any).find = (filter: any) => {
                capturedFilter = filter;
                return {
                    sort: () => ({
                        limit: (lim: number) => {
                            capturedLimit = lim;
                            return {
                                populate: () => Promise.resolve([
                                    { _id: "act_1", description: "Post published to Twitter" }
                                ])
                            };
                        }
                    })
                };
            };

            let responseBody: any = null;
            const req: any = { user: { _id: "usr_activity_100" } };
            const res: any = {
                json: (d: any) => { responseBody = d; },
                status: () => ({ json: (d: any) => { responseBody = d; } })
            };

            try {
                await getActivity(req, res);
                assert.strictEqual(capturedFilter.user, "usr_activity_100");
                assert.strictEqual(capturedLimit, 10);
                assert.strictEqual(responseBody.length, 1);
            } finally {
                ActivityLog.find = originalFind;
            }
        });
    });

    describe("Publish history", () => {
        it("lists one date per published post, keeps deleted posts, and only the user's own", async () => {
            const originals = { logs: ActivityLog.find, posts: Post.find };
            const filters: any[] = [];
            (ActivityLog as any).find = (filter: any) => {
                filters.push(filter);
                return { sort: () => ({ select: () => ({ lean: async () => [
                    { relatedPost: "deleted_post", createdAt: new Date("2027-01-01T10:00:00Z") },
                    { relatedPost: "p1", createdAt: new Date("2027-01-02T10:00:00Z") },
                    // A later log for the same post, for example an edited YouTube description
                    { relatedPost: "p1", createdAt: new Date("2027-02-05T10:00:00Z") }
                ] }) }) };
            };
            (Post as any).find = (filter: any) => {
                filters.push(filter);
                return { select: () => ({ lean: async () => [{ _id: "old_post", scheduledFor: new Date("2026-12-15T09:00:00Z") }] }) };
            };
            let body: any = null;
            try {
                await getPublishHistory({ user: { _id: "u1" } } as any, { json: (value: any) => { body = value; } } as any);
                assert.deepStrictEqual(body.dates.map((date: Date) => date.toISOString().slice(0, 10)), ["2026-12-15", "2027-01-01", "2027-01-02"]);
                assert.ok(filters.every((filter) => filter.user === "u1"));
                assert.strictEqual(filters[0].actionType, "POST_PUBLISHED");
            } finally {
                ActivityLog.find = originals.logs;
                Post.find = originals.posts;
            }
        });
    });

    // -------------------------------------------------------------
    // Platform Capabilities & Metadata Controller Suite
    // -------------------------------------------------------------
    describe("Platform Capabilities Controller", () => {
        it("getAllPlatforms: returns all registered platform capabilities array", () => {
            let responseBody: any = null;
            const res: any = { json: (d: any) => { responseBody = d; } };

            getAllPlatforms({} as any, res);
            assert.ok(Array.isArray(responseBody));
            assert.ok(responseBody.length >= 5);

            const yt = responseBody.find((p: any) => p.platformId === "youtube");
            assert.ok(yt);
            assert.strictEqual(yt.displayName, "YouTube");

            const tw = responseBody.find((p: any) => p.platformId === "twitter");
            assert.ok(tw);
            assert.strictEqual(tw.displayName, "Twitter / X");
        });

        it("getPlatformById: returns 404 for unknown platform and valid metadata for known platform", () => {
            let statusCode = 200;
            let responseBody: any = null;
            const res: any = {
                json: (d: any) => { responseBody = d; },
                status: (code: number) => {
                    statusCode = code;
                    return { json: (d: any) => { responseBody = d; } };
                }
            };

            // Unknown platform
            getPlatformById({ params: { platform: "nonexistent_platform" } } as any, res);
            assert.strictEqual(statusCode, 404);

            // Known platform: YouTube
            getPlatformById({ params: { platform: "youtube" } } as any, res);
            assert.strictEqual(responseBody?.displayName, "YouTube");
            assert.strictEqual(responseBody?.maxCharacters, 5000);
            assert.strictEqual(responseBody?.supportedMediaTypes?.includes("video"), true);
        });
    });
});
