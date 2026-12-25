import { calculateTwitterLength } from "./schedulerUtils.ts";

/** Longest text each network accepts */
export const TEXT_LIMITS: Record<string, number> = {
    twitter: 280,
    linkedin: 3000,
    facebook: 63206,
    instagram: 2200,
    youtube: 5000,
};

export const textLength = (platform: string, text: string): number =>
    platform === "twitter" ? calculateTwitterLength(text) : text.length;

export const isTooLong = (platform: string, text: string): boolean =>
    platform in TEXT_LIMITS && textLength(platform, text) > TEXT_LIMITS[platform];

/** The text a network gets: its own version, or the shared text */
export const textFor = (platform: string, content: string, versions: Record<string, string> = {}): string =>
    versions[platform]?.trim() ? versions[platform] : content;
