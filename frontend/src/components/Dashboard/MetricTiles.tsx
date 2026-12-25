import { Eye, Heart, Repeat2, Users } from "lucide-react";
import { formatMetric, type MetricKey, type MetricValues } from "../../utils/analyticsUtils";
import { PANEL } from "../ui/styles";

const TILES: { key: MetricKey; label: string; icon: typeof Eye; color: string }[] = [
    { key: "impressions", label: "Impressions", icon: Eye, color: "bg-pop-sky" },
    { key: "reach", label: "Reach", icon: Users, color: "bg-pop-violet" },
    { key: "likes", label: "Likes and reactions", icon: Heart, color: "bg-pop-pink" },
    { key: "shares", label: "Shares and reposts", icon: Repeat2, color: "bg-pop-mint" },
];

export default function MetricTiles({ totals }: { totals: MetricValues }) {
    return (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {TILES.map(({ key, label, icon: Icon, color }) => (
                <div key={key} className={`${PANEL} flex flex-col-reverse justify-end p-4`}>
                    <dt className="text-[15px] text-muted">{totals[key] === null ? `${label}: not reported` : label}</dt>
                    <dd className="flex items-center justify-between gap-2 font-sans text-3xl font-semibold tabular-nums">
                        {formatMetric(totals[key])}
                        <span className={`flex size-8 items-center justify-center rounded-lg text-night ${color}`}><Icon className="size-4.5" aria-hidden="true" /></span>
                    </dd>
                </div>
            ))}
        </dl>
    );
}
