import { useId, useState } from "react";
import { CHANNELS, channelBySlug } from "../content/channels";
import { SAMPLES } from "../content/home";
import type { ChannelSlug } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";
import { POP_BG } from "../ui/styles";
import Tabs from "../ui/Tabs";
import CharacterMeter from "./CharacterMeter";
import PreviewStage from "./PreviewStage";

/** Without `only`, shows all five networks. With it, the composer stays on that network. */
export default function LiveComposer({ only }: { only?: ChannelSlug }) {
    const [slug, setSlug] = useState<ChannelSlug>(only ?? "instagram");
    const [text, setText] = useState(only ? channelBySlug[only].samplePost : SAMPLES[0].text);
    const channel = channelBySlug[slug];
    const id = useId();

    return (
        <div className="pop-edge grid overflow-hidden rounded-3xl bg-surface text-left lg:grid-cols-2">
            <div className="flex flex-col p-5 sm:p-7">
                <label htmlFor={`${id}-text`} className="font-sans text-lg font-semibold">Try it. Type your post.</label>
                <textarea
                    id={`${id}-text`}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    className="mt-3 min-h-52 flex-1 resize-none rounded-2xl border border-line bg-canvas p-4 text-ink"
                />
                <div className="mt-4"><CharacterMeter text={text} channel={channel} /></div>
                {!only && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="mr-1 text-sm text-muted">Need a start?</span>
                        {SAMPLES.map((sample) => (
                            <button
                                key={sample.label}
                                type="button"
                                aria-pressed={text === sample.text}
                                onClick={() => setText(sample.text)}
                                className="rounded-full border border-line px-3.5 py-2 text-sm font-medium hover:border-ink aria-pressed:border-night aria-pressed:bg-pop-sun aria-pressed:text-night transition-colors"
                            >
                                {sample.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>
            <div className={`${POP_BG[channel.color]} transition-colors duration-300`}>
                {!only && (
                    <Tabs
                        id={`${id}-channel`}
                        label="Preview network"
                        value={slug}
                        onChange={setSlug}
                        items={CHANNELS.map((item) => ({
                            value: item.slug,
                            content: (
                                <>
                                    <ChannelIcon slug={item.slug} className="size-8" />
                                    <span className={item.slug === slug ? "pr-2 text-sm font-semibold" : "sr-only"}>{item.name}</span>
                                </>
                            ),
                        }))}
                        className="on-pop flex justify-center gap-1.5 px-3 pt-5"
                        tabClass={(selected) =>
                            `flex h-11 items-center gap-1.5 rounded-2xl p-1.5 text-night transition-colors ${selected ? "bg-white" : "hover:bg-white/50"}`
                        }
                    />
                )}
                <div
                    id={`${id}-channel-panel`}
                    role={only ? "img" : "tabpanel"}
                    aria-label={`Preview of your post on ${channel.name}`}
                >
                    <PreviewStage channel={channel} text={text} />
                </div>
            </div>
        </div>
    );
}
