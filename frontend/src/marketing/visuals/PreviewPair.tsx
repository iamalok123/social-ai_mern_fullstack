import type { ChannelSlug } from "../content/types";
import ChannelIcon from "../ui/ChannelIcon";

function Card({ slug, name, className, tall }: { slug: ChannelSlug; name: string; className: string; tall?: boolean }) {
    return (
        <div className={`w-1/2 max-w-52 rounded-2xl bg-white p-3 shadow-lg shadow-night/15 ${className}`}>
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
                <ChannelIcon slug={slug} className="size-7 border border-black/10" />{name}
            </div>
            {!tall && <p className="mb-2.5 text-sm">New blend, out Friday.</p>}
            <img src="/sample-post.svg" alt="" loading="lazy" width={200} height={tall ? 200 : 112} className={`w-full rounded-xl object-cover ${tall ? "aspect-square" : "aspect-video"}`} />
            {tall && <p className="mt-2.5 text-sm">New blend, out Friday.</p>}
        </div>
    );
}

export default function PreviewPair() {
    return (
        <div className="flex w-full items-center justify-center">
            <Card slug="instagram" name="Instagram" tall className="-rotate-4" />
            <Card slug="x" name="X" className="z-10 -ml-4 translate-y-6 rotate-3" />
        </div>
    );
}
