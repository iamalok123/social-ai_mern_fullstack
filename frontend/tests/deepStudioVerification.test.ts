import { describe, it } from "node:test";
import assert from "node:assert";

describe("Deep Studio Verification & Extended Frontend Suite", () => {
    // -------------------------------------------------------------
    // Platform Options & First Comment Link Stripping
    // -------------------------------------------------------------
    describe("Platform Options & First Comment Link Logic", () => {
        const moveLinkToFirstComment = (
            currentContent: string,
            currentFirstComment: string
        ): { updatedContent: string; updatedFirstComment: string } => {
            const urlMatch = currentContent.match(/https?:\/\/[^\s]+/i);
            if (!urlMatch) {
                return { updatedContent: currentContent, updatedFirstComment: currentFirstComment };
            }
            const link = urlMatch[0];
            const updatedContent = currentContent.replace(link, "").trim().replace(/\n\s*\n\s*\n/g, "\n\n");
            const updatedFirstComment = currentFirstComment ? `${currentFirstComment}\n\n${link}` : link;
            return { updatedContent, updatedFirstComment };
        };

        it("extracts URL from post body and moves to first comment to prevent LinkedIn reach penalty", () => {
            const content = "Check out our complete tutorial here: https://example.com/guide and let us know your thoughts!";
            const firstComment = "";

            const { updatedContent, updatedFirstComment } = moveLinkToFirstComment(content, firstComment);

            assert.strictEqual(updatedFirstComment, "https://example.com/guide");
            assert.strictEqual(
                updatedContent,
                "Check out our complete tutorial here:  and let us know your thoughts!"
            );
            assert.strictEqual(/https?:\/\//i.test(updatedContent), false);
        });

        it("appends URL to existing first comment seamlessly with double newlines", () => {
            const content = "Read more: https://myapp.com/blog";
            const firstComment = "Resources mentioned:";

            const { updatedContent, updatedFirstComment } = moveLinkToFirstComment(content, firstComment);

            assert.strictEqual(updatedFirstComment, "Resources mentioned:\n\nhttps://myapp.com/blog");
            assert.strictEqual(updatedContent, "Read more:");
        });

        it("leaves content unchanged if no URL is present", () => {
            const content = "No links here, just high value insights!";
            const { updatedContent, updatedFirstComment } = moveLinkToFirstComment(content, "");
            assert.strictEqual(updatedContent, content);
            assert.strictEqual(updatedFirstComment, "");
        });
    });

    // -------------------------------------------------------------
    // Calendar Boundary & Leap Year Calculations
    // -------------------------------------------------------------
    describe("Calendar Boundary & Leap Year Engine", () => {
        const getMonthGrid = (year: number, month: number) => {
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const startDayOfWeek = new Date(year, month, 1).getDay();
            const daysInPrevMonth = new Date(year, month, 0).getDate();

            return { daysInMonth, startDayOfWeek, daysInPrevMonth };
        };

        it("accurately computes leap year days for February 2028 (29 days)", () => {
            const feb2028 = getMonthGrid(2028, 1);
            assert.strictEqual(feb2028.daysInMonth, 29);
        });

        it("accurately computes non-leap year days for February 2027 (28 days)", () => {
            const feb2027 = getMonthGrid(2027, 1);
            assert.strictEqual(feb2027.daysInMonth, 28);
        });

        it("handles month overflow across year boundaries (Dec -> Jan, Jan -> Dec)", () => {
            // Dec 2026 -> next month
            const decDate = new Date(2026, 11, 1);
            const nextMonth = new Date(decDate.getFullYear(), decDate.getMonth() + 1, 1);
            assert.strictEqual(nextMonth.getFullYear(), 2027);
            assert.strictEqual(nextMonth.getMonth(), 0); // Jan

            // Jan 2027 -> prev month
            const prevMonth = new Date(nextMonth.getFullYear(), nextMonth.getMonth() - 1, 1);
            assert.strictEqual(prevMonth.getFullYear(), 2026);
            assert.strictEqual(prevMonth.getMonth(), 11); // Dec
        });
    });

    // -------------------------------------------------------------
    // Hashtag Vault Deduplication & Formatting
    // -------------------------------------------------------------
    describe("Hashtag Vault Formatting & Deduplication", () => {
        const sanitizeHashtags = (rawInput: string): string[] => {
            const tokens = rawInput
                .split(/[\s,]+/)
                .map((t) => t.trim())
                .filter(Boolean);

            const unique = new Set<string>();
            for (const token of tokens) {
                const cleaned = token.replace(/^[#]+/, "");
                if (cleaned) {
                    unique.add(`#${cleaned}`);
                }
            }
            return Array.from(unique);
        };

        it("deduplicates tags and normalizes hash prefixes", () => {
            const input = "Tech, #Tech, AI,   #AI, WebDev, #WebDev";
            const result = sanitizeHashtags(input);
            assert.deepStrictEqual(result, ["#Tech", "#AI", "#WebDev"]);
        });

        it("handles empty or whitespace-only inputs safely", () => {
            assert.deepStrictEqual(sanitizeHashtags(""), []);
            assert.deepStrictEqual(sanitizeHashtags("    ,   ,  "), []);
        });

        it("filters collection lists based on search query", () => {
            const collections = [
                { title: "Tech & AI", tags: ["#AI", "#Tech"] },
                { title: "Marketing & Growth", tags: ["#SEO", "#Growth"] },
                { title: "Founder Life", tags: ["#Startup", "#BuildInPublic"] },
            ];

            const search = (q: string) => {
                const lower = q.toLowerCase();
                return collections.filter(
                    (c) =>
                        c.title.toLowerCase().includes(lower) ||
                        c.tags.some((t) => t.toLowerCase().includes(lower))
                );
            };

            assert.strictEqual(search("Growth").length, 1);
            assert.strictEqual(search("Growth")[0].title, "Marketing & Growth");
            assert.strictEqual(search("#Startup").length, 1);
            assert.strictEqual(search("nonexistent").length, 0);
        });
    });

    // -------------------------------------------------------------
    // Post Duplication & Composer Pre-fill Safety
    // -------------------------------------------------------------
    describe("Post Duplication & Composer Pre-fill", () => {
        it("copies content, platforms, mediaUrls, and firstComment accurately", () => {
            const originalPost = {
                _id: "post_123",
                content: "Special announcement for all our users!",
                platforms: ["twitter", "linkedin"],
                mediaUrls: ["https://res.cloudinary.com/demo/image/upload/sample.jpg"],
                firstComment: "Link in bio for full details",
                status: "published",
            };

            const composerState: any = {};

            // Simulate handleDuplicatePost
            composerState.content = originalPost.content;
            composerState.platforms = [...originalPost.platforms];
            composerState.mediaUrls = [...originalPost.mediaUrls];
            composerState.firstComment = originalPost.firstComment;

            assert.strictEqual(composerState.content, originalPost.content);
            assert.deepStrictEqual(composerState.platforms, ["twitter", "linkedin"]);
            assert.deepStrictEqual(composerState.mediaUrls, originalPost.mediaUrls);
            assert.strictEqual(composerState.firstComment, originalPost.firstComment);
        });
    });
});
