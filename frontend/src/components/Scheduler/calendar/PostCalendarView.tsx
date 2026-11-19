import React, { useState, useMemo } from "react";
import {
    ChevronLeftIcon,
    ChevronRightIcon,
    CalendarIcon,
    PlusIcon,
    ClockIcon,
    CheckCircle2Icon,
    AlertCircleIcon,
} from "lucide-react";
import { PLATFORMS } from "../../../assets/assets";
import type { Post } from "../types";

export interface PostCalendarViewProps {
    posts: Post[];
    onReschedulePost: (postId: string, newScheduledFor: string) => Promise<void>;
    onCreateForDate: (dateStr: string) => void;
    onSelectPost?: (post: Post) => void;
    onPreviewMedia?: (media: { url: string; type: "image" | "video" }) => void;
}

export const PostCalendarView: React.FC<PostCalendarViewProps> = ({
    posts,
    onReschedulePost,
    onCreateForDate,
    onSelectPost,
    onPreviewMedia,
}) => {
    const [currentDate, setCurrentDate] = useState(() => new Date());
    const [draggedPost, setDraggedPost] = useState<Post | null>(null);
    const [dragOverDate, setDragOverDate] = useState<string | null>(null);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthName = currentDate.toLocaleString("default", { month: "long" });

    const handlePrevMonth = () => {
        setCurrentDate(new Date(year, month - 1, 1));
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(year, month + 1, 1));
    };

    const handleToday = () => {
        setCurrentDate(new Date());
    };

    // Calculate calendar grid days for current month view (including trailing days from prev/next months)
    const calendarDays = useMemo(() => {
        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);

        const startDayIndex = firstDayOfMonth.getDay(); // 0 = Sun
        const daysInMonth = lastDayOfMonth.getDate();

        const days: Array<{
            date: Date;
            dateStr: string;
            isCurrentMonth: boolean;
            isToday: boolean;
        }> = [];

        const todayStr = new Date().toISOString().split("T")[0];

        // Previous month padding days
        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = startDayIndex - 1; i >= 0; i--) {
            const d = new Date(year, month - 1, prevMonthLastDay - i);
            const dateStr = d.toISOString().split("T")[0];
            days.push({
                date: d,
                dateStr,
                isCurrentMonth: false,
                isToday: dateStr === todayStr,
            });
        }

        // Current month days
        for (let i = 1; i <= daysInMonth; i++) {
            const d = new Date(year, month, i);
            const dateStr = d.toISOString().split("T")[0];
            days.push({
                date: d,
                dateStr,
                isCurrentMonth: true,
                isToday: dateStr === todayStr,
            });
        }

        // Next month padding days to fill 35 or 42 cells (5 or 6 weeks)
        const totalCells = days.length <= 35 ? 35 : 42;
        const nextMonthDays = totalCells - days.length;
        for (let i = 1; i <= nextMonthDays; i++) {
            const d = new Date(year, month + 1, i);
            const dateStr = d.toISOString().split("T")[0];
            days.push({
                date: d,
                dateStr,
                isCurrentMonth: false,
                isToday: dateStr === todayStr,
            });
        }

        return days;
    }, [year, month]);

    // Group posts by YYYY-MM-DD
    const postsByDate = useMemo(() => {
        const map: Record<string, Post[]> = {};
        for (const post of posts) {
            if (!post.scheduledFor) continue;
            try {
                const dateKey = new Date(post.scheduledFor).toISOString().split("T")[0];
                if (!map[dateKey]) map[dateKey] = [];
                map[dateKey].push(post);
            } catch {
                // Ignore invalid date
            }
        }
        return map;
    }, [posts]);

    // Drag-and-drop rescheduling handlers
    const handleDragStart = (e: React.DragEvent, post: Post) => {
        setDraggedPost(post);
        e.dataTransfer.setData("text/plain", post._id);
        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragOver = (e: React.DragEvent, dateStr: string) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dragOverDate !== dateStr) {
            setDragOverDate(dateStr);
        }
    };

    const handleDragLeave = () => {
        setDragOverDate(null);
    };

    const handleDrop = async (e: React.DragEvent, targetDateStr: string) => {
        e.preventDefault();
        setDragOverDate(null);
        if (!draggedPost || draggedPost.status === "published") {
            setDraggedPost(null);
            return;
        }

        try {
            // Keep original hour/minute if present
            const oldDate = new Date(draggedPost.scheduledFor);
            const hours = isNaN(oldDate.getHours()) ? 9 : oldDate.getHours();
            const minutes = isNaN(oldDate.getMinutes()) ? 0 : oldDate.getMinutes();

            const [tYear, tMonth, tDay] = targetDateStr.split("-").map(Number);
            const newDate = new Date(tYear, tMonth - 1, tDay, hours, minutes, 0);

            await onReschedulePost(draggedPost._id, newDate.toISOString());
        } finally {
            setDraggedPost(null);
        }
    };

    const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    return (
        <div className="w-full bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-xs overflow-hidden flex flex-col">
            {/* Calendar Controls Header */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40">
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50">
                        <CalendarIcon className="size-5" />
                    </div>
                    <div>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            {monthName} {year}
                        </h2>
                        <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                            Drag and drop posts to reschedule publish dates
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                    <button
                        type="button"
                        onClick={handleToday}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition cursor-pointer shadow-2xs"
                    >
                        Today
                    </button>

                    <div className="flex items-center rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 shadow-2xs">
                        <button
                            type="button"
                            onClick={handlePrevMonth}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                            title="Previous Month"
                        >
                            <ChevronLeftIcon className="size-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleNextMonth}
                            className="p-1.5 rounded-lg text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                            title="Next Month"
                        >
                            <ChevronRightIcon className="size-4" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Day of Week Labels */}
            <div className="grid grid-cols-7 border-b border-slate-200 dark:border-zinc-800 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 bg-slate-50/80 dark:bg-zinc-900/60 py-2.5">
                {weekDays.map((d) => (
                    <div key={d}>{d}</div>
                ))}
            </div>

            {/* Month Calendar Grid */}
            <div className="grid grid-cols-7 auto-rows-fr gap-px bg-slate-200 dark:bg-zinc-800">
                {calendarDays.map((cell) => {
                    const dayPosts = postsByDate[cell.dateStr] || [];
                    const isDragOver = dragOverDate === cell.dateStr;

                    return (
                        <div
                            key={cell.dateStr}
                            onDragOver={(e) => handleDragOver(e, cell.dateStr)}
                            onDragLeave={handleDragLeave}
                            onDrop={(e) => handleDrop(e, cell.dateStr)}
                            className={`min-h-[110px] sm:min-h-[135px] p-1.5 sm:p-2 bg-white dark:bg-zinc-950 flex flex-col justify-between transition-colors relative group ${
                                !cell.isCurrentMonth ? "bg-slate-50/60 dark:bg-zinc-950/40 text-slate-400 dark:text-zinc-600" : ""
                            } ${isDragOver ? "ring-2 ring-inset ring-red-500 bg-red-50/30 dark:bg-red-950/20" : ""}`}
                        >
                            {/* Day Header Row */}
                            <div className="flex items-center justify-between gap-1 mb-1">
                                <span
                                    className={`size-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                                        cell.isToday
                                            ? "bg-red-600 text-white font-bold shadow-xs"
                                            : cell.isCurrentMonth
                                            ? "text-slate-700 dark:text-zinc-300"
                                            : "text-slate-400 dark:text-zinc-600"
                                    }`}
                                >
                                    {cell.date.getDate()}
                                </span>

                                <button
                                    type="button"
                                    onClick={() => onCreateForDate(cell.dateStr)}
                                    title={`Schedule post for ${cell.dateStr}`}
                                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition cursor-pointer"
                                >
                                    <PlusIcon className="size-3.5" />
                                </button>
                            </div>

                            {/* Posts Stack in Day Cell */}
                            <div className="flex-1 flex flex-col gap-1 overflow-y-auto max-h-24 sm:max-h-28 pr-0.5">
                                {dayPosts.map((post) => {
                                    const timeStr = new Date(post.scheduledFor).toLocaleTimeString(undefined, {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    });

                                    const isScheduled = post.status === "scheduled";
                                    const isPublished = post.status === "published";

                                    const statusBadgeClass = isPublished
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                                        : isScheduled
                                        ? "border-amber-200 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                                        : "border-rose-200 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800";

                                    return (
                                        <div
                                            key={post._id}
                                            draggable={isScheduled}
                                            onDragStart={(e) => handleDragStart(e, post)}
                                            onClick={() => {
                                                if (onSelectPost) {
                                                    onSelectPost(post);
                                                } else if (onPreviewMedia && (post.mediaUrl || post.mediaUrls?.[0])) {
                                                    onPreviewMedia({
                                                        url: post.mediaUrls?.[0] || post.mediaUrl!,
                                                        type: post.mediaType || "image",
                                                    });
                                                }
                                            }}
                                            className={`p-1.5 rounded-lg border text-left transition-all cursor-pointer shadow-2xs hover:shadow-xs group/card ${statusBadgeClass} ${
                                                isScheduled ? "cursor-grab active:cursor-grabbing hover:scale-[1.02]" : ""
                                            }`}
                                            title={`${post.content}\n\nTime: ${timeStr}\nStatus: ${post.status}`}
                                        >
                                            <div className="flex items-center justify-between gap-1 mb-0.5">
                                                <span className="text-[10px] font-bold font-mono tracking-tight flex items-center gap-0.5 truncate">
                                                    {isPublished ? (
                                                        <CheckCircle2Icon className="size-2.5 text-emerald-500 shrink-0" />
                                                    ) : isScheduled ? (
                                                        <ClockIcon className="size-2.5 text-amber-500 shrink-0" />
                                                    ) : (
                                                        <AlertCircleIcon className="size-2.5 text-rose-500 shrink-0" />
                                                    )}
                                                    <span>{timeStr}</span>
                                                </span>

                                                {/* Mini Platform Icons */}
                                                <div className="flex items-center gap-0.5 shrink-0">
                                                    {post.platforms?.slice(0, 2).map((pl: string) => {
                                                        const meta = PLATFORMS.find((p) => p.id === pl);
                                                        if (!meta) return null;
                                                        const IconComponent = meta.icon;
                                                        return <IconComponent key={pl} className="size-2.5" />;
                                                    })}
                                                    {post.platforms && post.platforms.length > 2 && (
                                                        <span className="text-[8px] font-bold">
                                                            +{post.platforms.length - 2}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <p className="text-[10px] text-slate-700 dark:text-zinc-200 font-medium truncate leading-tight">
                                                {post.content || "Media Post"}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Drop hint when dragging */}
                            {isDragOver && (
                                <div className="absolute inset-x-1 bottom-1 py-1 rounded bg-red-500/10 text-red-600 dark:text-red-400 text-[10px] font-bold text-center border border-dashed border-red-400">
                                    Drop to reschedule
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default PostCalendarView;
