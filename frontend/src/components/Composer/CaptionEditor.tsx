import { useState } from "react";
import { ArrowRight, Hash, Sparkles, Undo2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../../api/axios";
import { isTooLong, textFor, textLength, TEXT_LIMITS } from "../../utils/networkRules";
import HashtagVaultDrawer from "../Scheduler/composer/HashtagVaultDrawer";
import Button from "../ui/Button";
import Menu from "../ui/Menu";
import NetworkIcon, { networkName } from "../ui/NetworkIcon";
import { FIELD, MENU_ITEM } from "../ui/styles";

export const SHARED = "all";

const REWRITES = [
    { action: "hook", label: "Stronger first line" },
    { action: "shorter", label: "Shorter" },
    { action: "longer", label: "Longer" },
    { action: "friendlier", label: "Friendlier" },
    { action: "professional", label: "More professional" },
    { action: "grammar", label: "Fix spelling and grammar" },
    { action: "hashtags", label: "Add hashtags" },
];

interface Texts {
    content: string;
    versions: Record<string, string>;
}

interface CaptionEditorProps {
    texts: Texts;
    onChange: (texts: Texts) => void;
    platforms: string[];
    /** "all", or the network whose own version is being edited */
    active: string;
    onActiveChange: (id: string) => void;
    firstComment: string;
    onMoveLinkToFirstComment: () => void;
    hashtagsOpen: boolean;
    onHashtagsOpenChange: (open: boolean) => void;
}

export default function CaptionEditor({ texts, onChange, platforms, active, onActiveChange, firstComment, onMoveLinkToFirstComment, hashtagsOpen, onHashtagsOpenChange }: CaptionEditorProps) {
    const [working, setWorking] = useState<string | null>(null);
    const [undo, setUndo] = useState<Texts | null>(null);
    const [askOpen, setAskOpen] = useState(false);
    const [idea, setIdea] = useState("");

    const { content, versions } = texts;
    const ownVersion = active !== SHARED && versions[active] !== undefined;
    const shown = active === SHARED ? content : versions[active] ?? content;

    const setShown = (value: string) =>
        onChange(active === SHARED ? { content: value, versions } : { content, versions: { ...versions, [active]: value } });

    const useSharedText = () => {
        const rest = { ...versions };
        delete rest[active];
        onChange({ content, versions: rest });
    };

    const askAi = async (label: string, request: () => Promise<Texts>) => {
        setWorking(label);
        try {
            const result = await request();
            setUndo(texts);
            onChange(result);
        } catch (error) {
            toast.error(errorMessage(error, "The AI couldn't do this right now. Please try again."));
        } finally {
            setWorking(null);
        }
    };

    const rewrite = (action: string) => askAi("Rewriting", async () => {
        const { data } = await api.post(API_PATHS.AI.REWRITE, { content: shown, action, platforms: active === SHARED ? platforms : [active] });
        return active === SHARED ? { content: data.content, versions } : { content, versions: { ...versions, [active]: data.content } };
    });

    const tailor = () => askAi("Writing versions", async () => {
        const { data } = await api.post(API_PATHS.AI.TAILOR, { content, platforms });
        toast.success("Every channel has its own version now. Open a channel's tab to read it.");
        return { content, versions: { ...versions, ...data.versions } };
    });

    const writeFromIdea = () => askAi("Writing", async () => {
        const { data } = await api.post(API_PATHS.AI.TEMPLATE, { template: "A strong first line, then the point in two to four short sentences, then one clear next step or question.", topic: idea });
        setAskOpen(false);
        setIdea("");
        return { content: data.content, versions };
    });

    const measured = active === SHARED ? platforms : [active];
    const hasLink = platforms.includes("linkedin") && !firstComment && /https?:\/\/\S+/i.test(content);

    return (
        <div>
            <div className={`rounded-2xl border-2 bg-canvas transition-colors focus-within:border-outline ${measured.some((id) => isTooLong(id, textFor(id, content, versions))) ? "border-red-500" : "border-line"}`}>
                {platforms.length > 1 && (
                    <div role="group" aria-label="Text for" className="flex gap-1 overflow-x-auto border-b border-line p-1.5">
                        {[SHARED, ...platforms].map((id) => (
                            <button
                                key={id}
                                type="button"
                                aria-pressed={active === id}
                                onClick={() => onActiveChange(id)}
                                className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${active === id ? "bg-pop-sun text-night" : "text-muted hover:bg-ink/8 hover:text-ink"}`}
                            >
                                {id === SHARED ? "All channels" : <><NetworkIcon id={id} className="size-5 rounded-md" />{networkName(id)}</>}
                                {id !== SHARED && versions[id] !== undefined && <span className="size-2 rounded-full bg-brand" title="Has its own text" />}
                            </button>
                        ))}
                    </div>
                )}

                <textarea
                    value={shown}
                    onChange={(event) => setShown(event.target.value)}
                    aria-label={active === SHARED ? "Post text" : `Post text for ${networkName(active)}`}
                    placeholder="What do you want to share?"
                    className="block min-h-44 w-full resize-y bg-transparent px-4 py-3.5 text-base leading-relaxed text-ink outline-none placeholder:text-muted"
                />

                <div className="flex flex-wrap items-center gap-1.5 border-t border-line p-2">
                    <Menu
                        label="Change the text with AI"
                        position="left-0 top-full mt-2"
                        buttonClass="flex h-9 items-center gap-1.5 rounded-full bg-pop-violet px-3.5 text-sm font-semibold text-night hover:brightness-95"
                        button={<><Sparkles className={`size-4 ${working ? "animate-spin" : ""}`} aria-hidden="true" />{working ?? "AI tools"}</>}
                    >
                        {(close) => (
                            <>
                                <button type="button" className={MENU_ITEM} onClick={() => { close(); setAskOpen(true); }}>
                                    <Wand2 className="size-4 text-accent" aria-hidden="true" />Write it from an idea
                                </button>
                                {platforms.length > 1 && (
                                    <button type="button" disabled={!content.trim() || Boolean(working)} className={MENU_ITEM} onClick={() => { close(); void tailor(); }}>
                                        <Sparkles className="size-4 text-accent" aria-hidden="true" />A version for each channel
                                    </button>
                                )}
                                <div className="my-1.5 h-px bg-line" />
                                {REWRITES.map(({ action, label }) => (
                                    <button key={action} type="button" disabled={!shown.trim() || Boolean(working)} className={MENU_ITEM} onClick={() => { close(); void rewrite(action); }}>
                                        {label}
                                    </button>
                                ))}
                            </>
                        )}
                    </Menu>
                    <button type="button" onClick={() => onHashtagsOpenChange(true)} className="flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-muted hover:bg-ink/8 hover:text-ink">
                        <Hash className="size-4" aria-hidden="true" />Hashtags
                    </button>
                    {undo && (
                        <button type="button" onClick={() => { onChange(undo); setUndo(null); }} className="flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-muted hover:bg-ink/8 hover:text-ink">
                            <Undo2 className="size-4" aria-hidden="true" />Undo AI
                        </button>
                    )}
                    {ownVersion && (
                        <button type="button" onClick={useSharedText} className="h-9 rounded-full px-3 text-sm font-semibold text-muted hover:bg-ink/8 hover:text-ink">Use the shared text</button>
                    )}
                    <div className="ml-auto flex flex-wrap justify-end gap-x-3 gap-y-1 pr-1.5">
                        {measured.map((id) => {
                            const text = textFor(id, content, versions);
                            const over = isTooLong(id, text);
                            return (
                                <span key={id} className={`flex items-center gap-1.5 text-sm tabular-nums ${over ? "font-bold text-accent" : "text-muted"}`}>
                                    <NetworkIcon id={id} className="size-5 rounded-md" />
                                    {textLength(id, text).toLocaleString("en-US")} / {TEXT_LIMITS[id].toLocaleString("en-US")}
                                </span>
                            );
                        })}
                    </div>
                </div>
            </div>

            {askOpen && (
                <form
                    className="mt-3 flex flex-wrap items-center gap-2.5 rounded-2xl bg-pop-violet p-3 text-night"
                    onSubmit={(event) => { event.preventDefault(); void writeFromIdea(); }}
                >
                    <label className="min-w-0 flex-1 basis-60">
                        <span className="sr-only">What is the post about?</span>
                        <input autoFocus value={idea} onChange={(event) => setIdea(event.target.value)} maxLength={300} placeholder="What is the post about?" className={`${FIELD} bg-surface`} />
                    </label>
                    <Button type="submit" variant="outline" loading={working === "Writing"} disabled={!idea.trim()}>Write it</Button>
                    <button type="button" className="px-2 text-[15px] font-semibold" onClick={() => setAskOpen(false)}>Cancel</button>
                </form>
            )}

            {hasLink && (
                <button type="button" onClick={onMoveLinkToFirstComment} className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                    Move the link to the first LinkedIn comment<ArrowRight className="size-4" aria-hidden="true" />
                </button>
            )}

            <HashtagVaultDrawer isOpen={hashtagsOpen} onClose={() => onHashtagsOpenChange(false)} content={shown} onContentChange={setShown} selectedPlatforms={active === SHARED ? platforms : [active]} />
        </div>
    );
}
