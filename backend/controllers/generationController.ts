import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/authMiddleware.js";
import { AiUnavailableError, askAi, hasAiKey, parseJson } from "../services/ai/gemini.js";
import { describeCreator } from "../services/ai/creatorProfile.js";
import { HONESTY_RULES } from "../services/ai/writingRules.js";
import { cloudinary } from "../config/cloudinary.js";
import { Generation } from "../models/Generation.js";
import { Post } from "../models/Post.js";
import { generateAIImage } from "../services/imageGenService.js";

const themeStyleMap: Record<string, string> = {
    professional: "clean, corporate, minimalist studio photography style, high-end visual aesthetic",
    creative: "vibrant artistic style, rich color palette, dynamic composition, creative visual storytelling",
    funny: "bold comic-style illustration, vibrant colors, humorous exaggerated visual style",
    minimalist: "flat design, soft pastel colors, plenty of negative space, elegant minimalist art",
    excited: "energetic bright neon aesthetic, high dynamic action style, vivid electric visual style",
    meme: "bold comic-style illustration, vibrant colors, humorous exaggerated style",
    cyberpunk: "neon-lit futuristic cyberpunk aesthetic, high contrast, glowing digital artwork",
};

/**
 * Constructs a context-aware, structured visual prompt for image generation
 * models based on Gemini's visual scene description, generated post content, and target tone.
 */
