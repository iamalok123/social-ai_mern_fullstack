import { ChartColumn, Copy, Ellipsis, ExternalLink, FileText, Pencil, Play, RotateCw, Trash2 } from "lucide-react";
import { useComposer } from "../../context/ComposerContext";
import { formatTime, isEditable, isVideoUrl, mediaOf, postDate } from "../../utils/postUtils";
import type { Post } from "../Scheduler/types";
import Button from "../ui/Button";
import Menu from "../ui/Menu";
import NetworkIcon, { networkName } from "../ui/NetworkIcon";
import { ICON_BUTTON, MENU_ITEM, PANEL } from "../ui/styles";
import StatusBadge from "./StatusBadge";
import type { PostActions } from "./usePostActions";

/** One network's logo with a mark for what happened there, linked to the post when the network gave us its address */
function ChannelMark({ post, id }: { post: Post; id: string }) {
    const result = post.platformDetails?.[id];
    const failed = result?.status === "failed";
    const icon = (
        <span className="relative block">
            <NetworkIcon id={id} className="size-7 rounded-lg" />
            {failed && <span className="absolute -right-1 -top-1 flex size-3.5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold leading-none text-white" aria-hidden="true">!</span>}
        </span>
    );
    return result?.platformPostUrl
        ? <a href={result.platformPostUrl} target="_blank" rel="noreferrer" title={`Open on ${networkName(id)}`} className="flex items-center gap-1 rounded-lg text-muted hover:text-ink">{icon}<ExternalLink className="size-3.5" aria-hidden="true" /></a>
        : icon;
}

export default function PostCard({ post, actions }: { post: Post; actions: PostActions }) {
    const openComposer = useComposer();
    const date = postDate(post);
    const media = mediaOf(post);
    const editable = isEditable(post);
    const sent = post.status === "published" || post.status === "partially_published";
    const failures = post.platforms
        .filter((id) => post.platformDetails?.[id]?.status === "failed")
        .map((id) => `${networkName(id)}: ${post.platformDetails![id]!.failedReason ?? "not sent"}`);

    return (
        <article className={`${PANEL} flex gap-4 p-4 transition-shadow hover:shadow-md`}>
            <div className="hidden w-20 shrink-0 pt-0.5 text-[15px] font-semibold tabular-nums sm:block">{date ? formatTime(date) : "No time"}</div>
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    {post.platforms.map((id) => <ChannelMark key={id} post={post} id={id} />)}
                    <span className="text-[15px] font-semibold sm:hidden">{date ? formatTime(date) : "No time"}</span>
                    {post.status !== "scheduled" && <StatusBadge status={post.status} />}
                    {post.tags?.map((tag) => <span key={tag} className="rounded-full bg-pop-sky px-2.5 py-0.5 text-sm font-semibold text-night">{tag}</span>)}
                </div>
                <p className={`mt-2.5 line-clamp-3 whitespace-pre-line break-words text-[15px] leading-relaxed ${post.content ? "" : "text-muted"}`}>{post.content || "No text yet"}</p>
                {(failures.length > 0 || (post.status === "failed" && post.failedReason)) && (
                    <ul className="mt-2.5 space-y-1 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
                        {(failures.length > 0 ? failures : [post.failedReason]).map((reason) => <li key={reason} className="break-words">{reason}</li>)}
                    </ul>
                )}
                <div className="mt-3 flex items-center gap-2">
                    {editable && post.status !== "failed" && (
                        <Button size="sm" onClick={() => openComposer({ post })}><Pencil className="size-3.5" aria-hidden="true" />{post.status === "draft" ? "Finish" : "Edit"}</Button>
                    )}
                    {(post.status === "failed" || post.status === "partially_published") && (
                        <Button size="sm" onClick={() => actions.retry(post)}><RotateCw className="size-3.5" aria-hidden="true" />Try again</Button>
                    )}
                    {post.status === "failed" && <Button size="sm" variant="ghost" onClick={() => openComposer({ post })}>Edit</Button>}
                    {sent && <Button size="sm" onClick={() => actions.showResults(post)}><ChartColumn className="size-3.5" aria-hidden="true" />Results</Button>}
                    <Menu label="More" position="left-0 top-full mt-1" buttonClass={ICON_BUTTON} button={<Ellipsis className="size-5" aria-hidden="true" />}>
                        {(close) => (
                            <>
                                <button type="button" className={MENU_ITEM} onClick={() => { close(); openComposer({ copyOf: post }); }}><Copy className="size-4" aria-hidden="true" />Make a copy</button>
                                {post.status === "published" && post.platforms.includes("youtube") && (
                                    <button type="button" className={MENU_ITEM} onClick={() => { close(); actions.editDescription(post); }}><FileText className="size-4" aria-hidden="true" />Edit YouTube description</button>
                                )}
                                {editable && <button type="button" className={`${MENU_ITEM} text-accent`} onClick={() => { close(); actions.remove(post); }}><Trash2 className="size-4" aria-hidden="true" />Delete</button>}
                            </>
                        )}
                    </Menu>
                </div>
            </div>
            {media.length > 0 && (
                <button
                    type="button"
                    aria-label="View media"
                    onClick={() => actions.showMedia(media[0], isVideoUrl(media[0]) ? "video" : "image")}
                    className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-ink/8 sm:size-28"
                >
                    {isVideoUrl(media[0])
                        ? <><video src={media[0]} preload="metadata" muted className="size-full object-cover" /><Play className="absolute left-1/2 top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full bg-night/75 fill-white p-2 text-white" aria-hidden="true" /></>
                        : <img src={media[0]} alt="" loading="lazy" className="size-full object-cover" />}
                    {media.length > 1 && <span className="absolute bottom-1 right-1 rounded-md bg-night/80 px-1.5 text-sm font-semibold text-white">+{media.length - 1}</span>}
                </button>
            )}
        </article>
    );
}
