import { CalendarPlus, FileText, Plus, Send, Smile } from "lucide-react";
import { useAppData } from "../../context/AppDataContext";
import { useComposer } from "../../context/ComposerContext";
import { addDays, dayKey, dayTitle, formatTime, freeSlots, groupByDay, startOfDay, type PublishView } from "../../utils/postUtils";
import type { Post } from "../Scheduler/types";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import PostCard from "./PostCard";
import type { PostActions } from "./usePostActions";

const EMPTY = {
    queue: { icon: CalendarPlus, color: "bg-pop-sun", title: "Your queue is empty" },
    drafts: { icon: FileText, color: "bg-pop-violet", title: "No drafts", text: "Save a post without a date and it waits here." },
    sent: { icon: Send, color: "bg-pop-sky", title: "Nothing sent yet", text: "Published posts show up here with their results." },
    failed: { icon: Smile, color: "bg-pop-mint", title: "All good", text: "Posts that a channel refused would show up here." },
};

/** Days that always show in the queue, with free times to fill */
const DAYS_AHEAD = 5;

interface PostListProps {
    view: PublishView;
    posts: Post[];
    filtered: boolean;
    channel: string | null;
    actions: PostActions;
}

export default function PostList({ view, posts, filtered, channel, actions }: PostListProps) {
    const { posts: allPosts, times } = useAppData();
    const openComposer = useComposer();
    const groups = groupByDay(posts, view === "sent" || view === "failed");
    const newPost = (date?: Date) => openComposer({ date, platforms: channel ? [channel] : undefined });

    if (view !== "queue" && groups.length === 0) {
        if (filtered) return <EmptyState {...EMPTY[view]} title="Nothing matches these filters" text={undefined} />;
        return <EmptyState {...EMPTY[view]}>{view !== "failed" && <Button variant="primary" onClick={() => newPost()}>Create a post</Button>}</EmptyState>;
    }

    const days = [...groups];
    if (view === "queue") {
        const today = startOfDay(new Date());
        for (let offset = 0; offset < DAYS_AHEAD; offset++) {
            const date = addDays(today, offset);
            if (!days.some((group) => group.key === dayKey(date))) days.push({ key: dayKey(date), date, posts: [] });
        }
        days.sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0));
    }

    return (
        <div className="mx-auto max-w-4xl space-y-8">
            {view === "queue" && (
                <p className="text-sm text-muted">
                    {times?.source === "results" ? "Free times come from your past results." : "Free times are common posting times. They change to your own best times once you have results."}
                </p>
            )}
            {days.map((group) => {
                const slots = view === "queue" && group.date && group.date < addDays(new Date(), DAYS_AHEAD) ? freeSlots(group.date, allPosts, times) : [];
                if (group.posts.length === 0 && slots.length === 0) return null;
                return (
                    <section key={group.key} aria-label={group.date ? group.date.toLocaleDateString() : "No date"}>
                        <h2 className="mb-3 flex items-baseline gap-2 font-sans text-lg font-semibold">
                            {group.date ? dayTitle(group.date) : "No date"}
                            {group.date && <span className="font-body text-[15px] font-normal text-muted">{group.date.toLocaleDateString([], { month: "long", day: "numeric" })}</span>}
                        </h2>
                        <div className="space-y-2.5">
                            {group.posts.map((post) => <PostCard key={post._id} post={post} actions={actions} />)}
                            {slots.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {slots.map((slot) => (
                                        <button key={slot.getTime()} type="button" onClick={() => newPost(slot)} className="group flex flex-1 basis-36 items-center gap-2 rounded-2xl border-2 border-dashed border-line px-4 py-3 text-[15px] font-semibold text-muted hover:border-outline hover:bg-surface hover:text-ink">
                                            <Plus className="size-4 transition-transform group-hover:rotate-90" aria-hidden="true" />{formatTime(slot)}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}
