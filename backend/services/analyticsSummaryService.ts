import zernio from "../config/zernio.js";

/**
 * Dashboard analytics summary.
 *
 * Every figure comes from Zernio. A metric that Zernio did not report is `null`,
 * which is different from a reported `0`. Nothing here is ever estimated.
 */
const METRICS = ["impressions", "reach", "likes", "shares"] as const;
type Metric = (typeof METRICS)[number];
export type MetricValues = Record<Metric, number | null>;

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

const RANGES = [7, 30, 90];
const DEFAULT_DAYS = 7;
const TOP_POSTS_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;

const cache = new Map<string, { expiresAt: number; value: AnalyticsSummary }>();

export const clearAnalyticsSummaryCache = (): void => cache.clear();

export const parseRangeDays = (value: unknown): number => (RANGES.includes(Number(value)) ? Number(value) : DEFAULT_DAYS);

const toDay = (time: number): string => new Date(time).toISOString().slice(0, 10);

const pickMetrics = (source: any): MetricValues => {
    const values = {} as MetricValues;
    for (const metric of METRICS) {
        const value = source?.[metric];
        values[metric] = typeof value === "number" && Number.isFinite(value) ? value : null;
    }
    return values;
};

const hasAnyMetric = (values: MetricValues): boolean => METRICS.some((metric) => values[metric] !== null);

const sumMetrics = (rows: MetricValues[]): MetricValues => {
    const totals = pickMetrics(null);
    for (const row of rows) {
        for (const metric of METRICS) {
            const value = row[metric];
            if (value !== null) totals[metric] = (totals[metric] ?? 0) + value;
        }
    }
    return totals;
};

export const buildSummary = (dailyResponse: any, listResponse: any, now: number, days: number = DEFAULT_DAYS): AnalyticsSummary => {
    const byDate = new Map<string, any>();
    for (const row of Array.isArray(dailyResponse?.dailyData) ? dailyResponse.dailyData : []) {
        if (typeof row?.date === "string") byDate.set(row.date.slice(0, 10), row.metrics);
    }

    const daily: DailyPoint[] = Array.from({ length: days }, (_, index) => {
        const date = toDay(now - (days - 1 - index) * DAY_MS);
        return { date, ...pickMetrics(byDate.get(date)) };
    });

    const topPosts: TopPost[] = (Array.isArray(listResponse?.posts) ? listResponse.posts : [])
        .map((post: any) => ({
            id: String(post?._id ?? post?.latePostId ?? ""),
            content: typeof post?.content === "string" ? post.content : "",
            platforms: Array.isArray(post?.platforms) && post.platforms.length > 0
                ? post.platforms.map((entry: any) => entry?.platform).filter(Boolean)
                : [post?.platform].filter(Boolean),
            publishedAt: post?.publishedAt ?? null,
            ...pickMetrics(post?.analytics)
        }))
        .filter((post: TopPost) => post.id && hasAnyMetric(post))
        .slice(0, 5);

    const hasData = daily.some(hasAnyMetric) || topPosts.length > 0;

    return {
        status: hasData ? "ok" : "empty",
        message: hasData ? null : "No results yet. Numbers appear here once your networks report them.",
        range: { from: daily[0].date, to: daily[days - 1].date },
        totals: sumMetrics(daily),
        daily,
        topPosts
    };
};

const withoutData = (status: "empty" | "unavailable", message: string, now: number, days: number): AnalyticsSummary => ({
    ...buildSummary(null, null, now, days),
    status,
    message
});

export const getAnalyticsSummary = async (
    user: { _id: unknown; zernioProfileId?: string | null },
    now: number = Date.now(),
    { days = DEFAULT_DAYS, platform }: { days?: number; platform?: string } = {}
): Promise<AnalyticsSummary> => {
    // Without a profile filter Zernio returns every user's data, so never query without one.
    const profileId = user.zernioProfileId;
    if (!profileId) {
        return withoutData("empty", "Connect an account and publish a post to see results here.", now, days);
    }

    const cacheKey = `${profileId}:${days}:${platform ?? "all"}`;
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > now) return cached.value;

    try {
        const toDate = toDay(now);
        const [dailyResult, listResult] = await Promise.all([
            zernio.analytics.getDailyMetrics({
                query: {
                    profileId,
                    ...(platform ? { platform: platform as any } : {}),
                    source: "late",
                    attribution: "received",
                    fromDate: toDay(now - (days - 1) * DAY_MS),
                    toDate
                }
            }),
            zernio.analytics.getAnalytics({
                query: {
                    profileId,
                    ...(platform ? { platform: platform as any } : {}),
                    source: "late",
                    fromDate: toDay(now - TOP_POSTS_DAYS * DAY_MS),
                    toDate,
                    sortBy: "engagement",
                    order: "desc",
                    limit: 5
                }
            })
        ]);

        const listData = listResult.data as any;
        const summary = listData?.hasAnalyticsAccess === false
            ? withoutData("unavailable", "Analytics isn't enabled for this workspace.", now, days)
            : buildSummary(dailyResult.data, listData, now, days);

        if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
        cache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, value: summary });
        return summary;
    } catch (error: any) {
        console.error("Failed to load analytics summary:", error?.message || error);
        return withoutData("unavailable", "We couldn't load analytics right now. Try again in a few minutes.", now, days);
    }
};