function buildSocialMediaImagePrompt(aiVisualScene: string, postContent: string, tone?: string): string {
    const toneKey = (tone || "professional").toLowerCase();
    const styleSuffix = themeStyleMap[toneKey] || themeStyleMap.professional;

    const cleanedContent = postContent.replace(/[\r\n]+/g, " ").replace(/#\w+/g, "").trim();
    const keySentence = cleanedContent.split(/(?<=[.!?])\s+/)[0] || cleanedContent;
    const contextSnippet = keySentence.slice(0, 140);

    const cleanScene = (aiVisualScene || contextSnippet)
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .replace(/["{}]/g, "")
        .trim();

    return `Social media visual hero illustration: ${cleanScene}. Inspired by post topic: "${contextSnippet}". Style: ${styleSuffix}, 8k resolution, cinematic lighting, perfectly framed 1:1 square composition, vibrant aesthetic, highly detailed, professional social media graphic.`;
}

/**
 * Helper to extract Cloudinary public_id from a secure_url
 */
function extractCloudinaryPublicId(url: string): string | null {
    if (!url || !url.includes("cloudinary.com")) return null;
    try {
        const parts = url.split("/upload/");
        if (parts.length < 2) return null;
        const pathAfterUpload = parts[1];
        const pathWithoutVersion = pathAfterUpload.replace(/^v\d+\//, "");
        const lastDotIndex = pathWithoutVersion.lastIndexOf(".");
        return lastDotIndex !== -1 ? pathWithoutVersion.substring(0, lastDotIndex) : pathWithoutVersion;
    } catch {
        return null;
    }
}

// Generate 3 distinct hook variations (Story-driven, Question-first, Contrarian insight)
// POST /api/posts/generate-variations
export const generateCaptionVariations = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { prompt, tone, content: existingContent } = req.body;
        const rawTopic = prompt || existingContent;

        if (!rawTopic || typeof rawTopic !== "string" || !rawTopic.trim()) {
            res.status(400).json({ message: "Topic or prompt is required to generate variations." });
            return;
        }

        // Defensive sanitization: cap length and strip ASCII control chars
        const topic = rawTopic.trim().slice(0, 1000).replace(/[\u0000-\u001F\u007F-\u009F]/g, "");

        let variations: Array<{ angle: string; hook: string; content: string }> = [];

        if (hasAiKey()) {
            variations = await askAi(
                `Write three versions of a social media post about: "${topic}".
Tone: ${tone || "Professional"}.
${describeCreator(req.user?.creatorProfile)}
Each version opens in a different way:
1. "Story-Driven": opens with a scene or moment the reader knows.
2. "Question-First": opens with a question that makes the reader think.
3. "Contrarian Insight": opens by challenging a common belief about the topic.

${HONESTY_RULES}

Return a JSON object with the key "variations": an array of three objects with "angle" (the name above),
"hook" (the opening, one or two sentences) and "content" (the whole post of 80 to 150 words, starting with that hook, with up to three hashtags at the end).`,
                (reply) => {
                    const list = parseJson(reply)?.variations;
                    return Array.isArray(list) && list.length > 0 && list.every((entry) => entry?.hook && entry?.content) ? list : null;
                }
            );
        }

        // Sample output for installations without an AI key. A failed request is reported as an error instead.
        if (variations.length === 0) {
            console.log("ℹ️ [VARIATIONS GEN] Generating variations via deterministic fallback engine");
            const cleanTopic = topic.trim();

            variations = [
                {
                    angle: "Story-Driven",
                    hook: `Three years ago, I completely misunderstood how ${cleanTopic} works. Here is the hard lesson that changed everything:`,
                    content: `Three years ago, I completely misunderstood how ${cleanTopic} works. Here is the hard lesson that changed everything:\n\nWhen we first began exploring ${cleanTopic}, we thought working harder was the answer. But true leverage came from building repeatable systems and listening closely to direct feedback.\n\nToday, applying structured principles to ${cleanTopic} consistently delivers 10x better results with half the friction.\n\nNever underestimate the compound interest of getting the fundamentals right.\n\n#GrowthStory #${tone || "Strategy"} #LearningJourney`
                },
                {
                    angle: "Question-First",
                    hook: `What if the biggest obstacle in your approach to ${cleanTopic} is a belief you haven't questioned in months?`,
                    content: `What if the biggest obstacle in your approach to ${cleanTopic} is a belief you haven't questioned in months?\n\nMost practitioners treat ${cleanTopic} as a one-time checklist. High performers treat it as an evolving experiment.\n\nAsk yourself:\n1. Are you measuring inputs or actual outcomes?\n2. What is one assumption about ${cleanTopic} you can test this week?\n\nDrop your thoughts below—let's uncover the blind spots together.\n\n#Curiosity #${tone || "Leadership"} #DeepQuestions`
                },
                {
                    angle: "Contrarian Insight",
                    hook: `Unpopular opinion: Most conventional advice about ${cleanTopic} is outdated and actively holding you back.`,
                    content: `Unpopular opinion: Most conventional advice about ${cleanTopic} is outdated and actively holding you back.\n\nThe industry standard says you must follow the crowd. But the highest value comes when you question the status quo and simplify your workflow around ${cleanTopic}.\n\nStop overcomplicating the basics. Double down on speed, consistency, and genuine value.\n\nAgree or disagree? Let's discuss in the comments.\n\n#ContrarianThinker #${tone || "Innovation"} #BoldMoves`
                }
            ];
        }

        res.status(200).json({ topic, tone: tone || "Professional", variations });
    } catch (error: any) {
        if (error instanceof AiUnavailableError) {
            res.status(503).json({ message: error.message });
            return;
        }
        console.error("Generate Variations Error:", error);
        res.status(500).json({ message: error?.message || "Failed to generate variations" });
    }
};

// Generate post
// POST /api/posts/generate
export const generatePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { prompt, tone, generateImage } = req.body;

        if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
            res.status(400).json({ message: "Prompt is required." });
            return;
        }

        const sanitizedPrompt = prompt.trim().slice(0, 1000).replace(/[\u0000-\u001F\u007F-\u009F]/g, "");

        if (!hasAiKey()) {
            res.status(400).json({ message: "Gemini API Key is missing. Please add it to your server/.env file." });
            return;
        }

        const { content, imagePrompt } = await askAi(
            `Write a social media post for this request: "${sanitizedPrompt}".
Tone: ${tone || "Professional"}.
${describeCreator(req.user.creatorProfile)}
${HONESTY_RULES}

Return a JSON object with these keys:
- "content": the finished post, 80 to 180 words unless the request asks for another length. A strong first line, something useful for the reader, a clear next step and up to four specific hashtags.
- "imagePrompt": 30 to 50 words describing one picture that fits the post: subject, setting, mood and light. No text in the picture.`,
            (reply) => {
                const data = parseJson(reply);
                return typeof data?.content === "string" && data.content.trim()
                    ? { content: data.content.trim() as string, imagePrompt: (data.imagePrompt as string) || sanitizedPrompt }
                    : null;
            }
        );

        let mediaUrl = "";
        if (generateImage) {
            const finalImagePrompt = buildSocialMediaImagePrompt(imagePrompt, content, tone);
            console.log(`🎨 [CONTEXTUAL IMAGE PROMPT]: "${finalImagePrompt}"`);
            mediaUrl = await generateAIImage(finalImagePrompt);
        }

        const generation = await Generation.create({
            user: req.user._id,
            prompt,
            content,
            mediaUrl: mediaUrl || undefined,
            mediaType: mediaUrl ? "image" : undefined,
            tone,
            theme: req.body.theme || tone
        });

        res.status(201).json(generation);
    } catch (error: any) {
        if (error instanceof AiUnavailableError) {
            res.status(503).json({ message: error.message });
            return;
        }
        console.error("Generate Post Error:", error);
        res.status(500).json({ message: error?.message || "Failed to generate post" });
    }
};

