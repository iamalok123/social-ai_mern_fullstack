import { useSearchParams } from "react-router-dom";
import { CalendarDays, CalendarPlus, List, Search, Send } from "lucide-react";
import { useAppData } from "../context/AppDataContext";
import { useComposer } from "../context/ComposerContext";
import PostCalendar from "../components/Publish/PostCalendar";
import PostList from "../components/Publish/PostList";
import { usePostActions } from "../components/Publish/usePostActions";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import { networkName } from "../components/ui/NetworkIcon";
import PageHeader, { PageBody } from "../components/ui/PageHeader";
import { Segmented, Tabs } from "../components/ui/Tabs";
import { ICON_BUTTON } from "../components/ui/styles";
import { exportPostsToICalendar } from "../utils/calendarExportUtils";
import { PUBLISH_VIEWS, tagsOf, type PublishView } from "../utils/postUtils";

const VIEWS = Object.keys(PUBLISH_VIEWS) as PublishView[];
const SELECT = "h-9 rounded-full border-2 border-line bg-surface px-3 text-sm font-semibold text-ink outline-none focus:border-outline";

export default function Publish() {
    const { posts, postsState, refreshPosts, accounts } = useAppData();
    const openComposer = useComposer();
    const { actions, windows } = usePostActions();
    // Kept in the address, so that Back and a reload lead to the same view
    const [params, setParams] = useSearchParams();
    const view = VIEWS.find((id) => id === params.get("view")) ?? "queue";
    const layout = params.get("layout") === "calendar" ? "calendar" : "list";
    const channel = params.get("channel");
    const tag = params.get("tag");
    const search = params.get("search") ?? "";

    const set = (name: string, value: string | null) => {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value);
        else next.delete(name);
        setParams(next, { replace: true });
    };

    const matching = posts.filter((post) =>
        (!channel || post.platforms.includes(channel))
        && (!tag || post.tags?.includes(tag))
        && (!search || post.content.toLowerCase().includes(search.toLowerCase())));
    const count = (id: PublishView) => matching.filter(PUBLISH_VIEWS[id].includes).length;
    const channels = Array.from(new Set([...accounts.map((account) => account.platform as string), ...posts.flatMap((post) => post.platforms)]));
    const tags = tagsOf(posts);

    return (
        <>
            <PageHeader
                icon={Send}
                color="bg-pop-coral"
                title={channel ? networkName(channel) : "Publish"}
                actions={
                    <>
                        <Segmented label="Layout" value={layout} onChange={(value) => set("layout", value === "calendar" ? value : null)} options={[{ id: "list", label: "List", icon: List }, { id: "calendar", label: "Calendar", icon: CalendarDays }]} />
                        <Button variant="primary" className="max-sm:hidden" onClick={() => openComposer({ platforms: channel ? [channel] : undefined })}>New post</Button>
                    </>
                }
                tabs={layout === "list" && <Tabs label="Posts" value={view} onChange={(value) => set("view", value === "queue" ? null : value)} options={VIEWS.map((id) => ({ id, label: PUBLISH_VIEWS[id].label, count: postsState === "ready" ? count(id) : undefined }))} />}
                filters={
                    <>
                        <label className="relative">
                            <span className="sr-only">Search posts</span>
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                            <input type="search" value={search} onChange={(event) => set("search", event.target.value || null)} placeholder="Search" className={`${SELECT} w-36 pl-9 font-normal placeholder:text-muted`} />
                        </label>
                        {channels.length > 1 && (
                            <select aria-label="Channel" value={channel ?? ""} onChange={(event) => set("channel", event.target.value || null)} className={SELECT}>
                                <option value="">All channels</option>
                                {channels.map((id) => <option key={id} value={id}>{networkName(id)}</option>)}
                            </select>
                        )}
                        {tags.length > 0 && (
                            <select aria-label="Tag" value={tag ?? ""} onChange={(event) => set("tag", event.target.value || null)} className={SELECT}>
                                <option value="">All tags</option>
                                {tags.map((name) => <option key={name}>{name}</option>)}
                            </select>
                        )}
                        <button type="button" onClick={() => exportPostsToICalendar(posts)} aria-label="Download as a calendar file" title="Download as a calendar file" className={ICON_BUTTON}><CalendarPlus className="size-4.5" /></button>
                    </>
                }
            />
            <PageBody>
                {postsState === "loading" ? (
                    <div className="mx-auto max-w-4xl space-y-3" role="status" aria-label="Loading posts">{[0, 1, 2].map((index) => <div key={index} className="h-36 animate-pulse rounded-2xl bg-ink/6" />)}</div>
                ) : postsState === "error" ? (
                    <EmptyState icon={Send} color="bg-pop-coral" title="Your posts didn't load" text="Check your connection and try again."><Button onClick={refreshPosts}>Try again</Button></EmptyState>
                ) : layout === "calendar" ? (
                    <PostCalendar posts={matching} channel={channel} actions={actions} />
                ) : (
                    <PostList view={view} posts={matching.filter(PUBLISH_VIEWS[view].includes)} filtered={Boolean(tag || search || channel)} channel={channel} actions={actions} />
                )}
            </PageBody>
            {windows}
        </>
    );
}
