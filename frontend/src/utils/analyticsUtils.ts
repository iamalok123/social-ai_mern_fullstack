export type MetricKey = "impressions" | "reach" | "likes" | "shares";
export type MetricValues = Record<MetricKey, number | null>;

export interface DailyPoint extends MetricValues {
    date: string;
}

export interface TopPost extends MetricValues {
    id: string;
    content: string;
    platforms: string[];
    publishedAt: string | null;
}

export interface AnalyticsSummary {
    status: "ok" | "empty" | "unavailable";
    message: string | null;
    range: { from: string; to: string };
    totals: MetricValues;
    daily: DailyPoint[];
    topPosts: TopPost[];
}

/** A missing metric is shown as a dash, never as zero or an estimate. */
export const formatMetric = (value: number | null | undefined): string =>
    typeof value === "number" ? value.toLocaleString("en-US") : "—";

/** Dates arrive as YYYY-MM-DD in UTC, so format them in UTC to keep the same day. */
export const formatDay = (date: string, options: Intl.DateTimeFormatOptions = { weekday: "short" }): string =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

/** Bar height as a percentage of the tallest day. Missing days have no bar. */
export const barHeight = (value: number | null, max: number): number | null => {
    if (value === null) return null;
    return max > 0 ? (value / max) * 100 : 0;
};
