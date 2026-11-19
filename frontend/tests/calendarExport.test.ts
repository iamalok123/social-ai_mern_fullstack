import { describe, it } from "node:test";
import assert from "node:assert";
import { formatIcsDate, escapeIcsText, generateIcsContent } from "../src/utils/calendarExportUtils.ts";
import type { Post } from "../src/components/Scheduler/types.ts";

describe("Calendar Export (.ics format) Utilities Suite", () => {
    describe("formatIcsDate", () => {
        it("formats a standard date correctly to YYYYMMDDTHHmmssZ format", () => {
            const date = new Date("2026-11-20T14:30:00.000Z");
            const formatted = formatIcsDate(date);
            assert.strictEqual(formatted, "20261120T143000Z");
        });

        it("handles invalid date strings gracefully with a fallback timestamp", () => {
            const formatted = formatIcsDate("invalid-date-string");
            assert.ok(formatted.endsWith("Z"));
            assert.ok(formatted.length >= 15);
        });
    });

    describe("escapeIcsText", () => {
        it("escapes semicolons, commas, backslashes and newlines", () => {
            const raw = "Hello, world; this is a test \\ with a\nnew line.";
            const escaped = escapeIcsText(raw);
            assert.strictEqual(escaped, "Hello\\, world\\; this is a test \\\\ with a\\nnew line.");
        });

        it("handles empty or falsy strings gracefully", () => {
            assert.strictEqual(escapeIcsText(""), "");
        });
    });

    describe("generateIcsContent", () => {
        it("generates valid RFC 5545 iCalendar content containing VEVENT entries for scheduled posts", () => {
            const samplePosts: Post[] = [
                {
                    _id: "post_test_001",
                    content: "Exciting product launch announcement with multi-platform broadcasting!",
                    scheduledFor: "2026-11-25T10:00:00.000Z",
                    status: "scheduled",
                    platforms: ["twitter", "linkedin"],
                    mediaUrls: ["https://res.cloudinary.com/demo/image/upload/sample.jpg"],
                    createdAt: "2026-11-19T00:00:00.000Z",
                    updatedAt: "2026-11-19T00:00:00.000Z",
                },
                {
                    _id: "post_test_002",
                    content: "Second scheduled post for Instagram and YouTube.",
                    scheduledFor: "2026-11-26T16:00:00.000Z",
                    status: "scheduled",
                    platforms: ["instagram", "youtube"],
                    mediaUrls: [],
                    createdAt: "2026-11-19T00:00:00.000Z",
                    updatedAt: "2026-11-19T00:00:00.000Z",
                },
                {
                    _id: "post_test_draft",
                    content: "Unscheduled draft post that should be excluded",
                    scheduledFor: "",
                    status: "failed",
                    platforms: ["facebook"],
                    mediaUrls: [],
                    createdAt: "2026-11-19T00:00:00.000Z",
                    updatedAt: "2026-11-19T00:00:00.000Z",
                }
            ];

            const ics = generateIcsContent(samplePosts);

            assert.ok(ics.includes("BEGIN:VCALENDAR"));
            assert.ok(ics.includes("VERSION:2.0"));
            assert.ok(ics.includes("PRODID:-//SocialAI Studio//Social Media Scheduler//EN"));
            assert.ok(ics.includes("X-WR-CALNAME:Social Media Schedule"));
            assert.ok(ics.includes("BEGIN:VEVENT"));
            assert.ok(ics.includes("UID:socialai-post_test_001@socialai.studio"));
            assert.ok(ics.includes("SUMMARY:[TWITTER\\, LINKEDIN]"));
            assert.ok(ics.includes("Exciting product launch announcement"));
            assert.ok(ics.includes("DTSTART:20261125T100000Z"));
            assert.ok(ics.includes("DTEND:20261125T103000Z"));
            assert.ok(ics.includes("UID:socialai-post_test_002@socialai.studio"));
            assert.ok(!ics.includes("post_test_draft"));
            assert.ok(ics.includes("END:VCALENDAR"));
        });
    });
});
