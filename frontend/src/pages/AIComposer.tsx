import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { CalendarRange, ImageIcon, Lightbulb, PenLine, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../api/axios";
import WeekPlanner from "../components/Creator/WeekPlanner";
import { CREATE_TABS } from "../components/Shell/nav";
import { useComposer } from "../context/ComposerContext";
import Button from "../components/ui/Button";
import PageHeader, { PageBody } from "../components/ui/PageHeader";
import { LinkTabs, Segmented } from "../components/ui/Tabs";
import { FIELD, ICON_BUTTON, PANEL } from "../components/ui/styles";

type Mode = "post" | "week";
const TONES = ["Professional", "Creative", "Funny", "Minimalist", "Excited"];
const ANGLE_COLORS = ["bg-pop-sky", "bg-pop-mint", "bg-pop-pink"];

interface Variation {
    angle: string;
    hook: string;
    content: string;
}

export default function AIComposer() {
    const { state } = useLocation();
    const openComposer = useComposer();
    const [mode, setMode] = useState<Mode>("post");
    const [prompt, setPrompt] = useState<string>(state?.prompt ?? "");
    const [tone, setTone] = useState(TONES[0]);
    const [withImage, setWithImage] = useState(true);
    const [working, setWorking] = useState<"post" | "angles" | null>(null);
    const [variations, setVariations] = useState<Variation[]>([]);
    const [history, setHistory] = useState<any[]>([]);
    const [deleting, setDeleting] = useState<string | null>(null);

    const loadHistory = useCallback(() => {
        api.get(API_PATHS.POSTS.GET_GENERATIONS)
            .then(({ data }) => setHistory(Array.isArray(data) ? data : []))
            .catch((error) => toast.error(errorMessage(error, "Your earlier texts didn't load.")));
    }, []);
    useEffect(loadHistory, [loadHistory]);

    const run = async (kind: "post" | "angles") => {
        if (!prompt.trim()) {
            toast.error("Say what the post is about first.");
            return;
        }
        setWorking(kind);
        try {
            if (kind === "angles") {
                const { data } = await api.post(API_PATHS.POSTS.GENERATE_VARIATIONS, { prompt, tone });
                setVariations(data?.variations ?? []);
            } else {
                const { data } = await api.post(API_PATHS.POSTS.GENERATE, { prompt, tone, generateImage: withImage });
                setHistory((list) => [data, ...list]);
                openComposer({ content: data.content, mediaUrls: data.mediaUrl ? [data.mediaUrl] : [] });
            }
        } catch (error) {
            toast.error(errorMessage(error, "The AI couldn't write this right now. Please try again."));
        } finally {
            setWorking(null);
        }
    };

    const remove = async (id: string) => {
        setDeleting(id);
        try {
            await api.delete(API_PATHS.POSTS.DELETE_GENERATION(id));
            setHistory((list) => list.filter((item) => item._id !== id));
        } catch (error) {
            toast.error(errorMessage(error, "This text could not be deleted."));
        } finally {
            setDeleting(null);
        }
    };

    return (
        <>
            <PageHeader
                icon={Lightbulb}
                color="bg-pop-violet"
                title="Create"
                actions={<Segmented label="What to write" value={mode} onChange={setMode} options={[{ id: "post", label: "One post", icon: PenLine }, { id: "week", label: "A whole week", icon: CalendarRange }]} />}
                tabs={<LinkTabs label="Create" links={CREATE_TABS} />}
            />
            <PageBody>
                {mode === "week" ? <WeekPlanner /> : (
                    <div className="mx-auto max-w-5xl space-y-8">
                        <form className="rounded-3xl bg-pop-violet p-4 text-night sm:p-6" onSubmit={(event) => { event.preventDefault(); void run("post"); }}>
                            <label htmlFor="ai-prompt" className="flex items-center gap-2 font-sans text-2xl font-semibold"><Sparkles className="size-6" aria-hidden="true" />What should we write?</label>
                            <textarea id="ai-prompt" rows={4} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Our new coffee beans arrive on Monday" className={`${FIELD} mt-4 resize-y border-night bg-surface text-base`} />
                            <div className="mt-3 flex flex-wrap items-center gap-2.5">
                                <label className="contents">
                                    <span className="sr-only">Tone</span>
                                    <select value={tone} onChange={(event) => setTone(event.target.value)} className="h-10 rounded-full border-2 border-night bg-white px-3 text-[15px] font-semibold text-night">{TONES.map((name) => <option key={name}>{name}</option>)}</select>
                                </label>
                                <label className="flex h-10 cursor-pointer items-center gap-2 rounded-full border-2 border-night bg-white px-3.5 text-[15px] font-semibold text-night">
                                    <input type="checkbox" checked={withImage} onChange={(event) => setWithImage(event.target.checked)} className="size-4 accent-night" />
                                    <ImageIcon className="size-4" aria-hidden="true" />With a picture
                                </label>
                                <div className="ml-auto flex flex-wrap gap-2.5">
                                    <Button variant="ghost" className="text-night! hover:bg-night/10!" loading={working === "angles"} disabled={working !== null} onClick={() => run("angles")}>Three angles</Button>
                                    <Button type="submit" variant="primary" loading={working === "post"} disabled={working !== null}>Write post</Button>
                                </div>
                            </div>
                        </form>

                        {variations.length > 0 && (
                            <section aria-label="Three angles" className="grid gap-4 md:grid-cols-3">
                                {variations.map((variation, index) => (
                                    <article key={variation.angle} className={`${PANEL} flex flex-col overflow-hidden`}>
                                        <h2 className={`px-4 py-2.5 font-sans text-lg font-semibold text-night ${ANGLE_COLORS[index % 3]}`}>{variation.angle}</h2>
                                        <p className="flex-1 whitespace-pre-line p-4 text-[15px] leading-relaxed">{variation.content}</p>
                                        <div className="px-4 pb-4"><Button size="sm" onClick={() => openComposer({ content: variation.content })}>Use this one</Button></div>
                                    </article>
                                ))}
                            </section>
                        )}

                        {history.length > 0 && (
                            <section aria-labelledby="earlier">
                                <h2 id="earlier" className="mb-3 font-sans text-xl font-semibold">Written earlier</h2>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {history.map((item) => (
                                        <article key={item._id} className={`${PANEL} flex flex-col overflow-hidden`}>
                                            {item.mediaUrl && <img src={item.mediaUrl} alt="" loading="lazy" className="aspect-video w-full object-cover" />}
                                            <p className="line-clamp-4 flex-1 break-words p-4 text-[15px] leading-relaxed">{item.content}</p>
                                            <div className="flex items-center gap-2 px-4 pb-3">
                                                <Button size="sm" onClick={() => openComposer({ content: item.content, mediaUrls: item.mediaUrl ? [item.mediaUrl] : [] })}>Use it</Button>
                                                <time dateTime={item.createdAt} className="ml-auto text-sm text-muted">{new Date(item.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })}</time>
                                                <button type="button" aria-label="Delete this text" disabled={deleting === item._id} onClick={() => remove(item._id)} className={ICON_BUTTON}><Trash2 className="size-4" /></button>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>
                )}
            </PageBody>
        </>
    );
}
