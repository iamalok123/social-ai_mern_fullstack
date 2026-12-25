import { CalendarClock, Clock, Zap } from "lucide-react";
import Menu from "../ui/Menu";
import { FIELD, MENU_ITEM } from "../ui/styles";
import { dayKey, dayTitle, formatTime, timeKey } from "../../utils/postUtils";

interface TimeMenuProps {
    /** null means "right now" */
    date: Date | null;
    suggestion: Date | null;
    /** True when the suggestion comes from the user's own results */
    fromResults: boolean;
    onChange: (date: Date | null) => void;
}

export const describeTime = (date: Date): string => {
    const title = dayTitle(date);
    const day = ["Today", "Tomorrow", "Yesterday"].includes(title) ? title : date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
    return `${day}, ${formatTime(date)}`;
};

export default function TimeMenu({ date, suggestion, fromResults, onChange }: TimeMenuProps) {
    const shown = date ?? new Date();
    const setPart = (day: string, time: string) => {
        const next = new Date(`${day}T${time}`);
        if (!isNaN(next.getTime())) onChange(next);
    };
    return (
        <Menu
            label="Choose when to publish"
            position="right-0 bottom-full mb-2 w-72"
            buttonClass="flex h-10 items-center gap-2 rounded-full border-2 border-line bg-surface px-4 text-[15px] font-semibold text-ink hover:border-outline"
            button={<><Clock className="size-4" aria-hidden="true" />{date ? describeTime(date) : "Right now"}</>}
        >
            {(close) => (
                <>
                    {suggestion && (
                        <button type="button" className={MENU_ITEM} onClick={() => { onChange(suggestion); close(); }}>
                            <CalendarClock className="size-4.5 shrink-0 text-accent" aria-hidden="true" />
                            <span>
                                <span className="block">{describeTime(suggestion)}</span>
                                <span className="block text-sm font-normal text-muted">{fromResults ? "Next free time, from your past results" : "Next free common time"}</span>
                            </span>
                        </button>
                    )}
                    <button type="button" className={MENU_ITEM} onClick={() => { onChange(null); close(); }}>
                        <Zap className="size-4.5 shrink-0 text-accent" aria-hidden="true" />Right now
                    </button>
                    <div className="mt-1.5 grid grid-cols-[1.4fr_1fr] gap-2 border-t border-line p-2 pt-3">
                        <label className="text-sm font-semibold">Date
                            <input type="date" min={dayKey(new Date())} value={dayKey(shown)} onChange={(event) => setPart(event.target.value, timeKey(shown))} className={`${FIELD} mt-1 px-2.5`} />
                        </label>
                        <label className="text-sm font-semibold">Time
                            <input type="time" value={timeKey(shown)} onChange={(event) => setPart(dayKey(shown), event.target.value)} className={`${FIELD} mt-1 px-2.5`} />
                        </label>
                    </div>
                </>
            )}
        </Menu>
    );
}
