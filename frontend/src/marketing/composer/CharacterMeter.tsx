import type { Channel } from "../content/types";
import { measurePost } from "./measure";

export default function CharacterMeter({ text, channel }: { text: string; channel: Channel }) {
    const { count, limit, over } = measurePost(text, channel);
    const width = Math.min(100, (count / limit) * 100);

    return (
        <div>
            <div className="h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
                <div className={`h-full rounded-full transition-[width] ${over ? "bg-accent" : "bg-pop-mint"}`} style={{ width: `${width}%` }} />
            </div>
            <p className={`mt-2 text-sm ${over ? "font-semibold text-accent" : "text-muted"}`}>
                {count.toLocaleString("en-US")} / {limit.toLocaleString("en-US")}
                {over > 0 && ` · ${over.toLocaleString("en-US")} over ${channel.name}'s limit`}
            </p>
            <p className="sr-only" role="status">{over > 0 ? `This post is too long for ${channel.name}.` : ""}</p>
        </div>
    );
}
