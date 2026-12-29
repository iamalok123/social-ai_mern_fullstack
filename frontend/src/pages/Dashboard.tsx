import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, Check, Flame, House, PartyPopper, Plus, Sparkles, TriangleAlert } from "lucide-react";
import { api, API_PATHS } from "../api/axios";
import { useAppData } from "../context/AppDataContext";
import { useAuth } from "../context/AuthContext";
import { useComposer } from "../context/ComposerContext";
import MetricTiles from "../components/Dashboard/MetricTiles";
import { useAnalytics } from "../components/Dashboard/useAnalytics";
import GoalRing from "../components/Dashboard/GoalRing";
import StreakDialog from "../components/Streak/StreakDialog";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import NetworkIcon from "../components/ui/NetworkIcon";
import PageHeader, { PageBody } from "../components/ui/PageHeader";
import { PANEL } from "../components/ui/styles";
import { addDays, dayKey, dayTitle, formatTime, freeSlots, groupByDay, PUBLISH_VIEWS, sentThisWeek, streakStats, weekProgress } from "../utils/postUtils";

const DAYS_AHEAD = 5;

const greeting = (hour: number) => (hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");

export default function Dashboard() {
    const { user } = useAuth();
    const { posts, postsState, refreshPosts, accounts, accountsState, times, history, historyState, profile, profileState } = useAppData();
    const openComposer = useComposer();
    const { summary, loading, message } = useAnalytics(7);
    const [activity, setActivity] = useState<any[]>([]);

    useEffect(() => {
        api.get(API_PATHS.ACTIVITY.GET_ALL).then(({ data }) => setActivity(Array.isArray(data) ? data : [])).catch(() => setActivity([]));
    }, []);

    const now = new Date();
    const week = weekProgress(posts, now);
    const planned = week.planned;
    // The saved history still counts posts that were deleted afterwards
    const sent = historyState === "ready" ? sentThisWeek(history, now) : week.sent;
    const { current: streak, todayDone } = streakStats(history, now);
    const [streakOpen, setStreakOpen] = useState(false);
    const goal = profile?.weeklyGoal ?? null;
    const problems = posts.filter(PUBLISH_VIEWS.failed.includes).length;
    const upcoming = new Map(groupByDay(posts.filter(PUBLISH_VIEWS.queue.includes)).map((group) => [group.key, group.posts]));
    const noChannels = accountsState === "ready" && accounts.length === 0;
    const knowsNothing = profileState === "ready" && !profile?.niche && !profile?.about;

    return (
        <>
            <PageHeader icon={House} color="bg-pop-sun" title={`${greeting(now.getHours())}, ${user?.name?.split(" ")[0] ?? "there"}`} actions={<Button variant="primary" className="max-sm:hidden" onClick={() => openComposer()}>New post</Button>} />
            <PageBody>
                <div className="mx-auto max-w-6xl space-y-7">
                    {problems > 0 && (
                        <Link to="/schedule?view=failed" className="flex items-center gap-3 rounded-2xl border-2 border-night bg-pop-coral px-4 py-3 font-semibold text-night">
                            <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
                            {problems === 1 ? "One post needs a look" : `${problems} posts need a look`}
                            <ArrowRight className="ml-auto size-5" aria-hidden="true" />
                        </Link>
                    )}

                    {postsState === "loading" && <div className="h-24 animate-pulse rounded-2xl bg-ink/6" role="status" aria-label="Loading posts" />}
                    {postsState === "error" && (
                        <EmptyState icon={TriangleAlert} color="bg-pop-coral" title="Your posts didn't load" text="Check your connection and try again.">
                            <Button onClick={() => refreshPosts()}>Try again</Button>
                        </EmptyState>
                    )}
                    {postsState === "ready" && <div className="grid gap-3 md:grid-cols-3">
                        <section aria-label="This week" className="flex items-center gap-4 rounded-2xl bg-pop-mint p-4 text-night">
                            <GoalRing done={sent} planned={planned} goal={goal} />
                            <div>
                                <p className="font-sans text-xl font-semibold">{goal ? `${sent} of ${goal} this week` : `${sent} sent this week`}</p>
                                {goal ? <p className="text-[15px]">{planned > 0 ? `${planned} more planned` : sent >= goal ? "Goal reached" : "Nothing else planned"}</p>
                                    : <Link to="/settings#goal" className="text-[15px] font-semibold underline underline-offset-2">Set a weekly goal</Link>}
                            </div>
                        </section>
                        <button type="button" onClick={() => setStreakOpen(true)} className="flex items-center gap-4 rounded-2xl bg-pop-sun p-4 text-left text-night">
                            <Flame className={`size-16 shrink-0 ${streak > 0 ? "fill-brand" : ""}`} strokeWidth={1.5} aria-hidden="true" />
                            <div>
                                <p className="font-sans text-xl font-semibold">{streak > 0 ? `${streak}-day streak` : "No streak yet"}</p>
                                <p className="text-[15px]">{todayDone ? "Today is done" : streak > 0 ? "Post today to keep it" : "Publish today to start one"}</p>
                            </div>
                        </button>
                        <Link to="/schedule" aria-label="Open the queue" className="flex items-center gap-4 rounded-2xl bg-pop-violet p-4 text-night">
                            <CalendarCheck className="size-16 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                            <div>
                                <p className="font-sans text-xl font-semibold">{posts.filter(PUBLISH_VIEWS.queue.includes).length} in the queue</p>
                                <p className="text-[15px]">{posts.filter(PUBLISH_VIEWS.drafts.includes).length} drafts waiting</p>
                            </div>
                        </Link>
                    </div>}

                    {(noChannels || knowsNothing) && (
                        <div className="grid gap-3 md:grid-cols-2">
                            {noChannels && (
                                <div className={`${PANEL} flex flex-wrap items-center gap-3 p-4`}>
                                    <div className="flex -space-x-2">{["instagram", "linkedin", "youtube"].map((id) => <NetworkIcon key={id} id={id} className="size-10 rounded-xl" />)}</div>
                                    <p className="flex-1 font-semibold">Connect your first channel</p>
                                    <Link to="/accounts" className="rounded-full border-2 border-line px-4 py-1.5 text-[15px] font-semibold hover:border-outline">Connect</Link>
                                </div>
                            )}
                            {knowsNothing && (
                                <div className={`${PANEL} flex flex-wrap items-center gap-3 p-4`}>
                                    <span className="flex size-10 items-center justify-center rounded-xl bg-pop-violet text-night"><Sparkles className="size-5" aria-hidden="true" /></span>
                                    <p className="flex-1 font-semibold">Tell the AI what you make, so it writes like you</p>
                                    <Link to="/settings" className="rounded-full border-2 border-line px-4 py-1.5 text-[15px] font-semibold hover:border-outline">Answer</Link>
                                </div>
                            )}
                        </div>
                    )}

                    {postsState !== "error" && <section aria-labelledby="next-days">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 id="next-days" className="font-sans text-xl font-semibold">Next days</h2>
                            <Link to="/schedule?layout=calendar" className="flex items-center gap-1 text-[15px] font-semibold text-accent hover:underline">Calendar<ArrowRight className="size-4" aria-hidden="true" /></Link>
                        </div>
                        {postsState === "loading" ? <div className="h-44 animate-pulse rounded-2xl bg-ink/6" role="status" aria-label="Loading posts" /> : (
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                                {Array.from({ length: DAYS_AHEAD }, (_, offset) => {
                                    const date = addDays(now, offset);
                                    const list = upcoming.get(dayKey(date)) ?? [];
                                    const [slot] = freeSlots(date, posts, times, now);
                                    return (
                                        <div key={offset} className={`${PANEL} flex flex-col gap-2 p-3`}>
                                            <h3 className="flex items-baseline justify-between text-[15px] font-semibold">{dayTitle(date, now)}<span className="font-normal text-muted">{date.getDate()}</span></h3>
                                            {list.slice(0, 2).map((post) => (
                                                <button key={post._id} type="button" disabled={post.status === "publishing"} onClick={() => openComposer({ post })} className="rounded-xl bg-ink/6 p-2 text-left hover:bg-ink/10">
                                                    <span className="flex items-center gap-1.5 text-sm font-semibold tabular-nums">{formatTime(new Date(post.scheduledFor!))}<span className="ml-auto flex -space-x-1.5">{post.platforms.slice(0, 3).map((id) => <NetworkIcon key={id} id={id} className="size-5 rounded-md" />)}</span></span>
                                                    <span className="mt-1 line-clamp-2 text-sm text-muted">{post.content || "No text"}</span>
                                                </button>
                                            ))}
                                            {list.length > 2 && <Link to="/schedule" className="text-sm font-semibold text-accent hover:underline">{list.length - 2} more</Link>}
                                            {slot && (
                                                <button type="button" onClick={() => openComposer({ date: slot })} className="mt-auto flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line text-sm font-semibold text-muted hover:border-outline hover:text-ink">
                                                    <Plus className="size-4" aria-hidden="true" />{formatTime(slot)}
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>}

                    <section aria-labelledby="results">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 id="results" className="font-sans text-xl font-semibold">Last 7 days</h2>
                            <Link to="/insights" className="flex items-center gap-1 text-[15px] font-semibold text-accent hover:underline">Insights<ArrowRight className="size-4" aria-hidden="true" /></Link>
                        </div>
                        {loading ? <div className="h-28 animate-pulse rounded-2xl bg-ink/6" role="status" aria-label="Loading results" />
                            : summary?.status === "ok" ? <MetricTiles totals={summary.totals} />
                            : <p className={`${PANEL} p-5 text-[15px] text-muted`}>{message}</p>}
                    </section>

                    {activity.length > 0 && (
                        <section aria-labelledby="activity">
                            <h2 id="activity" className="mb-3 font-sans text-xl font-semibold">Activity</h2>
                            <ul className={`${PANEL} divide-y divide-line`}>
                                {activity.slice(0, 5).map((entry) => {
                                    const failed = entry.actionType === "POST_FAILED";
                                    const Icon = failed ? TriangleAlert : entry.actionType === "POST_PUBLISHED" ? Check : PartyPopper;
                                    return (
                                        <li key={entry._id} className="flex items-center gap-3 px-4 py-3 text-[15px]">
                                            <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-night ${failed ? "bg-pop-coral" : "bg-pop-mint"}`}><Icon className="size-4" aria-hidden="true" /></span>
                                            <span className="min-w-0 flex-1 truncate">{entry.description}</span>
                                            <time dateTime={entry.createdAt} className="shrink-0 text-sm text-muted">{new Date(entry.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}</time>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    )}
                </div>
            </PageBody>
            {streakOpen && <StreakDialog onClose={() => setStreakOpen(false)} />}
        </>
    );
}
