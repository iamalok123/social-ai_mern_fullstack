import type { Post } from "../components/Scheduler/types";
import { toast } from "sonner";

/**
 * Formats a Date object or ISO string into an iCalendar RFC 5545 timestamp (YYYYMMDDTHHmmssZ)
 */
export function formatIcsDate(dateInput: Date | string): string {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) {
        return new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    }
    const pad = (n: number) => String(n).padStart(2, "0");
    return (
        d.getUTCFullYear() +
        pad(d.getUTCMonth() + 1) +
        pad(d.getUTCDate()) +
        "T" +
        pad(d.getUTCHours()) +
        pad(d.getUTCMinutes()) +
        pad(d.getUTCSeconds()) +
        "Z"
    );
}

/**
 * Escapes characters in text fields per RFC 5545
 */
export function escapeIcsText(text: string): string {
    if (!text) return "";
    return text
        .replace(/\\/g, "\\\\")
        .replace(/;/g, "\\;")
        .replace(/,/g, "\\,")
        .replace(/\r\n|\n|\r/g, "\\n");
}

/**
 * Generates RFC 5545 compliant .ics iCalendar content from a list of scheduled social posts
 */
export function generateIcsContent(posts: Post[]): string {
    const scheduledPosts = posts.filter(
        (p) => p.scheduledFor && (p.status === "scheduled" || p.status === "published")
    );

    const nowTimestamp = formatIcsDate(new Date());

    const lines: string[] = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//SocialAI Studio//Social Media Scheduler//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "X-WR-CALNAME:Social Media Schedule",
    ];

    for (const post of scheduledPosts) {
        if (!post.scheduledFor) continue;
        const startDate = new Date(post.scheduledFor);
        if (isNaN(startDate.getTime())) continue;

        // Default 30-minute block for the publishing slot
        const endDate = new Date(startDate.getTime() + 30 * 60 * 1000);

        const platformsList = Array.isArray(post.platforms) && post.platforms.length > 0
            ? post.platforms.map((p) => p.toUpperCase()).join(", ")
            : "SOCIAL";

        const previewSnippet = (post.content || "").replace(/[\r\n]+/g, " ").slice(0, 60);
        const summary = `[${platformsList}] ${previewSnippet}${post.content && post.content.length > 60 ? "..." : ""}`;

        const fullDescription = [
            `Platforms: ${platformsList}`,
            `Status: ${(post.status || "scheduled").toUpperCase()}`,
            post.mediaUrls?.length ? `Media: ${post.mediaUrls.join(", ")}` : post.mediaUrl ? `Media: ${post.mediaUrl}` : "",
            post.firstComment ? `First Comment: ${post.firstComment}` : "",
            "",
            "Content:",
            post.content || "",
        ].filter(Boolean).join("\n");

        const uid = `socialai-${post._id || Math.random().toString(36).substring(2)}@socialai.studio`;

        lines.push(
            "BEGIN:VEVENT",
            `UID:${uid}`,
            `DTSTAMP:${nowTimestamp}`,
            `DTSTART:${formatIcsDate(startDate)}`,
            `DTEND:${formatIcsDate(endDate)}`,
            `SUMMARY:${escapeIcsText(summary)}`,
            `DESCRIPTION:${escapeIcsText(fullDescription)}`,
            "STATUS:CONFIRMED",
            "TRANSP:OPAQUE",
            "END:VEVENT"
        );
    }

    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
}

/**
 * Triggers client-side download of the scheduled posts as a .ics file
 */
export function exportPostsToICalendar(posts: Post[]): boolean {
    const scheduledPosts = posts.filter(
        (p) => p.scheduledFor && (p.status === "scheduled" || p.status === "published")
    );

    if (scheduledPosts.length === 0) {
        toast.info("No scheduled or published posts available to export.");
        return false;
    }

    try {
        const icsContent = generateIcsContent(posts);
        const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", `social-media-schedule-${new Date().toISOString().split("T")[0]}.ics`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast.success(`Exported ${scheduledPosts.length} post(s) to iCalendar (.ics)!`);
        return true;
    } catch (err: any) {
        console.error("Calendar export error:", err);
        toast.error("Failed to export calendar. Please try again.");
        return false;
    }
}
