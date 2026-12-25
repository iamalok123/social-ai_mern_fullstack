import { Check, Clock, FileText, Loader2, TriangleAlert, type LucideIcon } from "lucide-react";
import type { PostStatus } from "../Scheduler/types";

const STATUS: Record<PostStatus, { label: string; icon: LucideIcon; color: string }> = {
    draft: { label: "Draft", icon: FileText, color: "bg-ink/10 text-ink" },
    scheduled: { label: "Scheduled", icon: Clock, color: "bg-pop-sun text-night" },
    publishing: { label: "Publishing", icon: Loader2, color: "bg-pop-sky text-night" },
    published: { label: "Sent", icon: Check, color: "bg-pop-mint text-night" },
    partially_published: { label: "Partly sent", icon: TriangleAlert, color: "bg-pop-coral text-night" },
    failed: { label: "Not sent", icon: TriangleAlert, color: "bg-pop-coral text-night" },
};

export default function StatusBadge({ status }: { status: PostStatus }) {
    const { label, icon: Icon, color } = STATUS[status];
    return (
        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-sm font-semibold ${color}`}>
            <Icon className={`size-3.5 ${status === "publishing" ? "animate-spin" : ""}`} aria-hidden="true" />
            {label}
        </span>
    );
}
