import { describe, it } from "node:test";
import assert from "node:assert";
import { generateCaptionVariations } from "../controllers/generationController.js";

describe("One-Click AI Caption Variations Suite", () => {
    it("returns 400 error when prompt and content are missing", async () => {
        let statusCode = 0;
        let responseData: any = null;
        const req: any = {
            body: {}
        };
        const res: any = {
            status: (code: number) => {
                statusCode = code;
                return {
                    json: (data: any) => { responseData = data; }
                };
            }
        };

        await generateCaptionVariations(req, res);
        assert.strictEqual(statusCode, 400);
        assert.ok(responseData.message.includes("Topic or prompt is required"));
    });

    it("generates 3 distinct hook variations (Story-Driven, Question-First, Contrarian Insight)", async () => {
        let statusCode = 0;
        let responseData: any = null;
        const req: any = {
            body: {
                prompt: "Building SaaS products with AI in 2026",
                tone: "Visionary"
            }
        };
        const res: any = {
            status: (code: number) => {
                statusCode = code;
                return {
                    json: (data: any) => { responseData = data; }
                };
            }
        };

        await generateCaptionVariations(req, res);
        assert.strictEqual(statusCode, 200);
        assert.strictEqual(responseData.topic, "Building SaaS products with AI in 2026");
        assert.ok(Array.isArray(responseData.variations));
        assert.strictEqual(responseData.variations.length, 3);

        const angles = responseData.variations.map((v: any) => v.angle);
        assert.ok(angles.includes("Story-Driven"));
        assert.ok(angles.includes("Question-First"));
        assert.ok(angles.includes("Contrarian Insight"));

        for (const variation of responseData.variations) {
            assert.ok(variation.hook && variation.hook.length > 10, "Hook should be non-empty");
            assert.ok(variation.content && variation.content.length > 30, "Content should be detailed");
        }
    });
});
