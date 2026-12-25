import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../../api/axios";
import { useAppData } from "../../context/AppDataContext";
import { moveToDay } from "../../utils/postUtils";
import EditYoutubeDescriptionModal from "../Scheduler/modals/EditYoutubeDescriptionModal";
import MediaLightboxModal from "../Scheduler/modals/MediaLightboxModal";
import PostAnalyticsModal from "../Scheduler/modals/PostAnalyticsModal";
import type { AnalyticsData, Post } from "../Scheduler/types";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";
import { describeTime } from "../Composer/TimeMenu";

export interface PostActions {
    remove: (post: Post) => void;
    retry: (post: Post) => Promise<void>;
    move: (post: Post, day: Date) => Promise<void>;
    showResults: (post: Post) => Promise<void>;
    showMedia: (url: string, type: "image" | "video") => void;
    editDescription: (post: Post) => void;
}

/** Everything that can be done to a post outside the composer, with the windows it needs */
export function usePostActions(): { actions: PostActions; windows: ReactNode } {
    const { replacePost, removePost, refreshPosts } = useAppData();
    const [removing, setRemoving] = useState<Post | null>(null);
    const [busy, setBusy] = useState(false);
    const [media, setMedia] = useState<{ url: string; type: "image" | "video" } | null>(null);
    const [results, setResults] = useState<{ id: string; data: AnalyticsData | null } | null>(null);
    const [describing, setDescribing] = useState<Post | null>(null);

    const actions: PostActions = {
        remove: setRemoving,
        showMedia: (url, type) => setMedia({ url, type }),
        editDescription: setDescribing,

        retry: async (post) => {
            try {
                const { data } = await api.post(API_PATHS.POSTS.RETRY(post._id));
                replacePost(data);
                toast.success("Trying again now.");
            } catch (error) {
                toast.error(errorMessage(error, "The post could not be sent again."));
            }
        },

        move: async (post, day) => {
            const date = moveToDay(post.scheduledFor, day);
            if (date <= new Date()) {
                toast.error("That time has passed. Open the post to choose another one.");
                return;
            }
            replacePost({ ...post, scheduledFor: date.toISOString() });
            try {
                await api.patch(API_PATHS.POSTS.RESCHEDULE(post._id), { scheduledFor: date.toISOString() });
                toast.success(`Moved to ${describeTime(date)}.`);
            } catch (error) {
                replacePost(post);
                toast.error(errorMessage(error, "The post could not be moved."));
            }
            void refreshPosts();
        },

        showResults: async (post) => {
            setResults({ id: post._id, data: null });
            try {
                const { data } = await api.get(API_PATHS.POSTS.ANALYTICS(post._id));
                setResults({ id: post._id, data: data?.data || data?.analytics || data });
            } catch (error) {
                setResults(null);
                toast.error(errorMessage(error, "The results could not be loaded."));
            }
        },
    };

    const confirmRemove = async () => {
        if (!removing) return;
        setBusy(true);
        try {
            await api.delete(API_PATHS.POSTS.DELETE(removing._id));
            removePost(removing._id);
            toast.success("Post deleted.");
            setRemoving(null);
        } catch (error) {
            toast.error(errorMessage(error, "The post could not be deleted."));
        } finally {
            setBusy(false);
        }
    };

    return {
        actions,
        windows: (
            <>
                {removing && (
                    <Dialog
                        title={removing.status === "draft" ? "Delete this draft?" : "Delete this post?"}
                        width="max-w-md"
                        onClose={() => setRemoving(null)}
                        footer={
                            <>
                                <Button variant="ghost" onClick={() => setRemoving(null)}>Keep it</Button>
                                <Button variant="danger" loading={busy} onClick={confirmRemove}>Delete</Button>
                            </>
                        }
                    >
                        <div className="space-y-3 p-5 text-[15px]">
                            {removing.content && <p className="line-clamp-3 rounded-xl bg-ink/6 p-3">{removing.content}</p>}
                            <p className="text-muted">It will not be published, and it can't be brought back.</p>
                        </div>
                    </Dialog>
                )}
                <MediaLightboxModal media={media} onClose={() => setMedia(null)} />
                <PostAnalyticsModal postId={results?.id ?? null} analyticsData={results?.data ?? null} loading={results !== null && results.data === null} onClose={() => setResults(null)} />
                {describing && (
                    <EditYoutubeDescriptionModal post={describing} onClose={() => setDescribing(null)} onSuccess={(_id, content) => replacePost({ ...describing, content })} />
                )}
            </>
        ),
    };
}
