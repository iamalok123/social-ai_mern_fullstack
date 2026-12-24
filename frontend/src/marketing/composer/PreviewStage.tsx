import { lazy, Suspense, useEffect } from "react";
import type { Channel, ChannelSlug } from "../content/types";

const LOADERS = {
    x: () => import("../../components/Media/Twitter"),
    linkedin: () => import("../../components/Media/Linkedin"),
    instagram: () => import("../../components/Media/Instagram"),
    facebook: () => import("../../components/Media/Facebook"),
    youtube: () => import("../../components/Media/YouTube"),
};

const X = lazy(LOADERS.x);
const LinkedIn = lazy(LOADERS.linkedin);
const Instagram = lazy(LOADERS.instagram);
const Facebook = lazy(LOADERS.facebook);
const YouTube = lazy(LOADERS.youtube);

const USER = { name: "Studio Pop", picture: "/sample-avatar.svg" };
const IMAGE = "/sample-post.svg";

function Preview({ slug, text }: { slug: ChannelSlug; text: string }) {
    switch (slug) {
        case "x": return <X content={text} mediaUrl={IMAGE} mediaType="image" user={USER} />;
        case "linkedin": return <LinkedIn content={text} mediaUrl={IMAGE} mediaType="image" user={USER} />;
        case "instagram": return <Instagram content={text} mediaUrl={IMAGE} mediaType="image" user={USER} />;
        case "facebook": return <Facebook content={text} mediaUrl={IMAGE} mediaType="image" user={USER} />;
        case "youtube": return <YouTube content={text} title={text.split("\n")[0].slice(0, 100)} customThumbnail={IMAGE} user={USER} />;
    }
}

/** The app's own preview components, shown as a picture: nothing inside is clickable. */
export default function PreviewStage({ channel, text }: { channel: Channel; text: string }) {
    useEffect(() => {
        const timer = window.setTimeout(() => {
            for (const load of Object.values(LOADERS)) void load();
        }, 1200);
        return () => window.clearTimeout(timer);
    }, []);

    return (
        <div inert className="flex h-[500px] items-start justify-center overflow-hidden px-4 pt-6 sm:px-8 sm:pt-8">
            <Suspense fallback={<div className="h-[420px] w-full max-w-md rounded-2xl bg-white/50" />}>
                <div key={channel.slug} className="preview-in flex w-full justify-center">
                    <Preview slug={channel.slug} text={text} />
                </div>
            </Suspense>
        </div>
    );
}
