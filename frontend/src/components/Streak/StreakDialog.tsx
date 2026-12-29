import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { useAppData } from "../../context/AppDataContext";
import { dayKey, streakStats, yearWeeks } from "../../utils/postUtils";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";
import { ICON_BUTTON } from "../ui/styles";

const shade = (count: number) => (count >= 3 ? "bg-brand" : count === 2 ? "bg-brand/70" : count === 1 ? "bg-brand/45" : "bg-ink/10");
const posts = (count: number) => `${count} ${count === 1 ? "post" : "posts"}`;

/** The current and longest streak, and a calendar of the days with a published post. */
export default function StreakDialog({ onClose }: { onClose: () => void }) {
    const { history, historyState, refreshHistory } = useAppData();
    const now = new Date();
    const [year, setYear] = useState(now.getFullYear());
    const scroller = useRef<HTMLDivElement>(null);
    const stats = streakStats(history, now);
    const firstYear = Math.min(now.getFullYear(), history[0]?.getFullYear() ?? now.getFullYear());
    const weeks = yearWeeks(year);
    const inYear = [...stats.days].filter(([key]) => key.startsWith(`${year}-`));

    // On a narrow screen the year does not fit, so start at this week
    useEffect(() => {
        const box = scroller.current;
        const today = box?.querySelector<HTMLElement>("[data-today]");
        if (box) box.scrollLeft = today ? today.offsetLeft - box.clientWidth * 0.75 : 0;
    }, [year, historyState]);

    const tiles = [
        { label: "Current streak", value: stats.current, unit: stats.current === 1 ? "day" : "days" },
        { label: "Longest streak", value: stats.longest, unit: stats.longest === 1 ? "day" : "days" },
        { label: "Days posted", value: stats.total, unit: "in all" },
    ];

    return (
        <Dialog title="Posting streak" onClose={onClose} width="max-w-4xl">
            <div className="space-y-5 p-5">
                {historyState === "loading" && <div className="h-48 animate-pulse rounded-2xl bg-ink/6" role="status" aria-label="Loading your streak" />}
                {historyState === "error" && (
                    <div className="flex flex-wrap items-center gap-3">
                        <p className="text-[15px]">Your streak didn't load.</p>
                        <Button onClick={() => refreshHistory()}>Try again</Button>
                    </div>
                )}
                {historyState === "ready" && <>
                    <dl className="grid grid-cols-3 gap-2 sm:gap-3">
                        {tiles.map((tile, index) => (
                            <div key={tile.label} className={`rounded-2xl p-3 text-night ${["bg-pop-sun", "bg-pop-coral", "bg-pop-mint"][index]}`}>
                                <dt className="text-sm font-semibold">{tile.label}</dt>
                                <dd className="font-sans text-3xl font-semibold tabular-nums">{tile.value}<span className="ml-1.5 text-sm font-medium">{tile.unit}</span></dd>
                            </div>
                        ))}
                    </dl>
                    <p className="flex items-center gap-2 text-[15px]">
                        <Flame className={`size-5 shrink-0 ${stats.todayDone ? "fill-brand text-brand" : "text-muted"}`} aria-hidden="true" />
                        {stats.todayDone ? "Today is done. Post again tomorrow to keep it going." : stats.current > 0 ? "Publish a post today to keep your streak." : "Publish a post today to start a streak."}
                    </p>

                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <h3 className="font-sans text-lg font-semibold">{year}</h3>
                            <div className="flex gap-1">
                                <button type="button" className={`${ICON_BUTTON} disabled:opacity-30`} aria-label="Previous year" disabled={year <= firstYear} onClick={() => setYear(year - 1)}><ChevronLeft className="size-5" /></button>
                                <button type="button" className={`${ICON_BUTTON} disabled:opacity-30`} aria-label="Next year" disabled={year >= now.getFullYear()} onClick={() => setYear(year + 1)}><ChevronRight className="size-5" /></button>
                            </div>
                        </div>
                        <div ref={scroller} className="relative overflow-x-auto pb-2">
                            <div className="flex w-max gap-[3px]" role="img" aria-label={`${year}: ${inYear.length} days with a published post`}>
                                {weeks.map((week, index) => {
                                    const monthStart = week.find((day) => day?.getDate() === 1);
                                    return (
                                        <div key={index} className="flex w-3 flex-col gap-[3px]">
                                            <span className="h-4 whitespace-nowrap text-xs text-muted">{monthStart?.toLocaleDateString([], { month: "short" })}</span>
                                            {week.map((day, row) => {
                                                if (!day) return <span key={row} className="size-3" />;
                                                const count = stats.days.get(dayKey(day)) ?? 0;
                                                const today = dayKey(day) === dayKey(now);
                                                return (
                                                    <span
                                                        key={row}
                                                        data-today={today || undefined}
                                                        title={`${day.toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" })}: ${posts(count)}`}
                                                        className={`size-3 rounded-[3px] ${day > now && !today ? "bg-ink/4" : shade(count)} ${today ? "ring-2 ring-ink" : ""}`}
                                                    />
                                                );
                                            })}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        <p className="mt-1 flex items-center justify-end gap-1.5 text-xs text-muted">
                            Less
                            {[0, 1, 2, 3].map((count) => <span key={count} className={`size-3 rounded-[3px] ${shade(count)}`} />)}
                            More
                        </p>
                    </div>
                </>}
            </div>
        </Dialog>
    );
}
