import { useParams } from "react-router-dom";
import LiveComposer from "../composer/LiveComposer";
import { getChannel } from "../content/channels";
import { SIGNUP_PATH } from "../content/navigation";
import type { Channel } from "../content/types";
import { usePageMeta } from "../hooks/usePageMeta";
import ClosingPanel from "../sections/ClosingPanel";
import Questions from "../sections/Questions";
import Steps from "../sections/Steps";
import ToolGrid from "../sections/ToolGrid";
import { ButtonLink } from "../ui/Button";
import ChannelIcon from "../ui/ChannelIcon";
import { Container, Section } from "../ui/Section";
import NotFoundPage from "./NotFoundPage";

function ChannelContent({ channel }: { channel: Channel }) {
    usePageMeta(`Schedule ${channel.name} posts for free | Social AI`, channel.intro);
    const facts = [
        { value: channel.limits.characters.toLocaleString("en-US"), label: "characters per post" },
        { value: channel.limits.media === 1 ? "1" : `Up to ${channel.limits.media}`, label: channel.slug === "youtube" ? "video per upload" : "images per post" },
        { value: channel.formats, label: "formats you can schedule" },
    ];
    return (
        <>
            <Container className="pt-12 md:pt-16">
                <div className="mb-10 max-w-3xl">
                    <ChannelIcon slug={channel.slug} className="mb-6 size-14 border border-line" />
                    <h1 className="font-sans text-4xl font-semibold leading-[1.06] tracking-tight text-balance md:text-6xl">{channel.headline}</h1>
                    <p className="mb-8 mt-5 max-w-xl text-lg text-muted text-pretty md:text-xl">{channel.intro}</p>
                    <ButtonLink to={SIGNUP_PATH} size="lg">Start free</ButtonLink>
                </div>
                <LiveComposer only={channel.slug} />
            </Container>
            <Section title={`Built for ${channel.name}`}><ToolGrid items={channel.tools} color={channel.color} /></Section>
            <section className="bg-night py-14 text-paper md:py-20">
                <Container>
                    <h2 className="sr-only">{channel.name} limits</h2>
                    <dl className="grid gap-10 md:grid-cols-3">
                        {facts.map((fact) => (
                            <div key={fact.label} className="flex flex-col-reverse justify-end">
                                <dt className="mt-2 text-lg text-paper/75">{fact.label}</dt>
                                <dd className="font-sans text-3xl font-semibold tracking-tight text-pop-sun md:text-4xl">{fact.value}</dd>
                            </div>
                        ))}
                    </dl>
                </Container>
            </section>
            <Steps />
            <Questions items={channel.faqs} />
            <ClosingPanel />
        </>
    );
}

export default function ChannelPage() {
    const channel = getChannel(useParams().slug);
    // The key resets the composer when moving from one channel page to another.
    return channel ? <ChannelContent key={channel.slug} channel={channel} /> : <NotFoundPage />;
}
