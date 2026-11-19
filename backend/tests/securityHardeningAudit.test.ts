import { describe, it } from "node:test";
import assert from "node:assert";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { securityHeadersMiddleware } from "../middlewares/securityHeadersMiddleware.js";
import { protect, AuthRequest } from "../middlewares/authMiddleware.js";
import { registerUser, loginUser, changePassword } from "../controllers/authController.js";
import { deletePost, getPostAnalytics, reschedulePost } from "../controllers/postController.js";
import { deleteGeneration, generateCaptionVariations, generatePost } from "../controllers/generationController.js";
import { disconnectAccount, getAccountHealth, searchInstagramAudio } from "../controllers/accountController.js";
import { updateIdea, deleteIdea, aiAssistantIdea, generateAiIdeas } from "../controllers/ideaController.js";
import { editYoutubePostDescription } from "../services/social/platforms/youtube/youtubeController.js";

const createMockRes = () => {
    let statusCode = 200;
    let responseBody: any = null;
    const headers: Record<string, string> = {};

    const res: any = {
        setHeader: (name: string, value: string) => {
            headers[name.toLowerCase()] = value;
            return res;
        },
        header: (name: string, value: string) => {
            headers[name.toLowerCase()] = value;
            return res;
        },
        status: (code: number) => {
            statusCode = code;
            return res;
        },
        json: (data: any) => {
            responseBody = data;
            return res;
        },
        send: (data: any) => {
            responseBody = data;
            return res;
        },
        getHeader: (name: string) => headers[name.toLowerCase()],
        getStatusCode: () => statusCode,
        getBody: () => responseBody,
        getHeaders: () => headers,
    };
    return res;
};

