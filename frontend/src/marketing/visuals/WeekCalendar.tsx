import { Check, MousePointer2 } from "lucide-react";
import type { CSSProperties } from "react";
import type { ChannelSlug, PopColor } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";
import { POP_BG } from "../ui/styles";

interface Entry { slug: ChannelSlug; time: string; color: PopColor; moving?: boolean }

const DAYS: { day: string; posts: Entry[] }[] = [
    { day: "Mon", posts: [{ slug: "linkedin", time: "9:00", color: "violet" }] },
    { day: "Tue", posts: [] },
    { day: "Wed", posts: [{ slug: "x", time: "12:30", color: "sky" }] },
    { day: "Thu", posts: [{ slug: "instagram", time: "17:30", color: "pink", moving: true }] },
    { day: "Fri", posts: [{ slug: "youtube", time: "11:00", color: "sun" }, { slug: "facebook", time: "15:00", color: "coral" }] },
];

function Post({ post }: { post: Entry }) {
    return (
        <div className={`relative rounded-xl border-2 border-night p-1.5 text-center text-xs font-semibold sm:py-2 ${POP_BG[post.color]} ${post.moving ? "day-move z-10" : ""}`}>
            <ChannelIcon slug={post.slug} className="mx-auto mb-1 size-8" />{post.time}
            {post.moving && (
                <>
                    <MousePointer2 className="day-cursor absolute -bottom-4 -right-2 size-8 fill-white" />
                    <span className="day-tick absolute -right-2.5 -top-2.5 flex size-7 items-center justify-center rounded-full border-2 border-night bg-pop-mint"><Check className="size-3.5" strokeWidth={4} /></span>
                </>
            )}
        </div>
    );
}

export default function WeekCalendar() {
    return (
        <div className="w-full rounded-2xl border-2 border-night bg-white p-2.5 sm:p-4">
            <div className="grid grid-cols-5 gap-2" style={{ "--gap": "0.5rem" } as CSSProperties}>
                {DAYS.map(({ day, posts }, index) => (
                    <div key={day} className={`min-h-52 rounded-xl bg-night/5 ${index === 3 ? "z-10" : ""}`}>
                        <p className="py-2 text-center text-sm font-semibold">{day}</p>
                        <div className={`grid gap-2 ${index === 2 ? "pt-24" : ""}`}>{posts.map((post) => <Post key={post.slug} post={post} />)}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}
