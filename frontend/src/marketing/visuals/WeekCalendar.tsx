import type { ChannelSlug, PopColor } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";
import { POP_BG } from "../ui/styles";

const DAYS: { day: string; posts: { slug: ChannelSlug; time: string; color: PopColor; moving?: boolean }[] }[] = [
    { day: "Mon", posts: [{ slug: "linkedin", time: "9:00", color: "violet" }] },
    { day: "Tue", posts: [{ slug: "x", time: "12:30", color: "sky" }, { slug: "facebook", time: "17:30", color: "coral" }] },
    { day: "Wed", posts: [] },
    { day: "Thu", posts: [{ slug: "instagram", time: "17:30", color: "pink", moving: true }] },
    { day: "Fri", posts: [{ slug: "youtube", time: "11:00", color: "sun" }, { slug: "x", time: "15:00", color: "sky" }] },
];

export default function WeekCalendar() {
    return (
        <div className="grid w-full grid-cols-5 gap-1.5 rounded-2xl bg-white p-2.5 sm:gap-2 sm:p-4">
            {DAYS.map(({ day, posts }) => (
                <div key={day} className="min-h-44">
                    <p className="mb-2 text-center text-sm font-semibold">{day}</p>
                    <div className="grid gap-1.5">
                        {posts.map((post) => (
                            <div key={post.time} className={`rounded-xl p-1.5 text-center text-xs font-semibold ${POP_BG[post.color]} ${post.moving ? "-translate-x-1/3 translate-y-4 -rotate-6 shadow-lg shadow-night/25" : ""}`}>
                                <ChannelIcon slug={post.slug} className="mx-auto mb-1 size-7" />{post.time}
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
