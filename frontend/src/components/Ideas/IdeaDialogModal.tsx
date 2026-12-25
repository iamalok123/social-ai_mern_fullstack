import { useState } from "react";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../../api/axios";
import { TextField } from "../Creator/Fields";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";
import Menu from "../ui/Menu";
import { FIELD, MENU_ITEM } from "../ui/styles";
import IdeaImages from "./IdeaImages";
import type { Column, Idea } from "./types/idea";

interface IdeaDialogModalProps {
    /** An idea to change, or a new one that is already filled in */
    idea?: Idea;
    columns: Column[];
    defaultColumnId: string;
    onClose: () => void;
    onSave: (idea: Idea) => Promise<boolean>;
}

const CHANGES = [
    { action: "longer", label: "Longer" },
    { action: "shorter", label: "Shorter" },
    { action: "grammar", label: "Fix spelling and grammar" },
];

export default function IdeaDialogModal({ idea, columns, defaultColumnId, onClose, onSave }: IdeaDialogModalProps) {
    const [title, setTitle] = useState(idea?.title ?? "");
    const [description, setDescription] = useState(idea?.description ?? "");
    const [columnId, setColumnId] = useState(idea?.columnId ?? defaultColumnId);
    const [images, setImages] = useState(idea?.images ?? []);
    const [tags, setTags] = useState((idea?.tags ?? []).join(", "));
    const [uploading, setUploading] = useState(false);
    const [rewriting, setRewriting] = useState(false);
    const [saving, setSaving] = useState(false);

    const rewrite = async (action: string) => {
        setRewriting(true);
        try {
            const { data } = await api.post(API_PATHS.AI.REWRITE, { content: description, action, platforms: [] });
            setDescription(data.content);
        } catch (error) {
            toast.error(errorMessage(error, "The AI couldn't change this right now. Please try again."));
        } finally {
            setRewriting(false);
        }
    };

    const save = async (event: React.FormEvent) => {
        event.preventDefault();
        setSaving(true);
        const saved = await onSave({
            id: idea?.id ?? `idea-${Date.now()}`,
            title: title.trim(),
            description: description.trim(),
            columnId,
            images,
            tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
            createdAt: idea?.createdAt ?? new Date().toISOString(),
        });
        if (!saved) setSaving(false);
    };

    return (
        <Dialog
            title={idea ? "Edit idea" : "New idea"}
            width="max-w-xl"
            onClose={onClose}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>Cancel</Button>
                    <Button type="submit" form="idea-form" variant="primary" loading={saving} disabled={!title.trim() || uploading || saving}>Save idea</Button>
                </>
            }
        >
            <form id="idea-form" onSubmit={save} className="space-y-5 overflow-y-auto p-5">
                <TextField autoFocus label="Idea" value={title} onChange={setTitle} maxLength={200} placeholder="Three mistakes with a French press" />
                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <label htmlFor="idea-notes" className="font-semibold">Notes</label>
                        <Menu
                            label="Change the notes with AI"
                            buttonClass="flex h-9 items-center gap-1.5 rounded-full bg-pop-violet px-3.5 text-sm font-semibold text-night hover:brightness-95"
                            button={<><Sparkles className={`size-4 ${rewriting ? "animate-spin" : ""}`} aria-hidden="true" />{rewriting ? "Writing" : "AI tools"}</>}
                        >
                            {(close) => CHANGES.map(({ action, label }) => (
                                <button key={action} type="button" disabled={!description.trim() || rewriting} className={MENU_ITEM} onClick={() => { close(); void rewrite(action); }}>{label}</button>
                            ))}
                        </Menu>
                    </div>
                    <textarea id="idea-notes" rows={5} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What to show, what to say" className={`${FIELD} resize-y`} />
                </div>
                <IdeaImages images={images} onChange={setImages} onBusyChange={setUploading} />
                <div className="grid gap-5 sm:grid-cols-2">
                    <TextField label="Tags" value={tags} onChange={setTags} maxLength={200} placeholder="Reel, Behind the scenes" />
                    <label className="block font-semibold">
                        <span className="mb-2 block">Column</span>
                        <select value={columnId} onChange={(event) => setColumnId(event.target.value)} className={`${FIELD} font-normal`}>
                            {columns.map((column) => <option key={column.id} value={column.id}>{column.title}</option>)}
                        </select>
                    </label>
                </div>
            </form>
        </Dialog>
    );
}
