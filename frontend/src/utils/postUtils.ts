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

/** Weeks in a row with at least one published post. A week that has only just begun does not break the streak. */
export const weekStreak = (posts: Post[], now = new Date()): number => {
    const weeks = new Set(posts.filter((post) => wentOut(post) && post.scheduledFor).map((post) => dayKey(startOfWeek(new Date(post.scheduledFor!)))));
    let week = startOfWeek(now);
    if (!weeks.has(dayKey(week))) week = addDays(week, -7);
    let streak = 0;
    while (weeks.has(dayKey(week))) {
        streak++;
        week = addDays(week, -7);
    }
    return streak;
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
