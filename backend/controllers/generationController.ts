import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/authMiddleware.js";
import { GoogleGenAI } from "@google/genai";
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

        const apiKey = process.env.GEMINI_API_KEY;
        let variations: Array<{ angle: string; hook: string; content: string }> = [];

        if (apiKey) {
            const ai = new GoogleGenAI({ apiKey });
            const envModel = process.env.GEMINI_MODEL;
            const defaultModels = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash", "gemini-1.5-pro"];
            const modelsToTry = Array.from(new Set(envModel ? [envModel, ...defaultModels] : defaultModels));

            for (const modelName of modelsToTry) {
                try {
                    console.log(`📝 [VARIATIONS GEN] Requesting 3 hook variations via Gemini (${modelName})...`);
                    const response = await ai.models.generateContent({
                        model: modelName,
                        contents: `You are an elite viral social media copywriter.
Generate 3 distinctly angled hook variations for the topic: "${topic}".

Tone/Style: ${tone || "Professional"}.

Requirements:
Create exactly 3 variations, each with a different psychological hook angle:
1. "Story-Driven": A relatable narrative or personal experience opening that draws readers in emotionally.
2. "Question-First": A thought-provoking, curiosity-inducing opening question that stops the scroll and demands reflection.
3. "Contrarian Insight": A counter-intuitive truth, myth-buster, or industry assumption challenger.

Each variation must include:
- "angle": Angle name ("Story-Driven", "Question-First", or "Contrarian Insight")
- "hook": The specific 1-2 sentence hook headline.
- "content": A complete, polished social media post (80-150 words) starting with that hook, including body insights, clear takeaways, and 3 hashtags.

Format output STRICTLY as valid JSON with a root key "variations" containing an array of 3 objects with keys "angle", "hook", and "content". Do not wrap in markdown quotes.`,
                    });

                    const rawText = response.text || "";
                    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        const parsed = JSON.parse(jsonMatch[0]);
                        if (Array.isArray(parsed.variations) && parsed.variations.length > 0) {
                            variations = parsed.variations;
                            console.log(`✅ [VARIATIONS GEN] Successfully generated via Gemini (${modelName})`);
                            break;
                        }
                    }
                } catch (err: any) {
                    console.warn(`⚠️ [VARIATIONS GEN] Model ${modelName} failed:`, err?.message || err);
                }
            }
        }

        // Deterministic fallback engine if Gemini is offline, key is missing, or quota is exhausted
        if (!variations || variations.length === 0) {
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

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            res.status(400).json({ message: "Gemini API Key is missing. Please add it to your server/.env file." });
            return;
        }

        const ai = new GoogleGenAI({ apiKey });

        let content = "";
        let imagePrompt = sanitizedPrompt;
        let generatedSuccessfully = false;

        const envModel = process.env.GEMINI_MODEL;
        const defaultModels = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash", "gemini-1.5-pro"];
        const modelsToTry = Array.from(new Set(envModel ? [envModel, ...defaultModels] : defaultModels));

        for (const modelName of modelsToTry) {
            try {
                console.log(`📝 [TEXT GEN] Requesting text post via Gemini Model: ${modelName}...`);
                const textResponse = await ai.models.generateContent({
                    model: modelName,
                    contents: `You are an expert AI social media content strategist and visual prompt architect.
Generate an engaging, high-performing social media post based on this request: "${sanitizedPrompt}".

Requirements:
1. "content": Write a comprehensive, detailed, and captivating post between 100 and 200 words. Do NOT write short 1-2 sentence posts. Include a compelling hook, detailed insights or narrative, actionable takeaways, a clear call to action (CTA), and 3-5 trending hashtags. Make it a LONG and detailed post.
2. "imagePrompt": Create a vivid, standalone visual scene description (30-50 words) that explicitly visualizes the core subject matter and narrative of the generated post text. Describe specific subjects, background elements, mood, and lighting so an AI image generator can create a perfectly matching social media graphic.

Tone/Style: ${tone || "Professional"}.

Format your output STRICTLY as a valid JSON object with keys "content" and "imagePrompt". Do not include markdown code fence formatting outside the JSON.`,
                });

                const rawText = textResponse.text || "";
                const jsonMatch = rawText.match(/\{[\s\S]*\}/);
                const data = jsonMatch ? JSON.parse(jsonMatch[0]) : { content: rawText, imagePrompt: prompt };

                if (data.content) {
                    content = data.content;
                    imagePrompt = data.imagePrompt || prompt;
                    generatedSuccessfully = true;
                    console.log(`✅ [TEXT GEN PROVIDER] Generated via Gemini Model (${modelName})`);
                    break;
                }
            } catch (err: any) {
                const errMsg = err?.status || err?.code || err?.message || "Unknown error";
                console.warn(`⚠️ [TEXT GEN] Gemini model ${modelName} attempt failed (${errMsg}), trying next model...`);
            }
        }

        if (!generatedSuccessfully || !content) {
            console.log(`✅ [TEXT GEN PROVIDER] Generated via Dynamic Fallback Engine (Gemini API limits reached)`);
            const formattedTopic = prompt.trim();
            const capitalizedTopic = formattedTopic.charAt(0).toUpperCase() + formattedTopic.slice(1);

            const topicTags = formattedTopic
                .replace(/[^a-zA-Z0-9\s]/g, "")
                .split(/\s+/)
                .filter((w: string) => w.length > 3 && !["with", "from", "that", "this", "your", "their", "about", "using", "masterclass", "guide"].includes(w.toLowerCase()))
                .slice(0, 3)
                .map((w: string) => `#${w.charAt(0).toUpperCase()}${w.slice(1).toLowerCase()}`)
                .join(" ");

            const cleanHashtags = topicTags ? topicTags : "#Tech #Innovation";

            content = `🚀 Comprehensive Guide & Deep Dive: ${capitalizedTopic}\n\nIn today's fast-evolving digital landscape, mastering ${formattedTopic} has become an essential strategy for creators, professionals, and forward-thinking teams. Whether you are building new solutions from scratch or refining your existing workflows, taking a structured approach to this topic drives substantial, measurable impact.\n\nKey Strategic Pillars for Success:\n• Strategic Vision: Align your core goals with actionable steps designed specifically around ${formattedTopic}.\n• Modern Frameworks & Tools: Implement cutting-edge automation and proven industry practices to eliminate operational friction.\n• Continuous Optimization: Measure key metrics, gather feedback, and continuously iterate to sustain long-term growth.\n\nBy taking proactive initiative on ${formattedTopic}, you position yourself for long-term productivity and innovation in your field.\n\n💬 What is your biggest challenge or top tip when working on ${formattedTopic}? We would love to hear your insights in the comments below!\n\n${cleanHashtags} #${tone || "Professional"} #GrowthMindset #Leadership #FutureOfWork`;

            imagePrompt = `A high-impact conceptual visual representing ${formattedTopic} with modern ambient lighting and professional studio composition.`;
        }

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
