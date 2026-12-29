import { useState } from "react";
import { Flame } from "lucide-react";
import { useAppData } from "../../context/AppDataContext";
import { streakStats } from "../../utils/postUtils";
import StreakDialog from "./StreakDialog";

/** The flame in the page header: lit once today has a post, waiting while a streak still needs one. */
export default function StreakButton() {
    const { history, historyState } = useAppData();
    const [open, setOpen] = useState(false);
    const { current, todayDone } = streakStats(history);
    const ready = historyState === "ready";
    const label = !ready ? "Posting streak" : `Posting streak: ${current} ${current === 1 ? "day" : "days"}${current > 0 && !todayDone ? ", post today to keep it" : ""}`;

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label={label}
                title={label}
                className={`flex h-9 md:h-10 items-center gap-1.5 rounded-full border-2 px-3 font-semibold tabular-nums transition-colors ${todayDone ? "border-night bg-pop-sun text-night" : "border-line text-ink hover:border-outline"}`}
            >
                <Flame className={`size-5 ${todayDone ? "fill-brand text-brand" : current > 0 ? "text-brand" : "text-muted"}`} aria-hidden="true" />
                {ready && current}
            </button>
            {open && <StreakDialog onClose={() => setOpen(false)} />}
        </>
    );
}
