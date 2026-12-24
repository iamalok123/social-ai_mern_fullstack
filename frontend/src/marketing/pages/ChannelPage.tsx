import { useParams } from "react-router-dom";
import LiveComposer from "../composer/LiveComposer";
import { getChannel } from "../content/channels";
import { SIGNUP_PATH } from "../content/navigation";
import type { Channel } from "../content/types";
import { usePageMeta } from "../hooks/usePageMeta";
import ClosingPanel from "../sections/ClosingPanel";
import LimitsChart from "../sections/LimitsChart";
import Questions from "../sections/Questions";
import Steps from "../sections/Steps";
import ToolGrid from "../sections/ToolGrid";
import { ButtonLink } from "../ui/Button";
import { Container, Section } from "../ui/Section";
import FormatFrames from "../visuals/FormatFrames";
import NotFoundPage from "./NotFoundPage";

function ChannelContent({ channel }: { channel: Channel }) {
    usePageMeta(`Schedule ${channel.name} posts for free | Social AI`, channel.intro);
    return (
        <>
            <Container className="pt-8 md:pt-12">
                <div className="mb-12 grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
                    <div>
                    <h1 className="font-sans text-4xl font-semibold leading-[1.06] tracking-tight text-balance md:text-6xl">{channel.headline}</h1>
                    <p className="mb-8 mt-5 max-w-xl text-lg text-muted text-pretty md:text-xl">{channel.intro}</p>
                    <ButtonLink to={SIGNUP_PATH} size="lg">Start free</ButtonLink>
                    </div>
                    <FormatFrames slug={channel.slug} />
                </div>
                <LiveComposer only={channel.slug} />
            </Container>
            <Section title={`Built for ${channel.name}`}><ToolGrid items={channel.tools} color={channel.color} /></Section>
            <LimitsChart />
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
