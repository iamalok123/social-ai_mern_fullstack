export interface CreatorProfile {
    role?: string;
    niche?: string;
    audience?: string;
    goals?: string[];
    platforms?: string[];
    tones?: string[];
    about?: string;
    avoid?: string;
    language?: string;
    weeklyGoal?: number;
}

const TEXT_LIMITS = { role: 60, niche: 160, audience: 200, about: 600, avoid: 200, language: 40 } as const;
const LISTS = ["goals", "platforms", "tones"] as const;

export const cleanText = (value: unknown, limit: number): string =>
    typeof value === "string"
        ? value.replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, " ").trim().slice(0, limit)
        : "";

/** Keeps only known fields, with sizes that are safe to store and to put in a prompt. */
export const sanitizeCreatorProfile = (input: any): CreatorProfile => {
    const profile: CreatorProfile = {};
    for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
        const value = cleanText(input?.[field], limit);
        if (value) profile[field as keyof typeof TEXT_LIMITS] = value;
    }
    for (const field of LISTS) {
        const values = Array.isArray(input?.[field])
            ? input[field].map((entry: unknown) => cleanText(entry, 60)).filter(Boolean).slice(0, 8)
            : [];
        if (values.length > 0) profile[field] = values;
    }
    const goal = Math.round(Number(input?.weeklyGoal));
    if (goal >= 1 && goal <= 50) profile.weeklyGoal = goal;
    return profile;
};

/** The part of a prompt that tells the AI who it is writing for. Empty when nothing is known. */
export const describeCreator = (profile: CreatorProfile | null | undefined): string => {
    if (!profile) return "";
    const lines = [
        profile.role && `Who they are: ${profile.role}`,
        profile.niche && `What they post about: ${profile.niche}`,
        profile.audience && `Who they want to reach: ${profile.audience}`,
        profile.goals?.length && `What they want from social media: ${profile.goals.join(", ")}`,
        profile.tones?.length && `How they sound: ${profile.tones.join(", ")}`,
        profile.about && `In their own words: ${profile.about}`,
        profile.avoid && `Never use or mention: ${profile.avoid}`,
        profile.language && `Write in: ${profile.language}`
    ].filter(Boolean);
    if (lines.length === 0) return "";
    return `\nAbout the creator you are writing for. Fit the topic, wording and examples to them, and do not repeat this list back:\n${lines.join("\n")}\n`;
};
