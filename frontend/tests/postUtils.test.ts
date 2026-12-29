import { describe, it } from "node:test";
import assert from "node:assert";
import type { Post } from "../src/components/Scheduler/types.ts";
import { dayKey, freeSlots, groupByDay, monthGrid, moveToDay, nextFreeSlot, startOfWeek, weekProgress, streakStats, yearWeeks, sentThisWeek } from "../src/utils/postUtils.ts";
import { isTooLong, textFor } from "../src/utils/networkRules.ts";
import { mapLimited, PART_SIZE, splitIntoParts } from "../src/utils/parallel.ts";
import { validateScheduleRules } from "../src/hooks/useSchedulerValidation.ts";

const post = (date: Date | null, status: Post["status"] = "scheduled"): Post => ({ _id: String(date?.getTime()), content: "x", status, platforms: ["twitter"], scheduledFor: date?.toISOString() });
// Friday
const now = new Date(2026, 11, 25, 10, 0);

describe("Days and weeks", () => {
    it("keeps a late post on the user's own day", () => {
        assert.strictEqual(dayKey(new Date(2026, 11, 25, 23, 45)), "2026-12-25");
        assert.strictEqual(dayKey(new Date(2026, 11, 25, 0, 15)), "2026-12-25");
    });

    it("starts weeks on Monday and fills six weeks for a month", () => {
        assert.strictEqual(dayKey(startOfWeek(now)), "2026-12-21");
        assert.strictEqual(dayKey(startOfWeek(new Date(2026, 11, 27))), "2026-12-21");
        const days = monthGrid(now);
        assert.strictEqual(days.length, 42);
        assert.strictEqual(dayKey(days[0]), "2026-11-30");
    });

    it("groups by day in order and puts posts without a date last", () => {
        const groups = groupByDay([post(null, "draft"), post(new Date(2026, 11, 27, 9)), post(new Date(2026, 11, 26, 17)), post(new Date(2026, 11, 26, 9))]);
        assert.deepStrictEqual(groups.map((group) => [group.key, group.posts.length]), [["2026-12-26", 2], ["2026-12-27", 1], ["none", 1]]);
        assert.strictEqual(new Date(groups[0].posts[0].scheduledFor!).getHours(), 9);
    });

    it("keeps the time when a post moves to another day", () => {
        const moved = moveToDay(new Date(2026, 11, 26, 17, 30).toISOString(), new Date(2026, 11, 29));
        assert.deepStrictEqual([dayKey(moved), moved.getHours(), moved.getMinutes()], ["2026-12-29", 17, 30]);
    });
});

describe("Free times", () => {
    const hours = (dates: Date[]) => dates.map((date) => date.getHours());

    it("leaves out times that passed or are taken, but not times of drafts", () => {
        assert.deepStrictEqual(hours(freeSlots(now, [], null, now)), [12, 17]);
        assert.deepStrictEqual(hours(freeSlots(now, [post(new Date(2026, 11, 25, 12, 30))], null, now)), [17]);
        assert.deepStrictEqual(hours(freeSlots(now, [post(new Date(2026, 11, 25, 12), "draft")], null, now)), [12, 17]);
    });

    it("turns the user's best hours from UTC into local times", () => {
        const target = new Date(2026, 11, 29, 8);
        const slot = { day: (target.getUTCDay() + 6) % 7, hour: target.getUTCHours() };
        const [found] = freeSlots(new Date(2026, 11, 29), [], { source: "results", slots: [slot] }, now);
        assert.strictEqual(dayKey(found), "2026-12-29");
        assert.strictEqual(found.getUTCHours(), slot.hour);
    });

    it("finds the next free time on a later day when today is full", () => {
        const next = nextFreeSlot([], null, new Date(2026, 11, 25, 22));
        assert.deepStrictEqual([dayKey(next!), next!.getHours()], ["2026-12-26", 9]);
    });
});

describe("Goal and streak", () => {
    it("counts sent and planned posts of this week only", () => {
        const posts = [post(new Date(2026, 11, 22), "published"), post(new Date(2026, 11, 26)), post(new Date(2026, 11, 20), "published"), post(new Date(2026, 11, 23), "failed"), post(new Date(2026, 11, 26), "draft")];
        assert.deepStrictEqual(weekProgress(posts, now), { sent: 1, planned: 1 });
    });

});

