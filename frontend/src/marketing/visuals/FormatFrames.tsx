import { Play } from "lucide-react";
import type { ChannelSlug } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";
import { order } from "../ui/order";
import Scene from "../ui/Scene";
import { POP_BG } from "../ui/styles";
import { channelBySlug } from "../content/channels";

interface Frame { label: string; shape: string; art: string; video?: boolean }

const POST: Frame = { label: "Post", shape: "aspect-square w-52", art: "/sample-post.svg" };
const REEL: Frame = { label: "Reel", shape: "aspect-[9/16] w-36", art: "/sample-video.svg", video: true };
const STORY: Frame = { label: "Story", shape: "aspect-[9/16] w-36", art: "/sample-plant.svg" };

const FRAMES: Record<ChannelSlug, Frame[]> = {
    x: [POST],
    linkedin: [{ ...POST, art: "/sample-poster.svg" }],
    instagram: [REEL, POST, STORY],
    facebook: [STORY, POST, REEL],
    youtube: [{ label: "Video", shape: "aspect-video w-72", art: "/sample-video.svg", video: true }, { label: "Short", shape: "aspect-[9/16] w-36", art: "/sample-poster.svg", video: true }],
};

/** The shapes you can publish on a network. */
export default function FormatFrames({ slug }: { slug: ChannelSlug }) {
    const frames = FRAMES[slug];
    return (
        <Scene decorative className={`halftone relative flex h-96 items-center justify-center overflow-hidden rounded-3xl text-night ${POP_BG[channelBySlug[slug].color]}`}>
            {frames.map((frame, index) => (
                <div key={frame.label} className={`a-bob shrink-0 ${index ? "-ml-6" : ""} ${frame.label === "Post" ? "relative z-10" : ""}`} style={order(index)}>
                    <div className={`rounded-2xl border-2 border-night bg-white p-2 ${index === 0 && frames.length > 1 ? "-rotate-6" : index === frames.length - 1 ? "rotate-6" : ""}`}>
                        <div className="relative">
                            <img src={frame.art} alt="" className={`rounded-xl object-cover max-sm:max-w-24 ${frame.shape}`} />
                            {frame.video && <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full border-2 border-night bg-white"><Play className="size-5 fill-brand" /></span>}
                        </div>
                        <p className="pt-1.5 text-center text-sm font-semibold">{frame.label}</p>
                    </div>
                </div>
            ))}
            <span className="absolute left-5 top-5"><ChannelIcon slug={slug} className="a-wobble size-16 border-2 border-night" /></span>
        </Scene>
    );
}
