import { Check, Heart, Play } from "lucide-react";
import type { CSSProperties } from "react";
import type { ChannelSlug } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";
import { order } from "../ui/order";
import Scene from "../ui/Scene";

interface Box { x: number; y: number; w: number; h: number }
interface Layout { width: number; height: number; composer: Box; slugs: ChannelSlug[]; cards: Box[] }

const row = (x: number, gap: number, w: number, h: number, tops: number[]): Box[] =>
    tops.map((y, index) => ({ x: x + index * (w + gap), y, w, h }));

const SLUGS: ChannelSlug[] = ["x", "linkedin", "instagram", "facebook", "youtube"];

const WIDE: Layout = {
    width: 1200, height: 560,
    composer: { x: 350, y: 40, w: 500, h: 190 },
    slugs: SLUGS,
    cards: row(40, 30, 200, 200, [320, 335, 325, 335, 320]),
};
const NARROW: Layout = {
    width: 360, height: 400,
    composer: { x: 24, y: 22, w: 312, h: 130 },
    slugs: SLUGS,
    cards: row(12, 7, 61.6, 118, [244, 256, 248, 256, 244]),
};

/** Three networks, for a panel that is taller than it is wide. */
const TALL: Layout = {
    width: 560, height: 560,
    composer: { x: 40, y: 20, w: 480, h: 220 },
    slugs: ["instagram", "x", "youtube"],
    cards: row(24, 20, 157, 180, [345, 365, 345]),
};

function Stage({ layout, className }: { layout: Layout; className: string }) {
    const { width, height, composer, slugs, cards } = layout;
    const place = ({ x, y, w, h }: Box, index = 0): CSSProperties => ({
        left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%`,
        width: `${(w / width) * 100}%`, height: `${(h / height) * 100}%`, ...order(index),
    });
    const startX = composer.x + composer.w / 2;
    const startY = composer.y + composer.h;
    const paths = cards.map((card) => {
        const middle = (startY + card.y) / 2;
        const endX = card.x + card.w / 2;
        return `M${startX} ${startY}C${startX} ${middle + 20} ${endX} ${middle - 20} ${endX} ${card.y}`;
    });

    return (
        <div className={`post-flow relative w-full ${className}`} style={{ aspectRatio: `${width} / ${height}` }}>
            <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full" fill="none" strokeLinecap="round">
                {paths.map((path, index) => (
                    <g key={path}>
                        <path d={path} stroke="#1f1a24" strokeWidth="2.5" strokeDasharray="1 9" />
                        <path d={path} pathLength={100} className="post-travel" style={order(index)} stroke="#f15757" strokeWidth="9" />
                    </g>
                ))}
            </svg>

            <div className="absolute flex gap-3 rounded-2xl border-2 border-night bg-white p-3 shadow-[0_6px_0_0_#1f1a24] md:gap-5 md:rounded-3xl md:p-5" style={place(composer)}>
                <div className="flex min-w-0 flex-1 flex-col justify-between text-left">
                    <div>
                        <div className="mb-3 flex items-center gap-2 md:mb-4">
                            <img src="/sample-avatar.svg" alt="" className="size-6 rounded-full md:size-9" />
                            <span className="h-2 w-14 rounded-full bg-night/15 md:h-2.5 md:w-24" />
                        </div>
                        <p className="post-type w-fit whitespace-nowrap font-sans text-[15px] font-semibold md:text-2xl">Coffee is ready!</p>
                    </div>
                    <span className="post-send w-fit rounded-full border-2 border-night bg-brand px-4 py-1 text-xs font-semibold shadow-[0_4px_0_0_#1f1a24] md:px-6 md:py-2 md:text-base">Post</span>
                </div>
                <img src="/sample-post.svg" alt="" className="post-image h-full w-2/5 rounded-xl object-cover md:rounded-2xl" />
            </div>

            {cards.map((card, index) => (
                <div key={slugs[index]} className="absolute rounded-xl border-2 border-night bg-white p-1 md:rounded-2xl md:p-3" style={place(card, index)}>
                    <div className="mb-1 flex items-center justify-center gap-2 md:mb-2 md:justify-start">
                        <ChannelIcon slug={slugs[index]} className="size-9 md:size-8" />
                        <span className="hidden h-2 w-16 rounded-full bg-night/15 md:block" />
                    </div>
                    <div className="relative h-[calc(100%-2.6rem)] rounded-lg bg-night/8 md:rounded-xl">
                        <img src="/sample-post.svg" alt="" className="post-land size-full rounded-lg object-cover md:rounded-xl" />
                        {slugs[index] === "youtube" && (
                            <span className="post-land absolute inset-0 m-auto flex size-7 items-center justify-center rounded-full bg-white md:size-12">
                                <Play className="size-3 fill-brand text-brand md:size-5" />
                            </span>
                        )}
                    </div>
                    <Heart className="post-love absolute -top-2 right-1 size-5 fill-brand text-night md:right-4 md:size-9" />
                    <span className="post-tick absolute -bottom-2 -right-1.5 flex size-6 items-center justify-center rounded-full border-2 border-night bg-pop-mint md:-bottom-3 md:-right-3 md:size-9">
                        <Check className="size-3 md:size-5" strokeWidth={4} />
                    </span>
                </div>
            ))}
        </div>
    );
}

/** The product in one picture: a post is written once and lands on every network. */
export default function PostFlow() {
    return (
        <Scene decorative className="halftone overflow-hidden rounded-3xl bg-pop-sun text-night">
            <Stage layout={WIDE} className="max-md:hidden" />
            <Stage layout={NARROW} className="md:hidden" />
        </Scene>
    );
}

/** The same scene for the side of the login page. */
export function PostFlowPanel() {
    return (
        <Scene decorative className="halftone flex h-full items-center overflow-hidden bg-pop-sun text-night">
            <Stage layout={TALL} className="" />
        </Scene>
    );
}