describe("Daily streak", () => {
    const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour);

    it("is empty without any post", () => {
        assert.deepStrictEqual(streakStats([], now), { current: 0, longest: 0, total: 0, todayDone: false, days: new Map() });
    });

    it("counts days in a row and two posts on one day count once", () => {
        const stats = streakStats([at(2026, 12, 23), at(2026, 12, 24, 1), at(2026, 12, 24, 23), at(2026, 12, 25, 9)], now);
        assert.deepStrictEqual([stats.current, stats.longest, stats.total, stats.todayDone], [3, 3, 3, true]);
        assert.strictEqual(stats.days.get("2026-12-24"), 2);
    });

    it("keeps the streak while today is still open, and ends it after a missed day", () => {
        assert.strictEqual(streakStats([at(2026, 12, 23), at(2026, 12, 24)], now).current, 2);
        assert.strictEqual(streakStats([at(2026, 12, 22), at(2026, 12, 23)], now).current, 0);
    });

    it("runs on across the new year into January and February", () => {
        const days = Array.from({ length: 63 }, (_, index) => at(2026, 12, 30 + index));
        const stats = streakStats(days, at(2027, 3, 2, 8));
        assert.deepStrictEqual([stats.current, stats.longest], [63, 63]);
        assert.strictEqual(dayKey(days.at(-1)!), "2027-03-02");
    });

    it("counts the leap day of 2028", () => {
        assert.strictEqual(streakStats([at(2028, 2, 28), at(2028, 2, 29), at(2028, 3, 1)], at(2028, 3, 1, 20)).current, 3);
    });

    it("remembers the longest run after a newer, shorter one", () => {
        const stats = streakStats([at(2026, 1, 1), at(2026, 1, 2), at(2026, 1, 3), at(2026, 12, 25, 8)], now);
        assert.deepStrictEqual([stats.current, stats.longest], [1, 3]);
    });

    it("lays a year out in Monday-first weeks", () => {
        const weeks = yearWeeks(2027);
        const all = weeks.flat().filter((day): day is Date => day !== null);
        assert.strictEqual(all.length, 365);
        assert.ok(weeks.every((week) => week.length === 7));
        // 1 January 2027 is a Friday
        assert.deepStrictEqual(weeks[0].map((day) => day && dayKey(day)).slice(3, 5), [null, "2027-01-01"]);
        assert.strictEqual(yearWeeks(2028).flat().filter(Boolean).length, 366);
    });

    it("counts the published posts of this week", () => {
        assert.strictEqual(sentThisWeek([at(2026, 12, 20), at(2026, 12, 21, 0), at(2026, 12, 25), at(2026, 12, 25), at(2026, 12, 28)], now), 3);
    });
});

describe("A version for each channel", () => {
    const rules = {
        selectedPlatforms: ["twitter", "linkedin"], scheduledDate: "2026-12-26", scheduledTime: "09:00", connectedAccounts: [], firstComment: "", isFirstCommentRequired: false,
        mediaFiles: [], existingMediaUrls: [], hasVideo: false, facebookContentType: "feed" as const, instagramContentType: "feed" as const, youtubeTitle: "", youtubeFirstComment: "",
    };
    const long = "a".repeat(400);

    it("checks the text that each channel will really get", () => {
        assert.strictEqual(textFor("twitter", long, { twitter: " " }), long);
        assert.strictEqual(isTooLong("twitter", long), true);
        assert.strictEqual(isTooLong("linkedin", long), false);
        assert.strictEqual(validateScheduleRules({ ...rules, content: long }).isValid, false);
        assert.strictEqual(validateScheduleRules({ ...rules, content: long, versions: { twitter: "Short" } }).isValid, true);
        assert.strictEqual(validateScheduleRules({ ...rules, content: "Short", versions: { twitter: long } }).isValid, false);
    });
});

describe("Uploads", () => {
    it("splits a large file into parts that cover it exactly", () => {
        assert.deepStrictEqual(splitIntoParts(5), [[0, 5]]);
        assert.deepStrictEqual(splitIntoParts(PART_SIZE), [[0, PART_SIZE]]);
        assert.deepStrictEqual(splitIntoParts(25, 10), [[0, 10], [10, 20], [20, 25]]);
    });

    it("works on a few items at a time and keeps their order", async () => {
        let running = 0;
        let most = 0;
        const results = await mapLimited([30, 5, 20, 1, 10], 3, async (wait) => {
            most = Math.max(most, ++running);
            await new Promise((resolve) => setTimeout(resolve, wait));
            running--;
            return wait * 2;
        });
        assert.deepStrictEqual(results, [60, 10, 40, 2, 20]);
        assert.strictEqual(most, 3);
    });
});
