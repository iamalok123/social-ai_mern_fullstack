import { useEffect, useState } from "react";
import { BarChart3Icon, EyeIcon, HeartIcon, RepeatIcon, UsersIcon } from "lucide-react";
import { api, API_PATHS } from "../../api/axios";
import { formatMetric, type AnalyticsSummary, type MetricKey } from "../../utils/analyticsUtils";
import DailyBars from "./DailyBars";

const CARDS: { key: MetricKey; label: string; icon: typeof EyeIcon; tone: string }[] = [
    { key: "impressions", label: "Impressions", icon: EyeIcon, tone: "text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40" },
    { key: "reach", label: "Reach", icon: UsersIcon, tone: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40" },
    { key: "likes", label: "Likes and reactions", icon: HeartIcon, tone: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40" },
    { key: "shares", label: "Shares and reposts", icon: RepeatIcon, tone: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40" },
];

const PANEL = "bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200 dark:border-zinc-800";

export default function AnalyticsOverview() {
    const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        api.get<AnalyticsSummary>(API_PATHS.POSTS.ANALYTICS_SUMMARY)
            .then(({ data }) => active && setSummary(data))
            .catch(() => active && setFailed(true));
        return () => {
            active = false;
        };
    }, []);

    const message = failed ? "We couldn't load analytics right now. Try again in a few minutes." : summary?.message;

    return (
        <section className="space-y-4" aria-labelledby="analytics-heading">
            <div className="flex items-center justify-between gap-3">
                <h3 id="analytics-heading" className="text-lg font-bold text-slate-900 dark:text-white">
                    Results
                </h3>
                <span className="text-xs text-slate-500 dark:text-zinc-400">Last 7 days, as reported by your networks</span>
            </div>

            {!summary && !failed && (
                <div className={`${PANEL} h-40 animate-pulse`} role="status" aria-label="Loading analytics" />
            )}

            {(failed || (summary && summary.status !== "ok")) && (
                <div className={`${PANEL} px-6 py-12 text-center`}>
                    <BarChart3Icon className="size-6 mx-auto mb-3 text-slate-400 dark:text-zinc-500" />
                    <p className="text-sm text-slate-600 dark:text-zinc-300 max-w-sm mx-auto">{message}</p>
                </div>
            )}

            {summary?.status === "ok" && (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        {CARDS.map(({ key, label, icon: Icon, tone }) => (
                            <div key={key} className={`${PANEL} p-4.5`}>
                                <div className={`size-8 rounded-lg flex items-center justify-center mb-3 ${tone}`}>
                                    <Icon className="size-4" />
                                </div>
                                <div className="text-2xl font-bold text-slate-900 dark:text-white">
                                    {formatMetric(summary.totals[key])}
                                </div>
                                <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                                    {summary.totals[key] === null ? `${label}: not reported` : label}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <DailyBars title="Impressions per day" metric="impressions" daily={summary.daily} barClass="bg-sky-600 dark:bg-sky-500" />
                        <DailyBars title="Likes and reactions per day" metric="likes" daily={summary.daily} barClass="bg-rose-600 dark:bg-rose-500" />
                    </div>

                    {summary.topPosts.length > 0 && (
                        <div className={`${PANEL} overflow-hidden`}>
                            <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Top posts</h4>
                                <span className="text-xs text-slate-500 dark:text-zinc-400">Last 90 days, by engagement</span>
                            </div>
                            <ul className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                                {summary.topPosts.map((post) => (
                                    <li key={post.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-sm text-slate-800 dark:text-zinc-200 truncate">{post.content || "Post without text"}</p>
                                            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 capitalize">
                                                {post.platforms.join(", ")}
                                                {post.publishedAt && ` · ${new Date(post.publishedAt).toLocaleDateString()}`}
                                            </p>
                                        </div>
                                        <dl className="flex gap-4 shrink-0 text-xs text-slate-600 dark:text-zinc-400">
                                            <div className="flex gap-1"><dt>Impressions</dt><dd className="font-semibold text-slate-900 dark:text-white">{formatMetric(post.impressions)}</dd></div>
                                            <div className="flex gap-1"><dt>Likes</dt><dd className="font-semibold text-slate-900 dark:text-white">{formatMetric(post.likes)}</dd></div>
                                            <div className="flex gap-1"><dt>Shares</dt><dd className="font-semibold text-slate-900 dark:text-white">{formatMetric(post.shares)}</dd></div>
                                        </dl>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
