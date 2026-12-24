import { PLATFORMS } from "../../assets/assets";
import { channelBySlug } from "../content/channels";
import type { ChannelSlug } from "../content/types";

interface ChannelIconProps {
    slug: ChannelSlug;
    className?: string;
}

/** The network's logo in a white tile with its own colour. */
export default function ChannelIcon({ slug, className = "size-9" }: ChannelIconProps) {
    const platform = PLATFORMS.find((item) => item.id === channelBySlug[slug].platformId);
    if (!platform) return null;
    const Logo = platform.icon;
    return (
        <span className={`flex shrink-0 items-center justify-center rounded-xl bg-white ${className}`} aria-hidden="true">
            <Logo className="size-[55%]" style={{ color: platform.color }} />
        </span>
    );
}
