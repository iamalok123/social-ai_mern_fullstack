import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddleware.js";
import { AiUnavailableError, askAi, parseJson } from "../services/ai/gemini.js";
import { cleanText, describeCreator } from "../services/ai/creatorProfile.js";
import { HONESTY_RULES, PLATFORM_RULES } from "../services/ai/writingRules.js";

const MAX_TEXT = 5000;

const REWRITES: Record<string, string> = {
    shorter: "Make it clearly shorter. Keep the main point and the voice.",
    longer: "Make it longer with useful detail that follows from what is already there. Keep the voice.",
    grammar: "Fix spelling, grammar and punctuation only. Change nothing else.",
    hook: "Rewrite only the first line so people stop scrolling. Keep everything after it as it is.",
    friendlier: "Make it warmer and more conversational.",
    professional: "Make it more professional and precise, without becoming stiff.",
    hashtags: "Keep the text exactly as it is and add a last line with three to six specific, relevant hashtags. Replace hashtags that are already there."
};

const fail = (res: Response, error: any): void => {
    if (error instanceof AiUnavailableError) {
        res.status(503).json({ message: error.message });
        return;
    }
    console.error("AI request failed:", error);
    res.status(500).json({ message: "Something went wrong with the AI request. Please try again." });
};

const knownPlatforms = (value: unknown): string[] =>
    Array.isArray(value) ? Array.from(new Set(value.filter((id) => typeof id === "string" && Object.keys(PLATFORM_RULES).includes(id)))) : [];

/** Keeps text where it belongs: a missing or empty entry is dropped, never replaced by filler. */
const text = (value: unknown, limit = MAX_TEXT): string => (typeof value === "string" ? value.trim().slice(0, limit) : "");

// Rewrite the text in the composer
// POST /api/ai/rewrite
export const rewriteText = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const content = cleanText(req.body?.content, MAX_TEXT);
        const action = String(req.body?.action);
        const instruction = Object.keys(REWRITES).includes(action) ? REWRITES[action] : null;
        if (!content || !instruction) {
            res.status(400).json({ message: "Write some text first, then choose what to change." });
            return;
        }
        const platforms = knownPlatforms(req.body?.platforms);
        const limits = platforms.includes("twitter") ? "\nThe result must stay under 280 characters." : "";
        const result = await askAi(
            `Edit this social media post. ${instruction}${limits}
${describeCreator(req.user.creatorProfile)}
${HONESTY_RULES}
Answer in the language of the post. Return only the edited post.

Post:
${content}`,
            (reply) => text(reply) || null,
            false
        );
        res.json({ content: result });
    } catch (error) {
        fail(res, error);
    }
};

// Turn one text into a version for every selected channel
// POST /api/ai/tailor
export const tailorForPlatforms = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const content = cleanText(req.body?.content, MAX_TEXT);
        const platforms = knownPlatforms(req.body?.platforms);
        if (!content || platforms.length === 0) {
            res.status(400).json({ message: "Write some text and choose at least one channel first." });
            return;
        }
        const versions = await askAi(
            `Adapt this post to each network below. Keep the message and any links, and change length, opening and form.
${describeCreator(req.user.creatorProfile)}
Networks:
${platforms.map((id) => `- "${id}" (${PLATFORM_RULES[id].name}): ${PLATFORM_RULES[id].rule}`).join("\n")}

${HONESTY_RULES}
Return a JSON object with exactly these keys: ${platforms.map((id) => `"${id}"`).join(", ")}. Each value is the text for that network.

Post:
${content}`,
            (reply) => {
                const parsed = parseJson(reply);
                const result: Record<string, string> = {};
                for (const id of platforms) {
                    const version = text(parsed?.[id]);
                    if (!version || !PLATFORM_RULES[id].fits(version)) return null;
                    result[id] = version;
                }
                return result;
            }
        );
        res.json({ versions });
    } catch (error) {
        fail(res, error);
    }
};

// Write a week of posts from the creator profile
// POST /api/ai/plan
export const planPosts = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const profile = req.user.creatorProfile;
        const focus = cleanText(req.body?.focus, 300);
        const count = Math.min(7, Math.max(2, Math.round(Number(req.body?.count)) || 5));
        const platforms = knownPlatforms(req.body?.platforms);
        if (!focus && !profile?.niche && !profile?.about) {
            res.status(400).json({ message: "Tell us what the week is about, or fill in your creator profile first." });
            return;
        }
        if (platforms.length === 0) {
            res.status(400).json({ message: "Choose at least one channel for the plan." });
            return;
        }
        const posts = await askAi(
            `Plan ${count} social media posts for one week. Give every post a different purpose, such as teaching something, a story, a question, a look behind the scenes or an offer.
${describeCreator(profile)}
${focus ? `Focus of this week: ${focus}` : ""}
Networks to use, spread evenly:
${platforms.map((id) => `- "${id}" (${PLATFORM_RULES[id].name}): ${PLATFORM_RULES[id].rule}`).join("\n")}

${HONESTY_RULES}
Return a JSON array of ${count} objects with these keys:
- "day": number from 0 (first day) to 6
- "platform": one of the network ids above
- "purpose": two or three words
- "content": the finished post, written for that network
- "visual": one sentence on what the picture or video should show`,
            (reply) => {
                const parsed = parseJson(reply);
                const plan = (Array.isArray(parsed) ? parsed : [])
                    .map((entry: any) => ({
                        day: Math.min(6, Math.max(0, Math.round(Number(entry?.day)) || 0)),
                        platform: entry?.platform,
                        purpose: text(entry?.purpose, 60),
                        content: text(entry?.content),
                        visual: text(entry?.visual, 400)
                    }))
                    .filter((entry) => platforms.includes(entry.platform) && entry.content && PLATFORM_RULES[entry.platform].fits(entry.content))
                    .slice(0, count)
                    .sort((a, b) => a.day - b.day);
                return plan.length >= Math.ceil(count / 2) ? plan : null;
            }
        );
        res.json({ posts });
    } catch (error) {
        fail(res, error);
    }
};

// Fill a template with the creator's own topic
// POST /api/ai/template
export const fillTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const template = cleanText(req.body?.template, 2000);
        const topic = cleanText(req.body?.topic, 300);
        if (!template || (!topic && !req.user.creatorProfile?.niche)) {
            res.status(400).json({ message: "Tell us what the post is about first." });
            return;
        }
        const content = await askAi(
            `Write a social media post that follows the structure of this template.
${describeCreator(req.user.creatorProfile)}
${topic ? `Topic of the post: ${topic}` : "Choose a fitting topic from what the creator posts about."}

${HONESTY_RULES}
Return only the post.

Template:
${template}`,
            (reply) => text(reply) || null,
            false
        );
        res.json({ content });
    } catch (error) {
        fail(res, error);
    }
};
