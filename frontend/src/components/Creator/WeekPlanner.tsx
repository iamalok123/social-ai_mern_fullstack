import { useState } from "react";
import { CalendarRange, Check, ImageIcon, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../../api/axios";
import { useAppData } from "../../context/AppDataContext";
import { addDays, COMMON_HOURS, formatTime, freeSlots, startOfDay } from "../../utils/postUtils";
import { mapLimited } from "../../utils/parallel";
import Button from "../ui/Button";
import NetworkIcon, { networkName } from "../ui/NetworkIcon";
import { FIELD, ICON_BUTTON, PANEL } from "../ui/styles";
import { ChannelChoice, Choice } from "./Fields";

interface PlannedPost {
    id: number;
    date: Date;
    platform: string;
    purpose: string;
    content: string;
    visual: string;
}

export default function WeekPlanner() {
    const { posts, times, profile, accounts, replacePost, refreshPosts } = useAppData();
    const navigate = useNavigate();
    const connected = accounts.filter((account) => account.status === "connected").map((account) => account.platform as string);
    const [focus, setFocus] = useState("");
    const [count, setCount] = useState(String(Math.min(7, Math.max(2, profile?.weeklyGoal ?? 5))));
    const [platforms, setPlatforms] = useState<string[] | null>(null);
    const [plan, setPlan] = useState<PlannedPost[]>([]);
    const [working, setWorking] = useState<"plan" | "save" | null>(null);
    // Channels load after the page, so they are a default and not a starting value
    const chosen = platforms ?? (connected.length > 0 ? connected : profile?.platforms ?? []);

    /** The plan starts tomorrow. Each post takes a free time of its day. */
    const dateFor = (day: number, position: number): Date => {
        const date = addDays(startOfDay(new Date()), day + 1);
        const slots = freeSlots(date, posts, times);
        return slots[position % Math.max(1, slots.length)] ?? new Date(date.getFullYear(), date.getMonth(), date.getDate(), COMMON_HOURS[0]);
    };

    const write = async (event: React.FormEvent) => {
        event.preventDefault();
        setWorking("plan");
        try {
            const { data } = await api.post(API_PATHS.AI.PLAN, { focus, count: Number(count), platforms: chosen });
            const perDay = new Map<number, number>();
            setPlan(data.posts.map((post: any, id: number) => {
                const position = perDay.get(post.day) ?? 0;
                perDay.set(post.day, position + 1);
                return { ...post, id, date: dateFor(post.day, position) };
            }));
        } catch (error) {
            toast.error(errorMessage(error, "The AI couldn't plan the week right now. Please try again."));
        } finally {
            setWorking(null);
        }
    };

    const saveAll = async () => {
        setWorking("save");
        const failed: PlannedPost[] = [];
        await mapLimited(plan, 3, async (post) => {
            try {
                const { data } = await api.post(API_PATHS.POSTS.SCHEDULE, { content: post.content, platforms: [post.platform], scheduledFor: post.date.toISOString(), status: "draft", tags: ["Week plan"] });
                replacePost(data);
            } catch {
                failed.push(post);
            }
        });
        setWorking(null);
        void refreshPosts();
        setPlan(failed);
        if (failed.length > 0) toast.error(`${failed.length} of ${plan.length} drafts could not be saved. They are still here, so you can try again.`);
        else {
            toast.success("Saved as drafts. Nothing goes out until you schedule it.");
            navigate("/schedule?view=drafts");
        }
    };

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <form onSubmit={write} className={`${PANEL} space-y-5 p-5 sm:p-6`}>
                <label className="block">
                    <span className="flex items-center gap-2 font-sans text-2xl font-semibold"><CalendarRange className="size-6" aria-hidden="true" />What is this week about?</span>
                    <input value={focus} onChange={(event) => setFocus(event.target.value)} maxLength={300} placeholder={profile?.niche ? `Leave empty to write about ${profile.niche.charAt(0).toLowerCase()}${profile.niche.slice(1)}` : "Launching our winter menu"} className={`${FIELD} mt-4`} />
                </label>
                <div className="grid gap-5 lg:grid-cols-2">
                    <ChannelChoice label="Channels" value={chosen} onChange={setPlatforms} />
                    <Choice single label="Number of posts" options={["2", "3", "5", "7"].includes(count) ? ["2", "3", "5", "7"] : ["2", "3", count, "5", "7"].sort()} value={[count]} onChange={([value]) => value && setCount(value)} color="bg-pop-violet" />
                </div>
                <Button type="submit" variant="primary" loading={working === "plan"} disabled={working !== null || chosen.length === 0}>{plan.length > 0 ? "Plan again" : "Plan my week"}</Button>
            </form>

            {plan.length > 0 && (
                <section aria-label="Your week">
                    <ol className="space-y-3">
                        {plan.map((post) => (
                            <li key={post.id} className={`${PANEL} relative flex flex-col gap-3 p-4 sm:flex-row sm:gap-5`}>
                                <div className="flex shrink-0 items-center gap-3 sm:w-28 sm:flex-col sm:items-start">
                                    <p className="font-sans text-lg font-semibold leading-tight">{post.date.toLocaleDateString([], { weekday: "long" })}<span className="block font-body text-sm font-normal text-muted">{formatTime(post.date)}</span></p>
                                    <NetworkIcon id={post.platform} className="size-7 rounded-lg" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <span className="inline-block rounded-full bg-pop-sun px-2.5 py-0.5 text-sm font-semibold text-night first-letter:uppercase">{post.purpose}</span>
                                    <textarea
                                        aria-label={`Text for ${networkName(post.platform)}`}
                                        value={post.content}
                                        onChange={(event) => setPlan(plan.map((item) => (item.id === post.id ? { ...item, content: event.target.value } : item)))}
                                        rows={Math.min(10, Math.max(3, Math.ceil(post.content.length / 75) + post.content.split("\n").length - 1))}
                                        className={`${FIELD} mt-2.5 resize-y leading-relaxed`}
                                    />
                                    {post.visual && <p className="mt-2 flex gap-2 text-sm text-muted"><ImageIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{post.visual}</p>}
                                </div>
                                <button type="button" aria-label="Remove from the plan" onClick={() => setPlan(plan.filter((item) => item.id !== post.id))} className={`${ICON_BUTTON} absolute right-2 top-2 sm:static`}><X className="size-4.5" /></button>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-5 flex justify-end"><Button variant="primary" loading={working === "save"} disabled={working !== null} onClick={saveAll}><Check className="size-4" aria-hidden="true" />Save {plan.length === 1 ? "the draft" : `all ${plan.length} as drafts`}</Button></div>
                </section>
            )}
        </div>
    );
}
