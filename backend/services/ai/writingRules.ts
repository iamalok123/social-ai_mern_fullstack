import { calculateTwitterLength } from "../../utils/textLength.js";

/** What makes a post work on each network. Used when one text is adapted to several. */
export const PLATFORM_RULES: Record<string, { name: string; rule: string; fits: (text: string) => boolean }> = {
    twitter: {
        name: "X (Twitter)",
        rule: "At most 250 characters in total. One sharp thought, no more than one hashtag.",
        fits: (text) => calculateTwitterLength(text) <= 280
    },
    linkedin: {
        name: "LinkedIn",
        rule: "80 to 180 words. A strong first line, short paragraphs with blank lines, a question at the end, up to three hashtags.",
        fits: (text) => text.length <= 3000
    },
    facebook: {
        name: "Facebook",
        rule: "40 to 80 words. Warm and conversational, invites comments, at most two hashtags.",
        fits: (text) => text.length <= 5000
    },
    instagram: {
        name: "Instagram",
        rule: "A caption of 50 to 120 words. The first line makes people stop, light use of emoji, five to eight specific hashtags on the last line.",
        fits: (text) => text.length <= 2200
    },
    youtube: {
        name: "YouTube",
        rule: "A video description of 60 to 150 words. The first two lines say what the viewer gets, then a short outline and up to three hashtags. Do not invent timestamps or links.",
        fits: (text) => text.length <= 5000
    }
};

/** Added to every writing prompt, so results stay usable without fact checking by the reader. */
export const HONESTY_RULES = `Rules for the text:
- Never invent facts, numbers, quotes, customers, results or personal experiences. If a detail is needed, leave a short placeholder in [square brackets].
- This includes stories: never make up a person, a date or an event. Write "[a customer you helped]" and let the creator fill it in.
- Never add urgency or scarcity that the request does not mention, and keep the numbers exactly as given.
- Every hashtag starts with #.
- Sound like a person. No stock phrases such as "in today's fast-paced world", "game-changer" or "unlock".
- Plain text only, no markdown.`;
