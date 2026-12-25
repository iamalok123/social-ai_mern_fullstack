import type { AnalyticsData } from "../types";
import Dialog from "../../ui/Dialog";

interface PostAnalyticsModalProps {
    postId: string | null;
    analyticsData: AnalyticsData | null;
    loading: boolean;
    onClose: () => void;
}

const NUMBERS: { key: keyof AnalyticsData; label: string; color: string }[] = [
    { key: "impressions", label: "Impressions", color: "bg-pop-sky" },
    { key: "reach", label: "Reach", color: "bg-pop-violet" },
    { key: "likes", label: "Likes", color: "bg-pop-pink" },
    { key: "comments", label: "Comments", color: "bg-pop-sun" },
    { key: "shares", label: "Shares", color: "bg-pop-mint" },
    { key: "saved", label: "Saved", color: "bg-pop-coral" },
];

export default function PostAnalyticsModal({ postId, analyticsData, loading, onClose }: PostAnalyticsModalProps) {
    if (!postId) return null;
    const shown = NUMBERS.filter(({ key }) => typeof analyticsData?.[key] === "number");

    return (
        <Dialog title="Results" width="max-w-md" onClose={onClose}>
            {loading ? (
                <div className="grid grid-cols-2 gap-3 p-5" role="status" aria-label="Loading results">
                    {[0, 1, 2, 3].map((item) => <div key={item} className="h-22 animate-pulse rounded-2xl bg-ink/6" />)}
                </div>
            ) : shown.length === 0 ? (
                <p className="p-8 text-center text-[15px] text-muted">The networks have not reported any numbers for this post yet.</p>
            ) : (
                <dl className="grid grid-cols-2 gap-3 p-5">
                    {shown.map(({ key, label, color }) => (
                        <div key={key} className={`flex flex-col-reverse rounded-2xl p-4 text-night ${color}`}>
                            <dt className="text-[15px]">{label}</dt>
                            <dd className="font-sans text-3xl font-semibold tabular-nums">{Number(analyticsData![key]).toLocaleString()}</dd>
                        </div>
                    ))}
                </dl>
            )}
        </Dialog>
    );
}
