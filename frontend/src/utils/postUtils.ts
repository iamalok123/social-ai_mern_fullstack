import type { Post } from "../components/Scheduler/types";

export type PublishView = "queue" | "drafts" | "sent" | "failed";

export const PUBLISH_VIEWS: Record<PublishView, { label: string; includes: (post: Post) => boolean }> = {
    queue: { label: "Queue", includes: (post) => post.status === "scheduled" || post.status === "publishing" },
    drafts: { label: "Drafts", includes: (post) => post.status === "draft" },
    sent: { label: "Sent", includes: (post) => post.status === "published" },
    failed: { label: "Needs a look", includes: (post) => post.status === "failed" || post.status === "partially_published" },
};

/** Posts that can still be changed, as the server sees it */
export const isEditable = (post: Post) => ["draft", "scheduled", "failed"].includes(post.status);

const pad = (value: number) => String(value).padStart(2, "0");

/** The day as the user's own calendar shows it. toISOString() would give the UTC day instead. */
export const dayKey = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const timeKey = (date: Date): string => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const addDays = (date: Date, days: number): Date => {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
};

export const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Weeks start on Monday. */
export const startOfWeek = (date: Date): Date => addDays(startOfDay(date), -((date.getDay() + 6) % 7));

/** The six weeks shown for a month */
export const monthGrid = (month: Date): Date[] => {
    const first = startOfWeek(new Date(month.getFullYear(), month.getMonth(), 1));
    return Array.from({ length: 42 }, (_, index) => addDays(first, index));
};

export const formatTime = (date: Date): string => date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export const dayTitle = (date: Date, now = new Date()): string => {
    const difference = Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / 86_400_000);
    if (difference === 0) return "Today";
    if (difference === 1) return "Tomorrow";
    if (difference === -1) return "Yesterday";
    return date.toLocaleDateString([], { weekday: "long" });
};

export const postDate = (post: Post): Date | null => (post.scheduledFor ? new Date(post.scheduledFor) : null);

export interface PostGroup {
    key: string;
    date: Date | null;
    posts: Post[];
}

/** Groups posts by local day. Posts without a date come last. */
export const groupByDay = (posts: Post[], newestFirst = false): PostGroup[] => {
    const direction = newestFirst ? -1 : 1;
    const groups = new Map<string, PostGroup>();
    const sorted = [...posts].sort((a, b) => direction * ((postDate(a)?.getTime() ?? 0) - (postDate(b)?.getTime() ?? 0)));
    for (const post of sorted) {
        const date = postDate(post);
        const key = date ? dayKey(date) : "none";
        const group = groups.get(key) ?? { key, date: date ? startOfDay(date) : null, posts: [] };
        group.posts.push(post);
        groups.set(key, group);
    }
    return [...groups.values()].sort((a, b) => Number(a.date === null) - Number(b.date === null));
};

export interface PostingTimes {
    source: "results" | "none";
    /** day 0 is Monday, both in UTC */
    slots: { day: number; hour: number; posts?: number }[];
}

/** Used until the user's own results are known. Shown as "common times", never as a promise. */
export const COMMON_HOURS = [9, 12, 17];
const SLOTS_PER_DAY = 3;

/** Free times on one local day, earliest first. Times that passed or have a post within the hour are left out. */
export const freeSlots = (day: Date, posts: Post[], times: PostingTimes | null, now = new Date()): Date[] => {
    const start = startOfDay(day);
    let candidates: Date[];
    if (times?.source === "results" && times.slots.length > 0) {
        // The best hours come first and are given in UTC, so look at every UTC day that touches this local day
        candidates = times.slots
            .flatMap((slot) => [-1, 0, 1].map((offset) => {
                const utc = new Date(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate() + offset, slot.hour));
                return (utc.getUTCDay() + 6) % 7 === slot.day ? utc : null;
            }))
            .filter((date): date is Date => date !== null && dayKey(date) === dayKey(start))
            .slice(0, SLOTS_PER_DAY);
    } else {
        candidates = COMMON_HOURS.map((hour) => new Date(start.getFullYear(), start.getMonth(), start.getDate(), hour));
    }
    const taken = posts
        .filter((post) => post.scheduledFor && post.status !== "draft")
        .map((post) => new Date(post.scheduledFor!).getTime());
    return candidates
        .filter((date) => date > now && !taken.some((time) => Math.abs(time - date.getTime()) < 3_600_000))
        .sort((a, b) => a.getTime() - b.getTime());
};

