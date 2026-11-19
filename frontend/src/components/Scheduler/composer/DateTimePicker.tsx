import React, { useMemo } from "react";
import { CalendarIcon, ClockIcon, SparklesIcon } from "lucide-react";

interface DateTimePickerProps {
    scheduledDate: string;
    onDateChange: (val: string) => void;
    scheduledTime: string;
    onTimeChange: (val: string) => void;
}

export const DateTimePicker: React.FC<DateTimePickerProps> = ({
    scheduledDate,
    onDateChange,
    scheduledTime,
    onTimeChange,
}) => {
    // Generate pre-calculated smart recommendation chips based on industry engagement heatmaps
    const smartPresets = useMemo(() => {
        const now = new Date();

        const formatDate = (d: Date) => {
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
        };

        // Tomorrow
        const tomorrow = new Date(now);
        tomorrow.setDate(now.getDate() + 1);
        const tomorrowStr = formatDate(tomorrow);

        // Upcoming Saturday
        const weekend = new Date(now);
        const dayOfWeek = now.getDay();
        const daysUntilSaturday = (6 - dayOfWeek + 7) % 7 || 7;
        weekend.setDate(now.getDate() + daysUntilSaturday);
        const weekendStr = formatDate(weekend);

        return [
            {
                label: "Tomorrow 9:00 AM",
                date: tomorrowStr,
                time: "09:00",
                tooltip: "Morning Peak: Top engagement for LinkedIn & Twitter / X",
            },
            {
                label: "Tomorrow 5:30 PM",
                date: tomorrowStr,
                time: "17:30",
                tooltip: "Evening Prime: Peak leisure scrolling for Instagram & Facebook",
            },
            {
                label: "Weekend 11:00 AM",
                date: weekendStr,
                time: "11:00",
                tooltip: "Weekend Spotlight: High consumer reach & YouTube viewership",
            },
        ];
    }, []);

    return (
        <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2.5">
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                        Date
                    </label>
                    <div className="relative">
                        <CalendarIcon className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" />
                        <input
                            type="date"
                            required
                            className="w-full pl-8 pr-2 py-2 bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-900 dark:text-white text-xs outline-none focus:border-red-400 dark:focus:border-red-500/50 transition-colors"
                            value={scheduledDate}
                            onChange={(e) => onDateChange(e.target.value)}
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                        Time
                    </label>
                    <div className="relative">
                        <ClockIcon className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none" />
                        <input
                            type="time"
                            required
                            className="w-full pl-8 pr-2 py-2 bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-lg text-slate-900 dark:text-white text-xs outline-none focus:border-red-400 dark:focus:border-red-500/50 transition-colors"
                            value={scheduledTime}
                            onChange={(e) => onTimeChange(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Smart Best Time to Post Recommendation Chips */}
            <div className="pt-1">
                <div className="flex items-center gap-1 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    <SparklesIcon className="size-3 text-amber-500" />
                    <span>Best Time to Post:</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                    {smartPresets.map((preset) => {
                        const isSelected = scheduledDate === preset.date && scheduledTime === preset.time;
                        return (
                            <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                    onDateChange(preset.date);
                                    onTimeChange(preset.time);
                                }}
                                title={preset.tooltip}
                                className={`text-[11px] px-2 py-1 rounded-lg border transition-all cursor-pointer font-medium ${
                                    isSelected
                                        ? "bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 border-red-300 dark:border-red-800 font-semibold shadow-2xs"
                                        : "bg-slate-50 dark:bg-zinc-900/80 text-slate-600 dark:text-zinc-400 border-slate-200 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 hover:text-slate-900 dark:hover:text-white"
                                }`}
                            >
                                {preset.label}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default DateTimePicker;
