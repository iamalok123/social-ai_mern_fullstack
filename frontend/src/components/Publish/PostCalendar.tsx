import { useState, type DragEvent } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useAppData } from "../../context/AppDataContext";
import { useComposer } from "../../context/ComposerContext";
import { addDays, dayKey, formatTime, freeSlots, groupByDay, isEditable, isVideoUrl, mediaOf, monthGrid, postDate, startOfDay, startOfWeek, timeForNewPost } from "../../utils/postUtils";
import type { Post } from "../Scheduler/types";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";
import NetworkIcon from "../ui/NetworkIcon";
import { ICON_BUTTON } from "../ui/styles";
import { Segmented } from "../ui/Tabs";
import PostCard from "./PostCard";
import type { PostActions } from "./usePostActions";

type Range = "week" | "month";
const POSTS_PER_MONTH_DAY = 3;

const EDGE: Record<Post["status"], string> = {
    draft: "border-l-muted",
    scheduled: "border-l-pop-sun",
    publishing: "border-l-pop-sky",
    published: "border-l-pop-mint",
    partially_published: "border-l-brand",
    failed: "border-l-brand",
};

interface PostCalendarProps {
    posts: Post[];
    channel: string | null;
    actions: PostActions;
}

export default function PostCalendar({ posts, channel, actions }: PostCalendarProps) {
    const { posts: allPosts, times } = useAppData();
    const openComposer = useComposer();
    const [range, setRange] = useState<Range>("week");
    const [day, setDay] = useState(() => startOfDay(new Date()));
    const [dragged, setDragged] = useState<Post | null>(null);
    const [overDay, setOverDay] = useState<string | null>(null);
    const [opened, setOpened] = useState<string | null>(null);

    const today = startOfDay(new Date());
    const days = range === "week" ? Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(day), index)) : monthGrid(day);
    const byDay = new Map(groupByDay(posts).map((group) => [group.key, group.posts]));
    const undated = byDay.get("none") ?? [];
    const openedPost = allPosts.find((post) => post._id === opened);

    const step = (direction: number) => setDay(range === "week" ? addDays(day, 7 * direction) : new Date(day.getFullYear(), day.getMonth() + direction, 1));
    const title = range === "month"
        ? day.toLocaleDateString([], { month: "long", year: "numeric" })
        : `${days[0].toLocaleDateString([], { month: "short", day: "numeric" })} – ${days[6].toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}`;

    const newPost = (date: Date) => openComposer({ date, platforms: channel ? [channel] : undefined });
    const newPostOn = (date: Date) => newPost(timeForNewPost(date, allPosts, times));

    const dropTarget = (date: Date) => ({
        onDragOver: (event: DragEvent) => {
            if (!dragged || date < today) return;
            event.preventDefault();
            setOverDay(dayKey(date));
        },
        onDragLeave: () => setOverDay(null),
        onDrop: (event: DragEvent) => {
            event.preventDefault();
            setOverDay(null);
            if (dragged && (!dragged.scheduledFor || dayKey(new Date(dragged.scheduledFor)) !== dayKey(date))) void actions.move(dragged, date);
            setDragged(null);
        },
    });

    const chip = (post: Post, compact: boolean) => {
        const date = postDate(post);
        const [picture] = mediaOf(post);
        return (
            <button
                key={post._id}
                type="button"
                draggable={isEditable(post)}
                onDragStart={(event) => { event.dataTransfer.setData("text/plain", post._id); setDragged(post); }}
                onDragEnd={() => { setDragged(null); setOverDay(null); }}
                onClick={() => setOpened(post._id)}
                className={`w-full rounded-lg border border-l-4 border-line bg-surface text-left transition-shadow hover:shadow-md ${EDGE[post.status]} ${dragged?._id === post._id ? "opacity-40" : ""} ${isEditable(post) ? "cursor-grab active:cursor-grabbing" : ""} ${compact ? "px-1.5 py-1" : "p-2"}`}
            >
                <span className="flex items-center gap-1 text-sm font-semibold tabular-nums">
                    <span className="truncate">{date ? formatTime(date) : "No date"}</span>
                    <span className="ml-auto flex -space-x-1.5">{post.platforms.slice(0, 3).map((id) => <NetworkIcon key={id} id={id} className="size-4.5 rounded-md" />)}</span>
                </span>
                <span className={`mt-0.5 block text-sm text-muted ${compact ? "truncate" : "line-clamp-3"}`}>{post.content || "No text yet"}</span>
                {!compact && picture && !isVideoUrl(picture) && <img src={picture} alt="" loading="lazy" className="mt-1.5 h-20 w-full rounded-md object-cover" />}
                {post.status !== "scheduled" && <span className="sr-only">{post.status.replace("_", " ")}</span>}
            </button>
        );
    };

    return (
        <div className="flex min-h-full flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center">
                    <button type="button" className={ICON_BUTTON} onClick={() => step(-1)} aria-label={`Previous ${range}`}><ChevronLeft className="size-5" /></button>
                    <button type="button" className={ICON_BUTTON} onClick={() => step(1)} aria-label={`Next ${range}`}><ChevronRight className="size-5" /></button>
                </div>
                <h2 className="font-sans text-lg font-semibold" aria-live="polite">{title}</h2>
                <Button size="sm" onClick={() => setDay(today)}>Today</Button>
                <div className="ml-auto"><Segmented label="Calendar range" value={range} onChange={setRange} options={[{ id: "week", label: "Week" }, { id: "month", label: "Month" }]} /></div>
            </div>

            {undated.length > 0 && (
                <div className="rounded-2xl border-2 border-dashed border-line p-3">
                    <p className="mb-2 text-sm font-semibold text-muted">Drafts without a date<span className="hidden pointer-fine:inline">. Drag one onto a day.</span></p>
                    <div className="flex gap-2 overflow-x-auto pb-1">{undated.map((post) => <div key={post._id} className="w-44 shrink-0">{chip(post, false)}</div>)}</div>
                </div>
            )}

            <div className="flex flex-1 flex-col overflow-x-auto">
                <div className={`grid flex-1 grid-cols-7 overflow-hidden rounded-2xl border border-line bg-line gap-px ${range === "week" ? "min-w-[56rem]" : "min-w-[44rem]"}`} style={{ gridTemplateRows: range === "week" ? "auto 1fr" : "auto repeat(6, minmax(7rem, 1fr))" }}>
                    {days.slice(0, 7).map((date) => (
                        <div key={date.getTime()} className={`flex items-center justify-center gap-2 bg-surface py-2 text-sm font-semibold ${range === "week" && date.getTime() === today.getTime() ? "text-ink" : "text-muted"}`}>
                            {date.toLocaleDateString([], { weekday: "short" })}
                            {range === "week" && <span className={`flex size-7 items-center justify-center rounded-full text-[15px] ${date.getTime() === today.getTime() ? "bg-brand text-night" : "text-ink"}`}>{date.getDate()}</span>}
                        </div>
                    ))}
                    {days.map((date) => {
                        const key = dayKey(date);
                        const list = byDay.get(key) ?? [];
                        const past = date < today;
                        const outside = range === "month" && date.getMonth() !== day.getMonth();
                        const shown = range === "month" ? list.slice(0, POSTS_PER_MONTH_DAY) : list;
                        return (
                            <div
                                key={key}
                                {...dropTarget(date)}
                                className={`group relative flex min-w-0 flex-col gap-1.5 p-1.5 ${past || outside ? "bg-past" : "bg-canvas"} ${overDay === key ? "outline-3 -outline-offset-3 outline-brand" : ""}`}
                            >
                                {range === "month" && (
                                    <span className={`flex size-7 items-center justify-center rounded-full text-sm font-semibold ${date.getTime() === today.getTime() ? "bg-brand text-night" : outside ? "text-muted/70" : ""}`}>{date.getDate()}</span>
                                )}
                                {shown.map((post) => chip(post, range === "month"))}
                                {list.length > shown.length && (
                                    <button type="button" onClick={() => { setDay(date); setRange("week"); }} className="rounded-md px-1.5 text-left text-sm font-semibold text-accent hover:underline">{list.length - shown.length} more</button>
                                )}
                                {!past && (range === "week" ? (
                                    <>
                                        {freeSlots(date, allPosts, times).map((slot) => (
                                            <button key={slot.getTime()} type="button" onClick={() => newPost(slot)} className="flex items-center gap-1 rounded-lg border-2 border-dashed border-line px-2 py-1.5 text-sm font-semibold text-muted hover:border-outline hover:text-ink">
                                                <Plus className="size-3.5" aria-hidden="true" />{formatTime(slot)}
                                            </button>
                                        ))}
                                        <button type="button" onClick={() => newPostOn(date)} aria-label={`New post on ${date.toLocaleDateString()}`} className="min-h-10 flex-1 rounded-lg hover:bg-ink/4" />
                                    </>
                                ) : (
                                    <button type="button" onClick={() => newPostOn(date)} aria-label={`New post on ${date.toLocaleDateString()}`} className="absolute right-1.5 top-1.5 flex size-7 items-center justify-center rounded-full bg-pop-sun text-night opacity-0 focus-visible:opacity-100 group-hover:opacity-100">
                                        <Plus className="size-4" aria-hidden="true" />
                                    </button>
                                ))}
                            </div>
                        );
                    })}
                </div>
            </div>

            {openedPost && (
                <Dialog title={postDate(openedPost)?.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }) ?? "Draft without a date"} width="max-w-2xl" onClose={() => setOpened(null)}>
                    <div className="min-h-64 p-5"><PostCard post={openedPost} actions={actions} /></div>
                </Dialog>
            )}
        </div>
    );
}
