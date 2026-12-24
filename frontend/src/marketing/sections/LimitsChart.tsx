import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { CHANNELS } from "../content/channels";
import { channelPath } from "../content/navigation";
import type { Channel } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";
import { order } from "../ui/order";
import Scene from "../ui/Scene";
import { Container } from "../ui/Section";
import { POP_BG } from "../ui/styles";

const BY_SIZE = [...CHANNELS].sort((a, b) => a.limits.characters - b.limits.characters);
const LARGEST = BY_SIZE[BY_SIZE.length - 1].limits.characters;

/** Circle area, not width, is proportional to the limit. */
const diameter = (channel: Channel) => Math.sqrt(channel.limits.characters / LARGEST);

function Network({ channel, index }: { channel: Channel; index: number }) {
    const { characters, media } = channel.limits;
    return (
        <li className="last:col-span-2 md:last:col-span-1">
            <Link to={channelPath(channel.slug)} className="group flex h-full flex-col items-center justify-end rounded-2xl p-2 text-center md:max-lg:px-0">
                <span
                    aria-hidden="true"
                    className={`pop-in halftone block size-[calc(var(--size)*17rem)] rounded-full md:size-[calc(var(--size)*13rem)] lg:size-[calc(var(--size)*20rem)] ${POP_BG[channel.color]}`}
                    style={{ "--size": diameter(channel), ...order(index) } as CSSProperties}
                />
                <ChannelIcon slug={channel.slug} className="mt-5 size-12 transition-transform group-hover:-translate-y-1" />
                <span className="sr-only">{channel.name}: </span>
                <span className="mt-3 font-sans text-3xl font-semibold tracking-tight">{characters.toLocaleString("en-US")}</span>
                <span className="text-sm text-paper/75">characters</span>
                <span aria-hidden="true" className="mt-4 flex h-9 w-24 flex-wrap content-start justify-center gap-1">
                    {Array.from({ length: media }, (_, tile) => (
                        <span key={tile} className={`pop-in size-4 rounded ${POP_BG[channel.color]}`} style={order(index + tile)} />
                    ))}
                </span>
                <span className="mt-1 whitespace-nowrap text-sm text-paper/75 md:max-lg:text-xs">{channel.slug === "youtube" ? "1 video" : `up to ${media} images`}</span>
            </Link>
        </li>
    );
}

/** Limits come from content/channels.ts, which a test compares with the backend adapters. */
export default function LimitsChart() {
    return (
        <section className="on-pop bg-night py-16 text-paper md:py-20">
            <Container>
                <h2 className="mx-auto max-w-3xl text-center font-sans text-3xl font-semibold tracking-tight text-balance md:text-5xl md:leading-[1.08]">
                    Five networks, five limits. <span className="block text-pop-sun">We check them all.</span>
                </h2>
                <Scene className="mt-10">
                    <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-[repeat(4,1fr)_14rem] lg:grid-cols-[repeat(4,1fr)_21rem] md:gap-x-1 lg:gap-x-4">
                        {BY_SIZE.map((channel, index) => <Network key={channel.slug} channel={channel} index={index} />)}
                    </ul>
                </Scene>
                <p className="mt-8 text-center text-sm text-paper/75">Circles are drawn to scale.</p>
            </Container>
        </section>
    );
}