// Get generations (with optional ?page=1&limit=20 pagination)
// GET /api/posts/generations
export const getGenerations = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const page = req?.query?.page ? parseInt(req.query.page as string, 10) : null;
        const limit = req?.query?.limit ? parseInt(req.query.limit as string, 10) : null;

        let query = Generation.find({ user: req.user._id }).sort({ createdAt: -1 });

        if (page && limit && page > 0 && limit > 0) {
            const skip = (page - 1) * limit;
            if (typeof (query as any).skip === "function") {
                query = (query as any).skip(skip).limit(limit);
            }
        }

        const generations = await query;
        res.json(generations);
    } catch (error: any) {
        if (typeof res.status === "function") {
            res.status(500).json({ message: error?.message || "Server error" });
        } else {
            res.json({ message: error?.message || "Server error" });
        }
    }
};

// Delete generation
// DELETE /api/posts/generations/:id
export const deleteGeneration = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== "string") {
            res.status(400).json({ message: "Invalid generation ID format." });
            return;
        }

        const generation = await Generation.findOne({ _id: id, user: req.user._id });

        if (!generation) {
            res.status(404).json({ message: "Generation not found" });
            return;
        }

        if (generation.mediaUrl) {
            const publicId = extractCloudinaryPublicId(generation.mediaUrl);
            const isUsedInPost = await Post.exists({ $or: [{ mediaUrl: generation.mediaUrl }, { mediaUrls: generation.mediaUrl }] });
            if (publicId && !isUsedInPost) {
                try {
                    const cloudRes = await cloudinary.uploader.destroy(publicId);
                    console.log(`🗑️ [CLOUDINARY DELETED] Public ID: ${publicId}, Result:`, cloudRes);
                } catch (cloudErr: any) {
                    console.warn(`⚠️ [CLOUDINARY DELETE ERROR] Failed to delete ${publicId}:`, cloudErr?.message || cloudErr);
                }
            } else if (isUsedInPost) {
                console.log(`ℹ️ [CLOUDINARY PRESERVED] Media is still in use by an active post, skipping Cloudinary destroy.`);
            }
        }

        await Generation.deleteOne({ _id: id });
        console.log(`🗑️ [GENERATION DELETED] Generation ID: ${id}`);
        res.json({ message: "Generation deleted successfully", id });
    } catch (error: any) {
        if (error?.name === "CastError") {
            res.status(400).json({ message: "Invalid generation ID format." });
            return;
        }
        console.error("Delete Generation Error:", error);
        res.status(500).json({ message: error?.message || "Failed to delete generation" });
    }
};