export const nextFreeSlot = (posts: Post[], times: PostingTimes | null, now = new Date()): Date | null => {
    for (let offset = 0; offset < 28; offset++) {
        const [slot] = freeSlots(addDays(now, offset), posts, times, now);
        if (slot) return slot;
    }
    return null;
};

const wentOut = (post: Post) => post.status === "published" || post.status === "partially_published";

/** Posts of this week that are out or planned */
export const weekProgress = (posts: Post[], now = new Date()): { sent: number; planned: number } => {
    const from = startOfWeek(now);
    const to = addDays(from, 7);
    const week = posts.filter((post) => {
        const date = postDate(post);
        return date !== null && date >= from && date < to;
    });
    return {
        sent: week.filter(wentOut).length,
        planned: week.filter((post) => post.status === "scheduled" || post.status === "publishing").length,
    };
};

export interface StreakStats {
    /** Days in a row up to today. A day that is not over yet does not break it. */
    current: number;
    longest: number;
    /** Days with at least one published post */
    total: number;
    todayDone: boolean;
    /** Day key to number of published posts */
    days: Map<string, number>;
}

/** A daily streak, counted in the user's own time zone. */
export const streakStats = (dates: Date[], now = new Date()): StreakStats => {
    const days = new Map<string, number>();
    for (const date of dates) days.set(dayKey(date), (days.get(dayKey(date)) ?? 0) + 1);

    // Stepping by calendar day keeps month ends, new years, leap days and clock changes right
    const runEndingOn = (day: Date) => {
        let length = 0;
        for (let step = startOfDay(day); days.has(dayKey(step)); step = addDays(step, -1)) length++;
        return length;
    };
    const todayDone = days.has(dayKey(now));
    let longest = 0;
    let run = 0;
    let previous = "";
    for (const key of [...days.keys()].sort()) {
        const [year, month, day] = key.split("-").map(Number);
        run = dayKey(new Date(year, month - 1, day - 1)) === previous ? run + 1 : 1;
        longest = Math.max(longest, run);
        previous = key;
    }
    return { current: runEndingOn(todayDone ? now : addDays(now, -1)), longest, total: days.size, todayDone, days };
};

/** The days of a year in columns of one week, Monday first. Cells outside the year are null. */
export const yearWeeks = (year: number): (Date | null)[][] => {
    const weeks: (Date | null)[][] = [];
    for (let monday = startOfWeek(new Date(year, 0, 1)); monday.getFullYear() <= year; monday = addDays(monday, 7)) {
        weeks.push(Array.from({ length: 7 }, (_, index) => {
            const day = addDays(monday, index);
            return day.getFullYear() === year ? day : null;
        }));
    }
    return weeks;
};

export const sentThisWeek = (dates: Date[], now = new Date()): number => {
    const from = startOfWeek(now);
    const to = addDays(from, 7);
    return dates.filter((date) => date >= from && date < to).length;
};

/** The same clock time on another day */
export const moveToDay = (iso: string | undefined, day: Date): Date => {
    const time = iso ? new Date(iso) : new Date(0, 0, 1, COMMON_HOURS[0]);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.getHours(), time.getMinutes());
};

export const mediaOf = (post: Post): string[] => (post.mediaUrls?.length ? post.mediaUrls : post.mediaUrl ? [post.mediaUrl] : []);

export const isVideoUrl = (url: string): boolean => /\.(mp4|webm|mov|mkv|ogg)$/i.test(url) || url.includes("/video/upload/");

export const tagsOf = (posts: Post[]): string[] => Array.from(new Set(posts.flatMap((post) => post.tags ?? []))).sort((a, b) => a.localeCompare(b));

/** The first free time of a day. When none is left: six in the evening, or an hour from now if that has passed. */
export const timeForNewPost = (date: Date, posts: Post[], times: PostingTimes | null, now = new Date()): Date => {
    const evening = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 18);
    const soon = new Date(now.getTime() + 3_600_000);
    return freeSlots(date, posts, times, now)[0] ?? (evening > soon ? evening : soon);
};
