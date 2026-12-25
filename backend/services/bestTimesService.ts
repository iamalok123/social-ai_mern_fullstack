import zernio from "../config/zernio.js";
import { withTimeout } from "./social/publishing/zernioPostState.js";

export interface BestTimeSlot {
    /** 0 = Monday, in UTC, as Zernio reports it */
    day: number;
    /** 0 to 23, in UTC */
    hour: number;
    posts: number;
}

export interface BestTimes {
    /** "results" comes from the user's own posts. "none" means there is not enough to go on. */
    source: "results" | "none";
    slots: BestTimeSlot[];
}

const NONE: BestTimes = { source: "none", slots: [] };
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
const MAX_SLOTS = 12;
const cache = new Map<string, { expiresAt: number; value: BestTimes }>();

export const clearBestTimesCache = (): void => cache.clear();

export const getBestTimes = async (
    user: { zernioProfileId?: string | null },
    now: number = Date.now()
): Promise<BestTimes> => {
    // Without a profile filter Zernio answers for every user, so never ask without one.
    const profileId = user.zernioProfileId;
    if (!profileId) return NONE;

    const cached = cache.get(profileId);
    if (cached && cached.expiresAt > now) return cached.value;

    let value = NONE;
    try {
        const response: any = await withTimeout(
            zernio.analytics.getBestTimeToPost({ query: { profileId, source: "all" } }) as Promise<any>,
            10_000
        );
        const slots = (Array.isArray(response?.data?.slots) ? response.data.slots : [])
            .filter((slot: any) => Number.isInteger(slot?.day_of_week) && Number.isInteger(slot?.hour) && slot.avg_engagement > 0)
            .sort((a: any, b: any) => b.avg_engagement - a.avg_engagement)
            .slice(0, MAX_SLOTS)
            .map((slot: any) => ({ day: slot.day_of_week, hour: slot.hour, posts: slot.post_count ?? 0 }));
        if (slots.length > 0) value = { source: "results", slots };
    } catch (error: any) {
        console.warn("Best times are not available:", error?.message || error);
    }

    if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(profileId, { expiresAt: now + CACHE_TTL_MS, value });
    return value;
};
