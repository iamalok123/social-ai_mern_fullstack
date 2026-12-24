import { Bookmark, Heart, MessageCircle, Play } from "lucide-react";
import type { CSSProperties } from "react";
import type { ChannelSlug } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";

/** x, y and s are the resting place when animations are off. */
const CARDS: { slug: ChannelSlug; shape: string; rest: Record<string, string> }[] = [
    { slug: "instagram", shape: "aspect-square", rest: { "--i": "0" } },
    { slug: "youtube", shape: "aspect-video", rest: { "--i": "1", "--x": "-52%", "--y": "5%", "--s": "0.78" } },
    { slug: "x", shape: "aspect-[4/3]", rest: { "--i": "2", "--x": "52%", "--y": "5%", "--s": "0.78" } },
];

export default function PreviewPair() {
    return (
        <div className="relative flex h-72 w-full items-center justify-center">
            {CARDS.map(({ slug, shape, rest }, index) => (
                <div key={slug} className="shuffle-card absolute w-48 rounded-2xl border-2 border-night bg-white p-2.5 sm:w-52" style={{ zIndex: 3 - index, ...rest } as CSSProperties}>
                    <div className="mb-2 flex items-center gap-2">
                        <ChannelIcon slug={slug} className="size-8" />
                        <span className="h-2 w-20 rounded-full bg-night/15" />
                    </div>
                    <div className="relative">
                        <img src="/sample-post.svg" alt="" className={`w-full rounded-xl object-cover ${shape}`} />
                        {slug === "youtube" && <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-white"><Play className="size-5 fill-brand text-brand" /></span>}
                    </div>
                    <div className="mt-2.5 flex gap-2.5">
                        <Heart className="size-5 fill-brand text-brand" /><MessageCircle className="size-5" /><Bookmark className="ml-auto size-5" />
                    </div>
                </div>
            ))}
        </div>
    );
}
