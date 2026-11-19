import { describe, it } from "node:test";
import assert from "node:assert";

describe("7.2 Medium Effort Features Test Suite", () => {
    describe("Visual Carousel Reordering Engine", () => {
        const reorderArray = <T>(arr: T[], fromIndex: number, toIndex: number): T[] => {
            if (fromIndex < 0 || fromIndex >= arr.length || toIndex < 0 || toIndex >= arr.length) {
                return arr;
            }
            const copy = [...arr];
            const [moved] = copy.splice(fromIndex, 1);
            copy.splice(toIndex, 0, moved);
            return copy;
        };

        it("moves first slide to second position correctly", () => {
            const slides = ["slide1.png", "slide2.png", "slide3.png"];
            const result = reorderArray(slides, 0, 1);
            assert.deepStrictEqual(result, ["slide2.png", "slide1.png", "slide3.png"]);
        });

        it("moves last slide to first position correctly", () => {
            const slides = ["slide1.png", "slide2.png", "slide3.png", "slide4.png"];
            const result = reorderArray(slides, 3, 0);
            assert.deepStrictEqual(result, ["slide4.png", "slide1.png", "slide2.png", "slide3.png"]);
        });

        it("ignores out-of-bounds reorder requests safely", () => {
            const slides = ["slide1.png", "slide2.png"];
            assert.deepStrictEqual(reorderArray(slides, -1, 1), slides);
            assert.deepStrictEqual(reorderArray(slides, 0, 5), slides);
        });
    });

    describe("Calendar Grid View Date & Status Engine", () => {
        it("determines correct days in month and start day offset", () => {
            // Test February 2026 (non-leap year, starts on Sunday = day 0)
            const year = 2026;
            const month = 1; // 0-indexed: Feb
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const startDayOfWeek = new Date(year, month, 1).getDay();

            assert.strictEqual(daysInMonth, 28);
            assert.strictEqual(startDayOfWeek, 0); // Sunday
        });

        it("categorizes posts by status for calendar grid markers", () => {
            const posts = [
                { id: "1", scheduledFor: "2026-03-15T09:00:00Z", status: "scheduled" },
                { id: "2", scheduledFor: "2026-03-15T14:00:00Z", status: "published" },
                { id: "3", scheduledFor: "2026-03-16T10:00:00Z", status: "failed" },
            ];

            const march15Posts = posts.filter((p) => p.scheduledFor.startsWith("2026-03-15"));
            assert.strictEqual(march15Posts.length, 2);
            assert.strictEqual(march15Posts[0].status, "scheduled");
            assert.strictEqual(march15Posts[1].status, "published");
        });
    });

    describe("Hashtag Vault & Platform Tag Recommender", () => {
        const formatTagsToInsert = (currentContent: string, tagsToInsert: string[]): string => {
            if (tagsToInsert.length === 0) return currentContent;
            const cleanTags = tagsToInsert.map((t) => (t.startsWith("#") ? t : `#${t}`)).join(" ");
            const needsLeadingNewline = currentContent.length > 0 && !currentContent.endsWith("\n") && !currentContent.endsWith(" ");
            const separator = currentContent.length === 0 ? "" : needsLeadingNewline ? "\n\n" : currentContent.endsWith("\n") ? "" : " ";
            return `${currentContent}${separator}${cleanTags}`;
        };

        it("appends hashtags with clean double newline when content is present", () => {
            const content = "Excited to launch our new feature!";
            const tags = ["#Tech", "#AI", "#WebDev"];
            const result = formatTagsToInsert(content, tags);
            assert.strictEqual(result, "Excited to launch our new feature!\n\n#Tech #AI #WebDev");
        });

        it("inserts hashtags without leading newlines into empty draft", () => {
            const content = "";
            const tags = ["#Startup", "#BuildInPublic"];
            const result = formatTagsToInsert(content, tags);
            assert.strictEqual(result, "#Startup #BuildInPublic");
        });

        it("auto-prefixes missing hash symbols", () => {
            const content = "";
            const tags = ["Marketing", "GrowthHacking"];
            const result = formatTagsToInsert(content, tags);
            assert.strictEqual(result, "#Marketing #GrowthHacking");
        });
    });

    describe("Dashboard Analytics Performance Aggregation", () => {
        it("aggregates impressions, reach, likes, and shares across published posts", () => {
            const posts: any[] = [
                {
                    _id: "p1",
                    status: "published",
                    analytics: { impressions: 1200, reach: 950, likes: 85, shares: 14 },
                },
                {
                    _id: "p2",
                    status: "published",
                    analytics: { impressions: 3400, reach: 2800, likes: 210, shares: 38 },
                },
                {
                    _id: "p3",
                    status: "scheduled", // Scheduled post should NOT be counted in published analytics
                    analytics: { impressions: 500, reach: 400, likes: 20, shares: 5 },
                },
            ];

            const publishedOnly = posts.filter((p) => p.status === "published");
            const totals = publishedOnly.reduce(
                (acc, p) => ({
                    impressions: acc.impressions + (p.analytics?.impressions || 0),
                    reach: acc.reach + (p.analytics?.reach || 0),
                    likes: acc.likes + (p.analytics?.likes || 0),
                    shares: acc.shares + (p.analytics?.shares || 0),
                }),
                { impressions: 0, reach: 0, likes: 0, shares: 0 }
            );

            assert.strictEqual(totals.impressions, 4600);
            assert.strictEqual(totals.reach, 3750);
            assert.strictEqual(totals.likes, 295);
            assert.strictEqual(totals.shares, 52);
        });

        it("returns 0 totals when no posts have been published", () => {
            const posts: any[] = [
                { _id: "p1", status: "scheduled" },
                { _id: "p2", status: "draft" },
            ];

            const publishedOnly = posts.filter((p) => p.status === "published");
            const totals = publishedOnly.reduce(
                (acc, p) => ({
                    impressions: acc.impressions + (p.analytics?.impressions || 0),
                    reach: acc.reach + (p.analytics?.reach || 0),
                    likes: acc.likes + (p.analytics?.likes || 0),
                    shares: acc.shares + (p.analytics?.shares || 0),
                }),
                { impressions: 0, reach: 0, likes: 0, shares: 0 }
            );

            assert.strictEqual(totals.impressions, 0);
            assert.strictEqual(totals.reach, 0);
            assert.strictEqual(totals.likes, 0);
            assert.strictEqual(totals.shares, 0);
        });
    });
});
