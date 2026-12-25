import { useState } from "react";
import { ArrowLeft, Check, Pencil, Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../../api/axios";
import { useAppData } from "../../context/AppDataContext";
import { TextField } from "../Creator/Fields";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";
import type { Idea } from "./types/idea";

interface AiBrainstormModalProps {
    onClose: () => void;
    onSave: (idea: Idea) => Promise<boolean>;
    /** Opens the idea in its own window first */
    onEdit: (idea: Idea) => void;
}

const COLORS = ["bg-pop-sun", "bg-pop-sky", "bg-pop-pink", "bg-pop-mint"];

export default function AiBrainstormModal({ onClose, onSave, onEdit }: AiBrainstormModalProps) {
    const { profile } = useAppData();
    // Starts with what the creator told us; null means "not changed here"
    const [ownNiche, setNiche] = useState<string | null>(null);
    const [ownAudience, setAudience] = useState<string | null>(null);
    const [topic, setTopic] = useState("");
    const [ideas, setIdeas] = useState<Idea[]>([]);
    const [added, setAdded] = useState<string[]>([]);
    const [thinking, setThinking] = useState(false);
    const niche = ownNiche ?? profile?.niche ?? "";
    const audience = ownAudience ?? profile?.audience ?? "";

    const think = async () => {
        setThinking(true);
        try {
            const { data } = await api.post(API_PATHS.IDEAS.GENERATE_AI, { businessType: niche.trim(), targetAudience: audience.trim(), topic: topic.trim() });
            const found = Array.isArray(data?.ideas) ? data.ideas : [];
            setIdeas(found.map((item: any, index: number) => ({
                id: `ai-${Date.now()}-${index}`,
                title: item.title,
                description: item.description ?? "",
                columnId: "backlog",
                tags: item.tags ?? [],
                createdAt: new Date().toISOString(),
            })));
            setAdded([]);
            if (found.length === 0) toast.error("The AI had no ideas this time. Please try again.");
        } catch (error) {
            toast.error(errorMessage(error, "The AI couldn't think of ideas right now. Please try again."));
        } finally {
            setThinking(false);
        }
    };

    const add = async (idea: Idea) => {
        setAdded((list) => [...list, idea.id]);
        if (!(await onSave(idea))) setAdded((list) => list.filter((id) => id !== idea.id));
    };

    return (
        <Dialog
            title="Ideas from AI"
            width={ideas.length > 0 ? "max-w-3xl" : "max-w-lg"}
            onClose={onClose}
            footer={ideas.length > 0 ? (
                <>
                    <Button variant="ghost" onClick={() => setIdeas([])}><ArrowLeft className="size-4" aria-hidden="true" />Back</Button>
                    <Button className="ml-auto" loading={thinking} onClick={think}>{!thinking && <RefreshCw className="size-4" aria-hidden="true" />}Four others</Button>
                    <Button variant="primary" onClick={onClose}>Done</Button>
                </>
            ) : (
                <Button type="submit" form="ideas-form" variant="primary" loading={thinking} disabled={thinking || (!niche.trim() && !audience.trim() && !topic.trim())}>Get four ideas</Button>
            )}
        >
            {ideas.length === 0 ? (
                <form id="ideas-form" onSubmit={(event) => { event.preventDefault(); void think(); }} className="space-y-5 p-5">
                    <TextField label="I post about" value={niche} onChange={setNiche} maxLength={160} placeholder="Sourdough baking for beginners" />
                    <TextField label="For" value={audience} onChange={setAudience} maxLength={200} placeholder="Busy people who want to bake at home" />
                    <TextField autoFocus label="This time" value={topic} onChange={setTopic} maxLength={200} placeholder="Optional: a launch, a season, a question" />
                </form>
            ) : (
                <ul className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2">
                    {ideas.map((idea, index) => {
                        const isAdded = added.includes(idea.id);
                        return (
                            <li key={idea.id} className="flex flex-col overflow-hidden rounded-2xl border border-line">
                                <h3 className={`px-4 py-3 font-semibold text-night ${COLORS[index % COLORS.length]}`}>{idea.title}</h3>
                                <p className="flex-1 whitespace-pre-line px-4 py-3 text-[15px]">{idea.description}</p>
                                <div className="flex gap-2 px-4 pb-4">
                                    <Button size="sm" disabled={isAdded} onClick={() => add(idea)}>{isAdded ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}{isAdded ? "Added" : "Add"}</Button>
                                    {!isAdded && <Button size="sm" variant="ghost" onClick={() => onEdit(idea)}><Pencil className="size-3.5" aria-hidden="true" />Edit first</Button>}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Dialog>
    );
}
