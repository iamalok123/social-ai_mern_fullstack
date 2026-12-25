import { useEffect, useState } from "react";
import { api, API_PATHS } from "../../api/axios";
import type { AnalyticsSummary } from "../../utils/analyticsUtils";

/** Results as reported by the networks. "failed" is kept apart from "nothing reported yet". */
export function useAnalytics(days: number, platform = "") {
    const key = `${days}|${platform}`;
    const [result, setResult] = useState<{ key: string; summary: AnalyticsSummary | null } | null>(null);

    useEffect(() => {
        let active = true;
        api.get<AnalyticsSummary>(API_PATHS.POSTS.ANALYTICS_SUMMARY, { params: { days, platform: platform || undefined } })
            .then(({ data }) => active && setResult({ key, summary: data }))
            .catch(() => active && setResult({ key, summary: null }));
        return () => {
            active = false;
        };
    }, [key, days, platform]);

    const current = result?.key === key ? result : null;
    const failed = current !== null && current.summary === null;
    return {
        summary: current?.summary ?? null,
        loading: current === null,
        message: failed ? "We couldn't load your results right now. Try again in a few minutes." : current?.summary?.message ?? null,
    };
}
