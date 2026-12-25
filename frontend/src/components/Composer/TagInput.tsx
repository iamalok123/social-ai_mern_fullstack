import { useState } from "react";
import { Tag, X } from "lucide-react";

const MAX_TAGS = 5;

interface TagInputProps {
    tags: string[];
    known: string[];
    onChange: (tags: string[]) => void;
}

/** Labels only the user sees, for finding posts again */
export default function TagInput({ tags, known, onChange }: TagInputProps) {
    const [text, setText] = useState("");
    const add = () => {
        const tag = text.trim().slice(0, 30);
        if (tag && !tags.includes(tag) && tags.length < MAX_TAGS) onChange([...tags, tag]);
        setText("");
    };
    return (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-line bg-canvas px-3 py-2 focus-within:border-outline">
            <Tag className="size-4 text-muted" aria-hidden="true" />
            {tags.map((tag) => (
                <span key={tag} className="flex items-center gap-1 rounded-full bg-pop-sky py-0.5 pl-2.5 pr-1 text-sm font-semibold text-night">
                    {tag}
                    <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((item) => item !== tag))} className="rounded-full p-0.5 hover:bg-night/15"><X className="size-3.5" /></button>
                </span>
            ))}
            {tags.length < MAX_TAGS && (
                <input
                    value={text}
                    list="known-tags"
                    aria-label="Add a tag"
                    placeholder={tags.length ? "Add another" : "Add a tag, only you see it"}
                    onChange={(event) => setText(event.target.value)}
                    onBlur={add}
                    onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                            event.preventDefault();
                            add();
                        } else if (event.key === "Backspace" && !text) onChange(tags.slice(0, -1));
                    }}
                    className="min-w-32 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
                />
            )}
            <datalist id="known-tags">{known.filter((tag) => !tags.includes(tag)).map((tag) => <option key={tag} value={tag} />)}</datalist>
        </div>
    );
}
