import { useState } from "react";
import { toast } from "sonner";
import { api, errorMessage } from "../../../api/axios";
import Button from "../../ui/Button";
import Dialog from "../../ui/Dialog";
import { FIELD } from "../../ui/styles";
import type { Post } from "../types";

interface EditYoutubeDescriptionModalProps {
    post: Post;
    onClose: () => void;
    onSuccess: (updatedPostId: string, newContent: string) => void;
}

const LIMIT = 5000;

/** Changes the description of a video that is already on YouTube */
export default function EditYoutubeDescriptionModal({ post, onClose, onSuccess }: EditYoutubeDescriptionModalProps) {
    const [description, setDescription] = useState(post.content ?? "");
    const [saving, setSaving] = useState(false);
    const tooLong = description.length > LIMIT;

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        // YouTube does not accept angle brackets
        const content = description.replace(/[<>]/g, "");
        setSaving(true);
        try {
            await api.post(`/api/posts/${post._id}/youtube/edit`, { content });
            toast.success("The description on YouTube is updated.");
            onSuccess(post._id, content);
            onClose();
        } catch (error) {
            toast.error(errorMessage(error, "The description could not be changed."));
            setSaving(false);
        }
    };

    return (
        <Dialog
            title="YouTube description"
            width="max-w-xl"
            onClose={() => !saving && onClose()}
            footer={
                <>
                    <span className={`mr-auto text-sm tabular-nums ${tooLong ? "font-bold text-accent" : "text-muted"}`}>{description.length.toLocaleString()} / {LIMIT.toLocaleString()}</span>
                    <Button variant="ghost" disabled={saving} onClick={onClose}>Cancel</Button>
                    <Button type="submit" form="youtube-description" variant="primary" loading={saving} disabled={saving || tooLong}>Update on YouTube</Button>
                </>
            }
        >
            <form id="youtube-description" onSubmit={save} className="p-5">
                <textarea aria-label="Video description" rows={10} value={description} onChange={(event) => setDescription(event.target.value)} className={`${FIELD} resize-y`} />
            </form>
        </Dialog>
    );
}