describe("Cloudflare Security Audit & Hardening Test Suite", () => {
    const TEST_JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_key_12345";
    process.env.JWT_SECRET = TEST_JWT_SECRET;

    describe("Domain 1: HTTP Protocol, Fingerprinting & Response Security Headers", () => {
        it("securityHeadersMiddleware sets all mandatory security headers on response", () => {
            const req: any = { method: "GET", url: "/health", headers: {} };
            const res = createMockRes();
            let nextCalled = false;

            securityHeadersMiddleware(req, res, () => { nextCalled = true; });

            assert.strictEqual(nextCalled, true);
            assert.strictEqual(res.getHeader("X-Content-Type-Options"), "nosniff");
            assert.strictEqual(res.getHeader("X-Frame-Options"), "DENY");
            assert.strictEqual(res.getHeader("Strict-Transport-Security"), "max-age=31536000; includeSubDomains");
            assert.strictEqual(res.getHeader("Referrer-Policy"), "strict-origin-when-cross-origin");
            assert.strictEqual(res.getHeader("Permissions-Policy"), "geolocation=(), camera=(), microphone=()");
        });
    });

    describe("Domain 2: Type Confusion & NoSQL Injection Defense (Auth Controller)", () => {
        it("registerUser: rejects non-string object email payload with 400", async () => {
            const req: any = {
                body: {
                    name: "Alice",
                    email: { $gt: "" },
                    password: "password123"
                }
            };
            const res = createMockRes();

            await registerUser(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.ok(res.getBody()?.message?.includes("valid string fields"));
        });

        it("registerUser: rejects non-string object password payload with 400", async () => {
            const req: any = {
                body: {
                    name: "Alice",
                    email: "alice@example.com",
                    password: { $ne: null }
                }
            };
            const res = createMockRes();

            await registerUser(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.ok(res.getBody()?.message?.includes("valid string fields"));
        });

        it("loginUser: rejects non-string object email payload with 400", async () => {
            const req: any = {
                body: {
                    email: { $gt: "" },
                    password: "password123"
                }
            };
            const res = createMockRes();

            await loginUser(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.ok(res.getBody()?.message?.includes("valid email and password strings"));
        });

        it("loginUser: rejects non-string object password payload with 400", async () => {
            const req: any = {
                body: {
                    email: "user@example.com",
                    password: { $gt: "" }
                }
            };
            const res = createMockRes();

            await loginUser(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.ok(res.getBody()?.message?.includes("valid email and password strings"));
        });

        it("changePassword: rejects non-string object currentPassword payload with 400", async () => {
            const req: any = {
                user: { _id: new mongoose.Types.ObjectId() },
                body: {
                    currentPassword: { $gt: "" },
                    newPassword: "newpassword123"
                }
            };
            const res = createMockRes();

            await changePassword(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.ok(res.getBody()?.message?.includes("both current and new password strings"));
        });
    });

    describe("Domain 3: Route Parameter Validation & ObjectId Integrity", () => {
        const dummyUser = { _id: new mongoose.Types.ObjectId() };
        const invalidId = "invalid_non_hex_object_id_99";

        it("deletePost: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, user: dummyUser };
            const res = createMockRes();

            await deletePost(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid post ID format.");
        });

        it("getPostAnalytics: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, query: {}, user: dummyUser };
            const res = createMockRes();

            await getPostAnalytics(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid post ID format.");
        });

        it("reschedulePost: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = {
                params: { id: invalidId },
                body: { scheduledFor: new Date().toISOString() },
                user: dummyUser
            };
            const res = createMockRes();

            await reschedulePost(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid post ID format.");
        });

        it("deleteGeneration: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, user: dummyUser };
            const res = createMockRes();

            await deleteGeneration(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid generation ID format.");
        });

        it("disconnectAccount: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, user: dummyUser };
            const res = createMockRes();

            await disconnectAccount(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid account ID format.");
        });

        it("getAccountHealth: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, user: dummyUser };
            const res = createMockRes();

            await getAccountHealth(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid account ID format.");
        });

        it("searchInstagramAudio: cleanly rejects malformed targetId with 400", async () => {
            const req: any = { params: { id: invalidId }, query: {}, user: dummyUser };
            const res = createMockRes();

            await searchInstagramAudio(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid account ID format.");
        });

        it("updateIdea: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, body: { title: "Test" }, user: dummyUser };
            const res = createMockRes();

            await updateIdea(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid idea ID format.");
        });

        it("deleteIdea: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, user: dummyUser };
            const res = createMockRes();

            await deleteIdea(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid idea ID format.");
        });

        it("editYoutubePostDescription: cleanly rejects malformed ObjectId with 400", async () => {
            const req: any = { params: { id: invalidId }, body: { content: "New description" }, user: dummyUser };
            const res = createMockRes();

            await editYoutubePostDescription(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Invalid post ID format.");
        });
    });

    describe("Domain 4: JWT Token Payload Integrity", () => {
        it("protect middleware: rejects token signed with non-ObjectId string payload", async () => {
            const nonObjectIdToken = jwt.sign({ id: "malformed-not-an-objectid" }, TEST_JWT_SECRET);
            const req: any = { headers: { authorization: `Bearer ${nonObjectIdToken}` } };
            const res = createMockRes();
            let nextCalled = false;

            await protect(req as AuthRequest, res, () => { nextCalled = true; });

            assert.strictEqual(res.getStatusCode(), 401);
            assert.strictEqual(res.getBody()?.code, "INVALID_TOKEN");
            assert.strictEqual(nextCalled, false);
        });

        it("protect middleware: rejects token signed with object id payload", async () => {
            const nonObjectIdToken = jwt.sign({ id: { admin: true } }, TEST_JWT_SECRET);
            const req: any = { headers: { authorization: `Bearer ${nonObjectIdToken}` } };
            const res = createMockRes();
            let nextCalled = false;

            await protect(req as AuthRequest, res, () => { nextCalled = true; });

            assert.strictEqual(res.getStatusCode(), 401);
            assert.strictEqual(res.getBody()?.code, "INVALID_TOKEN");
            assert.strictEqual(nextCalled, false);
        });
    });

    describe("Domain 5: AI / LLM Guardrails & Prompt Injection Defense", () => {
        it("generateCaptionVariations: rejects non-string topic/prompt with 400", async () => {
            const req: any = {
                body: { prompt: { $gt: "" } },
                user: { _id: new mongoose.Types.ObjectId() }
            };
            const res = createMockRes();

            await generateCaptionVariations(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.ok(res.getBody()?.message?.includes("Topic or prompt is required"));
        });

        it("generateCaptionVariations: caps oversized prompt to 1,000 characters cleanly", async () => {
            const origKey = process.env.GEMINI_API_KEY;
            delete process.env.GEMINI_API_KEY;
            try {
                const oversizedPrompt = "A".repeat(3000);
                const req: any = {
                    body: { prompt: oversizedPrompt, tone: "Professional" },
                    user: { _id: new mongoose.Types.ObjectId() }
                };
                const res = createMockRes();

                await generateCaptionVariations(req, res);

                assert.strictEqual(res.getStatusCode(), 200);
                const variations = res.getBody()?.variations;
                assert.strictEqual(variations?.length, 3);
                assert.ok(res.getBody()?.topic?.length <= 1000);
            } finally {
                process.env.GEMINI_API_KEY = origKey;
            }
        });

        it("generatePost: rejects non-string prompt with 400", async () => {
            const req: any = {
                body: { prompt: { $ne: null } },
                user: { _id: new mongoose.Types.ObjectId() }
            };
            const res = createMockRes();

            await generatePost(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.strictEqual(res.getBody()?.message, "Prompt is required.");
        });

        it("aiAssistantIdea: rejects non-string content or action with 400", async () => {
            const req: any = {
                body: { content: { $gt: "" }, action: "grammar" },
                user: { _id: new mongoose.Types.ObjectId() }
            };
            const res = createMockRes();

            await aiAssistantIdea(req, res);

            assert.strictEqual(res.getStatusCode(), 400);
            assert.ok(res.getBody()?.message?.includes("Content and action are required and must be strings"));
        });

        it("generateAiIdeas: handles non-string object input by falling back to safe defaults", async () => {
            const origKey = process.env.GEMINI_API_KEY;
            delete process.env.GEMINI_API_KEY;
            try {
                const req: any = {
                    body: {
                        businessType: { $gt: "" },
                        targetAudience: { $gt: "" },
                        topic: "E-Commerce Growth"
                    },
                    user: { _id: new mongoose.Types.ObjectId() }
                };
                const res = createMockRes();

                await generateAiIdeas(req, res);

                assert.strictEqual(res.getStatusCode(), 200);
                const ideas = res.getBody()?.ideas;
                assert.strictEqual(ideas?.length, 4);
            } finally {
                process.env.GEMINI_API_KEY = origKey;
            }
        });
    });
});
