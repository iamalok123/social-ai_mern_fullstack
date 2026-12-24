import { calculateTwitterLength } from "../../utils/schedulerUtils.ts";
import type { Channel } from "../content/types";

export interface Measurement {
    count: number;
    limit: number;
    over: number;
}

/** Counts text the way the app does: X weighs links and emoji, the others count characters. */
export const measurePost = (text: string, channel: Channel): Measurement => {
    const count = channel.slug === "x" ? calculateTwitterLength(text) : text.length;
    const limit = channel.limits.characters;
    return { count, limit, over: Math.max(0, count - limit) };
};
