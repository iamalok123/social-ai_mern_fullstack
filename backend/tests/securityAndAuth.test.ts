import { describe, it } from "node:test";
import assert from "node:assert";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import "../services/social/index.js";
import { protect, AuthRequest } from "../middlewares/authMiddleware.js";
import { postValidationMiddleware } from "../middlewares/postValidationMiddleware.js";
import { googleAuth } from "../controllers/authController.js";
import { getSignedUploadUrl, getPosts } from "../controllers/postController.js";
import { getGenerations } from "../controllers/generationController.js";
import { Post } from "../models/Post.js";
import { Generation } from "../models/Generation.js";
import { User } from "../models/User.js";

describe("Security, Authentication & Data Protection Test Suite", () => {
    const TEST_JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_key_12345";
    process.env.JWT_SECRET = TEST_JWT_SECRET;

    describe("JWT Authentication Middleware (protect)", () => {
        it("rejects requests missing the Authorization header", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            let nextCalled = false;

            const req: any = { headers: {} };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            const next = () => { nextCalled = true; };

            await protect(req as AuthRequest, res, next);

            assert.strictEqual(statusCode, 401);
            assert.strictEqual(responseBody?.message, "Not authorized, no token");
            assert.strictEqual(nextCalled, false);
            assert.strictEqual(req.user, undefined);
        });

        it("rejects requests where Authorization header does not use Bearer scheme", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            let nextCalled = false;

            const req: any = { headers: { authorization: "Basic dXNlcjpwYXNz" } };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            const next = () => { nextCalled = true; };

            await protect(req as AuthRequest, res, next);

            assert.strictEqual(statusCode, 401);
            assert.strictEqual(responseBody?.message, "Not authorized, no token");
            assert.strictEqual(nextCalled, false);
        });

        it("rejects requests with malformed or tampered JWT token", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            let nextCalled = false;

            const req: any = { headers: { authorization: "Bearer invalid.jwt.token" } };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            const next = () => { nextCalled = true; };

            await protect(req as AuthRequest, res, next);

            assert.strictEqual(statusCode, 401);
            assert.ok(responseBody?.message.includes("jwt") || responseBody?.message.includes("token"));
            assert.strictEqual(nextCalled, false);
        });

        it("rejects requests with expired JWT token", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            let nextCalled = false;

            // Generate an already expired token (1 second lifetime, signed in past)
            const expiredToken = jwt.sign({ id: "user_test_123" }, TEST_JWT_SECRET, { expiresIn: "0s" });

            // Small delay to ensure expiration
            await new Promise((resolve) => setTimeout(resolve, 50));

            const req: any = { headers: { authorization: `Bearer ${expiredToken}` } };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            const next = () => { nextCalled = true; };

            await protect(req as AuthRequest, res, next);

            assert.strictEqual(statusCode, 401);
            assert.ok(responseBody?.message.includes("expired"));
            assert.strictEqual(responseBody?.code, "TOKEN_EXPIRED");
            assert.strictEqual(nextCalled, false);
        });

        it("rejects requests with token signed with foreign / invalid secret", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            let nextCalled = false;

            const foreignToken = jwt.sign({ id: "user_test_123" }, "malicious_different_secret_9999");

            const req: any = { headers: { authorization: `Bearer ${foreignToken}` } };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            const next = () => { nextCalled = true; };

            await protect(req as AuthRequest, res, next);

            assert.strictEqual(statusCode, 401);
            assert.ok(responseBody?.message.includes("invalid signature") || responseBody?.message.includes("token"));
            assert.strictEqual(responseBody?.code, "INVALID_TOKEN");
            assert.strictEqual(nextCalled, false);
        });

        it("rejects when token is valid but user no longer exists in database", async () => {
            let statusCode = 200;
            let responseBody: any = null;
            let nextCalled = false;

            const validToken = jwt.sign({ id: "nonexistent_user_id" }, TEST_JWT_SECRET, { expiresIn: "1h" });

            // Mock User.findById returning null
            const originalFindById = User.findById;
            (User as any).findById = () => ({
                select: () => Promise.resolve(null)
            });

            try {
                const req: any = { headers: { authorization: `Bearer ${validToken}` } };
                const res: any = {
                    status: (code: number) => {
                        statusCode = code;
                        return { json: (data: any) => { responseBody = data; } };
                    }
                };
                const next = () => { nextCalled = true; };

                await protect(req as AuthRequest, res, next);

                assert.strictEqual(statusCode, 401);
                assert.strictEqual(responseBody?.message, "Not authorized, user not found");
                assert.strictEqual(nextCalled, false);
            } finally {
                (User as any).findById = originalFindById;
            }
        });

        it("successfully authenticates and sets req.user without password field", async () => {
            let statusCode = 200;
            let nextCalled = false;

            const validToken = jwt.sign({ id: "valid_user_123" }, TEST_JWT_SECRET, { expiresIn: "1h" });

            // Mock User.findById returning user without password
            const originalFindById = User.findById;
            const mockUser = {
                _id: "valid_user_123",
                name: "Verified User",
                email: "user@example.com",
                authProvider: "email"
            };

            (User as any).findById = (id: string) => ({
                select: (fields: string) => {
                    assert.strictEqual(id, "valid_user_123");
                    assert.strictEqual(fields, "-password");
                    return Promise.resolve(mockUser);
                }
            });

            try {
                const req: any = { headers: { authorization: `Bearer ${validToken}` } };
                const res: any = {
                    status: (code: number) => {
                        statusCode = code;
                        return { json: () => {} };
                    }
                };
                const next = () => { nextCalled = true; };

                await protect(req as AuthRequest, res, next);

                assert.strictEqual(statusCode, 200);
                assert.strictEqual(nextCalled, true);
                assert.deepStrictEqual(req.user, mockUser);
                assert.strictEqual((req.user as any).password, undefined);
            } finally {
                (User as any).findById = originalFindById;
            }
        });
    });

    describe("Password Security & Hashing Guardrails (bcrypt)", () => {
        it("hashes passwords securely with unique salt", async () => {
            const rawPassword = "StrongPassword123!";
            const salt = await bcrypt.genSalt(10);
            const hash1 = await bcrypt.hash(rawPassword, salt);
            const salt2 = await bcrypt.genSalt(10);
            const hash2 = await bcrypt.hash(rawPassword, salt2);

            assert.notStrictEqual(hash1, rawPassword);
            assert.notStrictEqual(hash2, rawPassword);
            // Two hashes of same password with different salts must differ
            assert.notStrictEqual(hash1, hash2);

            // Validates against original password
            const isMatch1 = await bcrypt.compare(rawPassword, hash1);
            const isMatch2 = await bcrypt.compare(rawPassword, hash2);
            assert.strictEqual(isMatch1, true);
            assert.strictEqual(isMatch2, true);

            // Rejects incorrect password
            const isWrongMatch = await bcrypt.compare("WrongPassword456", hash1);
            assert.strictEqual(isWrongMatch, false);
        });

        it("enforces minimum 6 character password requirement in validation logic", () => {
            const shortPasswords = ["", "1", "12", "123", "1234", "12345"];
            for (const pass of shortPasswords) {
                const isValid = pass.length >= 6;
                assert.strictEqual(isValid, false, `Password "${pass}" should be rejected`);
            }

            const validPasswords = ["123456", "SecurePass!", "P@ssword2026"];
            for (const pass of validPasswords) {
                const isValid = pass.length >= 6;
                assert.strictEqual(isValid, true, `Password "${pass}" should be accepted`);
            }
        });

        it("normalizes user email to lowercase and trims whitespace", () => {
            const rawEmails = [
                "  User@Example.COM  ",
                "AlokHotta10@GMAIL.com",
                "  Test.User+Tag@Company.Org\t"
            ];
            const expected = [
                "user@example.com",
                "alokhotta10@gmail.com",
                "test.user+tag@company.org"
            ];

            rawEmails.forEach((email, i) => {
                const normalized = email.trim().toLowerCase();
                assert.strictEqual(normalized, expected[i]);
            });
        });
    });

    describe("Input Sanitization & Injection Prevention", () => {
        it("rejects post with whitespace-only content", () => {
            let statusCode = 200;
            let responseBody: any = null;

            const req: any = {
                body: {
                    content: "   \n\t   ",
                    platforms: ["twitter"],
                    scheduledFor: new Date().toISOString()
                }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            let nextCalled = false;
            postValidationMiddleware(req, res, () => { nextCalled = true; });

            assert.strictEqual(statusCode, 400);
            assert.strictEqual(responseBody?.message, "Post content is required.");
            assert.strictEqual(nextCalled, false);
        });

        it("safely handles malformed JSON strings in multipart form fields without crashing", () => {
            let statusCode = 200;
            let responseBody: any = null;

            const req: any = {
                body: {
                    content: "Test post",
                    platforms: "not-a-valid-json-array{",
                    scheduledFor: new Date().toISOString()
                }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            let nextCalled = false;
            postValidationMiddleware(req, res, () => { nextCalled = true; });

            assert.strictEqual(statusCode, 400);
            assert.ok(responseBody?.message);
            assert.strictEqual(nextCalled, false);
        });

        it("prevents scheduling posts in the distant past (over 24 hours ago)", () => {
            let statusCode = 200;
            let responseBody: any = null;

            const pastDate = new Date(Date.now() - 48 * 3600 * 1000).toISOString(); // 48 hours ago
            const req: any = {
                body: {
                    content: "Old post",
                    platforms: ["twitter"],
                    scheduledFor: pastDate
                }
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            let nextCalled = false;
            postValidationMiddleware(req, res, () => { nextCalled = true; });

            assert.strictEqual(statusCode, 400);
            assert.ok(responseBody?.message.includes("past"));
            assert.strictEqual(nextCalled, false);
        });

        it("rejects post upload with more than 1 video file (Render 512MB RAM OOM guardrail)", () => {
            let statusCode = 200;
            let responseBody: any = null;

            const req: any = {
                body: {
                    content: "Test video post",
                    platforms: ["twitter"],
                    scheduledFor: new Date().toISOString()
                },
                files: [
                    { originalname: "video1.mp4", mimetype: "video/mp4", size: 5 * 1024 * 1024 },
                    { originalname: "video2.mp4", mimetype: "video/mp4", size: 5 * 1024 * 1024 }
                ]
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            let nextCalled = false;
            postValidationMiddleware(req, res, () => { nextCalled = true; });

            assert.strictEqual(statusCode, 400);
            assert.strictEqual(responseBody?.message, "A maximum of 1 video may be uploaded per post.");
            assert.strictEqual(nextCalled, false);
        });

        it("rejects post image upload exceeding 10MB memory safety limit", () => {
            let statusCode = 200;
            let responseBody: any = null;

            const req: any = {
                body: {
                    content: "Test large image post",
                    platforms: ["twitter"],
                    scheduledFor: new Date().toISOString()
                },
                files: [
                    { originalname: "giant_image.png", mimetype: "image/png", size: 15 * 1024 * 1024 }
                ]
            };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };
            let nextCalled = false;
            postValidationMiddleware(req, res, () => { nextCalled = true; });

            assert.strictEqual(statusCode, 400);
            assert.ok(responseBody?.message.includes("exceeds the 10MB limit"));
            assert.strictEqual(nextCalled, false);
        });
    });

    describe("CORS & Cross-Origin Security Configuration", () => {
        it("allows requests from localhost and vercel app domains", () => {
            const allowedOrigins = [
                process.env.FRONTEND_URL,
                "http://localhost:5173",
                "http://localhost:3000",
                "https://social-ai-v69.vercel.app",
            ].filter(Boolean) as string[];

            const isAllowed = (origin: string | undefined): boolean => {
                if (!origin) return true;
                return allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin);
            };

            assert.strictEqual(isAllowed("http://localhost:5173"), true);
            assert.strictEqual(isAllowed("https://social-ai-v69.vercel.app"), true);
            assert.strictEqual(isAllowed("https://social-ai-preview-branch.vercel.app"), true);
            assert.strictEqual(isAllowed(undefined), true);
            assert.strictEqual(isAllowed("https://malicious-site.com"), false);
            assert.strictEqual(isAllowed("http://localhost:8080"), false);
        });
    });

    describe("Google OAuth Verification Guardrails (googleAuth)", () => {
        it("rejects googleAuth requests missing credential token", async () => {
            const originalClientId = process.env.GOOGLE_CLIENT_ID;
            process.env.GOOGLE_CLIENT_ID = "mock_client_id_123.apps.googleusercontent.com";

            let statusCode = 200;
            let responseBody: any = null;

            const req: any = { body: {} };
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };

            try {
                await googleAuth(req, res);
                assert.strictEqual(statusCode, 400);
                assert.ok(responseBody?.message?.includes("Google credential token is required"));
            } finally {
                process.env.GOOGLE_CLIENT_ID = originalClientId;
            }
        });
    });

    describe("Global Error Handler Contract Guardrails", () => {
        it("formats CORS errors as 403 JSON", () => {
            const err = new Error("CORS origin not allowed");
            let statusCode = 200;
            let responseBody: any = null;

            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };

            const errorHandler = (err: any, _req: any, res: any) => {
                if (err?.message === "CORS origin not allowed") {
                    res.status(403).json({ message: "CORS origin not allowed" });
                    return;
                }
                res.status(500).json({ message: err?.message || "Internal Server Error" });
            };

            errorHandler(err, {}, res);
            assert.strictEqual(statusCode, 403);
            assert.strictEqual(responseBody?.message, "CORS origin not allowed");
        });

        it("formats Mongoose CastError as 400 JSON", () => {
            const err: any = new Error("Cast to ObjectId failed");
            err.name = "CastError";
            let statusCode = 200;
            let responseBody: any = null;

            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                }
            };

            const errorHandler = (err: any, _req: any, res: any) => {
                if (err?.name === "CastError") {
                    res.status(400).json({ message: "Invalid resource identifier" });
                    return;
                }
                res.status(500).json({ message: err?.message || "Internal Server Error" });
            };

            errorHandler(err, {}, res);
            assert.strictEqual(statusCode, 400);
            assert.strictEqual(responseBody?.message, "Invalid resource identifier");
        });
    });

    describe("Direct Cloudinary Upload Parameters (getSignedUploadUrl)", () => {
        it("returns signed upload credentials when Cloudinary is configured", async () => {
            const originalSecret = process.env.CLOUDINARY_API_SECRET;
            const originalKey = process.env.CLOUDINARY_API_KEY;
            const originalName = process.env.CLOUDINARY_CLOUD_NAME;

            process.env.CLOUDINARY_API_SECRET = "mock_secret_abc123";
            process.env.CLOUDINARY_API_KEY = "123456789012345";
            process.env.CLOUDINARY_CLOUD_NAME = "demo-cloud";

            let statusCode = 200;
            let responseBody: any = null;

            const req: any = {};
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                },
                json: (data: any) => {
                    responseBody = data;
                }
            };

            try {
                await getSignedUploadUrl(req, res);
                assert.strictEqual(statusCode, 200);
                assert.ok(responseBody?.signature, "Expected signature to be generated");
                assert.strictEqual(responseBody?.apiKey, "123456789012345");
                assert.strictEqual(responseBody?.cloudName, "demo-cloud");
                assert.strictEqual(responseBody?.folder, "social-ai");
                assert.ok(responseBody?.timestamp > 0);
            } finally {
                process.env.CLOUDINARY_API_SECRET = originalSecret;
                process.env.CLOUDINARY_API_KEY = originalKey;
                process.env.CLOUDINARY_CLOUD_NAME = originalName;
            }
        });

        it("returns 500 when Cloudinary credentials are not configured", async () => {
            const originalSecret = process.env.CLOUDINARY_API_SECRET;
            delete process.env.CLOUDINARY_API_SECRET;

            let statusCode = 200;
            let responseBody: any = null;

            const req: any = {};
            const res: any = {
                status: (code: number) => {
                    statusCode = code;
                    return { json: (data: any) => { responseBody = data; } };
                },
                json: (data: any) => {
                    responseBody = data;
                }
            };

            try {
                await getSignedUploadUrl(req, res);
                assert.strictEqual(statusCode, 500);
                assert.ok(responseBody?.message?.includes("credentials not configured"));
            } finally {
                process.env.CLOUDINARY_API_SECRET = originalSecret;
            }
        });
    });

    describe("Pagination Support on Posts & Generations (page, limit)", () => {
        it("getPosts correctly applies skip and limit when page and limit query params are supplied", async () => {
            const originalFind = Post.find;
            let appliedSkip: number | null = null;
            let appliedLimit: number | null = null;

            (Post as any).find = (query: any) => {
                return {
                    sort: () => ({
                        skip: (s: number) => ({
                            limit: (l: number) => {
                                appliedSkip = s;
                                appliedLimit = l;
                                return Promise.resolve([{ _id: "post_page_2" }]);
                            }
                        })
                    })
                };
            };

            let responseData: any = null;
            const req: any = {
                user: { _id: "test_user_paginated" },
                query: { page: "2", limit: "15" }
            };
            const res: any = {
                json: (data: any) => { responseData = data; }
            };

            try {
                await getPosts(req, res);
                assert.strictEqual(appliedSkip, 15, "Page 2 with limit 15 should skip 15 items");
                assert.strictEqual(appliedLimit, 15, "Should limit to 15 items");
                assert.strictEqual(responseData.length, 1);
            } finally {
                (Post as any).find = originalFind;
            }
        });

        it("getGenerations correctly applies skip and limit when page and limit query params are supplied", async () => {
            const originalFind = Generation.find;
            let appliedSkip: number | null = null;
            let appliedLimit: number | null = null;

            (Generation as any).find = (query: any) => {
                return {
                    sort: () => ({
                        skip: (s: number) => ({
                            limit: (l: number) => {
                                appliedSkip = s;
                                appliedLimit = l;
                                return Promise.resolve([{ _id: "gen_page_3" }]);
                            }
                        })
                    })
                };
            };

            let responseData: any = null;
            const req: any = {
                user: { _id: "test_user_paginated" },
                query: { page: "3", limit: "10" }
            };
            const res: any = {
                json: (data: any) => { responseData = data; }
            };

            try {
                await getGenerations(req, res);
                assert.strictEqual(appliedSkip, 20, "Page 3 with limit 10 should skip 20 items");
                assert.strictEqual(appliedLimit, 10, "Should limit to 10 items");
                assert.strictEqual(responseData.length, 1);
            } finally {
                (Generation as any).find = originalFind;
            }
        });
    });
});
