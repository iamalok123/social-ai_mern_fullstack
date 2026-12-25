import { useState } from "react";
import { ChartColumn } from "lucide-react";
import { useAppData } from "../context/AppDataContext";
import DailyBars from "../components/Dashboard/DailyBars";
import MetricTiles from "../components/Dashboard/MetricTiles";
import { useAnalytics } from "../components/Dashboard/useAnalytics";
import EmptyState from "../components/ui/EmptyState";
import NetworkIcon, { networkName } from "../components/ui/NetworkIcon";
import PageHeader, { PageBody } from "../components/ui/PageHeader";
import { Segmented, Tabs } from "../components/ui/Tabs";
import { PANEL } from "../components/ui/styles";
import { formatDay, formatMetric, type MetricKey } from "../utils/analyticsUtils";

const RANGES = [{ id: "7", label: "7 days" }, { id: "30", label: "30 days" }, { id: "90", label: "90 days" }] as const;
const CHARTS: { metric: MetricKey; label: string }[] = [
    { metric: "impressions", label: "Impressions" },
    { metric: "reach", label: "Reach" },
    { metric: "likes", label: "Likes" },
    { metric: "shares", label: "Shares" },
];

export default function Insights() {
    const { accounts } = useAppData();
    const [range, setRange] = useState<(typeof RANGES)[number]["id"]>("30");
    const [platform, setPlatform] = useState("");
    const [metric, setMetric] = useState<MetricKey>("impressions");
    const { summary, loading, message } = useAnalytics(Number(range), platform);
    const channels = Array.from(new Set(accounts.map((account) => account.platform as string)));

    return (
        <>
            <PageHeader
                icon={ChartColumn}
                color="bg-pop-mint"
                title="Insights"
                actions={<Segmented label="Range" value={range} onChange={setRange} options={RANGES.map((option) => ({ ...option }))} />}
                tabs={channels.length > 1 && <Tabs label="Channel" value={platform} onChange={setPlatform} options={[{ id: "", label: "All channels" }, ...channels.map((id) => ({ id, label: networkName(id) }))]} />}
            />
            <PageBody>
                {loading ? (
                    <div className="mx-auto max-w-6xl space-y-4" role="status" aria-label="Loading results"><div className="h-28 animate-pulse rounded-2xl bg-ink/6" /><div className="h-72 animate-pulse rounded-2xl bg-ink/6" /></div>
                ) : summary?.status !== "ok" ? (
                    <EmptyState icon={ChartColumn} color="bg-pop-mint" title="No numbers to show" text={message ?? undefined} />
                ) : (
                    <div className="mx-auto max-w-6xl space-y-5">
                        <MetricTiles totals={summary.totals} />
                        <section className={`${PANEL} p-5`} aria-label="Daily results">
                            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="font-sans text-xl font-semibold">Per day</h2>
                                <Segmented label="Number to show" value={metric} onChange={setMetric} options={CHARTS.map(({ metric: id, label }) => ({ id, label }))} />
                            </div>
                            <DailyBars title={`${CHARTS.find((chart) => chart.metric === metric)!.label} per day`} metric={metric} daily={summary.daily} />
                        </section>
                        {summary.topPosts.length > 0 && (
                            <section className={PANEL} aria-labelledby="top-posts">
                                <h2 id="top-posts" className="px-5 pb-3 pt-5 font-sans text-xl font-semibold">Top posts <span className="font-body text-[15px] font-normal text-muted">last 90 days</span></h2>
                                <ol className="divide-y divide-line">
                                    {summary.topPosts.map((post, index) => (
                                        <li key={post.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
                                            <span className="w-6 font-sans text-xl font-semibold text-muted">{index + 1}</span>
                                            <div className="min-w-0 flex-1 basis-60">
                                                <p className="truncate text-[15px] font-medium">{post.content || "Post without text"}</p>
                                                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">{post.platforms.map((id) => <NetworkIcon key={id} id={id} className="size-5 rounded-md" />)}{post.publishedAt && new Date(post.publishedAt).toLocaleDateString([], { month: "short", day: "numeric" })}</p>
                                            </div>
                                            <dl className="flex gap-5 text-sm">
                                                {(["impressions", "likes", "shares"] as const).map((key) => <div key={key} className="text-right"><dt className="capitalize text-muted">{key}</dt><dd className="text-base font-semibold tabular-nums">{formatMetric(post[key])}</dd></div>)}
                                            </dl>
                                        </li>
                                    ))}
                                </ol>
                            </section>
                        )}
                        <p className="text-sm text-muted">Numbers come from your networks, {formatDay(summary.range.from, { month: "short", day: "numeric" })} to {formatDay(summary.range.to, { month: "short", day: "numeric" })}. A dash means the network did not report it.</p>
                    </div>
                )}
            </PageBody>
        </>
    );
}
