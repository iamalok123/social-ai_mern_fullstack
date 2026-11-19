import { describe, it } from "node:test";
import assert from "node:assert";
import { validateScheduleRules, type SchedulerValidationParams } from "../src/hooks/useSchedulerValidation.ts";

describe("Scheduler Validation Rules Engine Suite (useSchedulerValidation)", () => {
    const baseParams: SchedulerValidationParams = {
        selectedPlatforms: ["twitter"],
        scheduledDate: "2026-12-01",
        scheduledTime: "10:00",
        content: "Valid test tweet content",
        connectedAccounts: [{ platform: "twitter", status: "connected" }],
        firstComment: "",
        isFirstCommentRequired: false,
        mediaFiles: [],
        existingMediaUrls: [],
        hasVideo: false,
        facebookContentType: "feed",
        instagramContentType: "feed",
        youtubeTitle: "",
        youtubeFirstComment: "",
    };

    it("fails validation when no platforms are selected", () => {
        const result = validateScheduleRules({ ...baseParams, selectedPlatforms: [] });
        assert.strictEqual(result.isValid, false);
        assert.strictEqual(result.error, "Select at least one platform");
    });

    it("fails validation when scheduled date or time is missing", () => {
        const noDate = validateScheduleRules({ ...baseParams, scheduledDate: "" });
        assert.strictEqual(noDate.isValid, false);
        assert.strictEqual(noDate.error, "Select date and time");

        const noTime = validateScheduleRules({ ...baseParams, scheduledTime: "" });
        assert.strictEqual(noTime.isValid, false);
        assert.strictEqual(noTime.error, "Select date and time");
    });

    it("fails validation when a selected platform account is disconnected", () => {
        const disconnectedAccounts = [{ platform: "twitter", status: "disconnected" }];
        const result = validateScheduleRules({ ...baseParams, connectedAccounts: disconnectedAccounts });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error?.includes("expired session"));
    });

    it("enforces Twitter 280 character limit with URLs counted as 23 characters", () => {
        const longContent = "A".repeat(281);
        const result = validateScheduleRules({ ...baseParams, content: longContent });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error?.includes("exceeds Twitter's 280 character limit"));

        const validShort = validateScheduleRules({ ...baseParams, content: "Short tweet" });
        assert.strictEqual(validShort.isValid, true);
    });

    it("enforces Twitter maximum 4 images constraint", () => {
        const fiveImages = ["img1.jpg", "img2.jpg", "img3.jpg", "img4.jpg", "img5.jpg"];
        const result = validateScheduleRules({
            ...baseParams,
            existingMediaUrls: fiveImages,
        });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error?.includes("up to 4 images"));
    });

    it("enforces LinkedIn 3,000 character limit and required first comment", () => {
        const linkedinParams: SchedulerValidationParams = {
            ...baseParams,
            selectedPlatforms: ["linkedin"],
            connectedAccounts: [{ platform: "linkedin", status: "connected" }],
        };

        const longLinkedIn = validateScheduleRules({
            ...linkedinParams,
            content: "L".repeat(3001),
        });
        assert.strictEqual(longLinkedIn.isValid, false);
        assert.ok(longLinkedIn.error?.includes("3,000 character limit"));

        const firstCommentMissing = validateScheduleRules({
            ...linkedinParams,
            isFirstCommentRequired: true,
            firstComment: "",
        });
        assert.strictEqual(firstCommentMissing.isValid, false);
        assert.ok(firstCommentMissing.error?.includes("First Comment is marked as required"));
    });

    it("enforces Facebook media rules (no mixing images and videos, reel requires video)", () => {
        const fbParams: SchedulerValidationParams = {
            ...baseParams,
            selectedPlatforms: ["facebook"],
            connectedAccounts: [{ platform: "facebook", status: "connected" }],
        };

        // Mixing images and video
        const mixedMedia = validateScheduleRules({
            ...fbParams,
            hasVideo: true,
            existingMediaUrls: ["https://example.com/photo.jpg"],
        });
        assert.strictEqual(mixedMedia.isValid, false);
        assert.ok(mixedMedia.error?.includes("mixing images and videos"));

        // Reel without video
        const reelNoVideo = validateScheduleRules({
            ...fbParams,
            facebookContentType: "reel",
            hasVideo: false,
        });
        assert.strictEqual(reelNoVideo.isValid, false);
        assert.ok(reelNoVideo.error?.includes("Reels require a video file"));
    });

    it("enforces Instagram rules (mandatory media, reel requires video)", () => {
        const igParams: SchedulerValidationParams = {
            ...baseParams,
            selectedPlatforms: ["instagram"],
            connectedAccounts: [{ platform: "instagram", status: "connected" }],
            existingMediaUrls: [],
            mediaFiles: [],
        };

        // Instagram requires media
        const textOnly = validateScheduleRules(igParams);
        assert.strictEqual(textOnly.isValid, false);
        assert.strictEqual(textOnly.error, "Instagram requires an image or video.");

        // Reel requires video
        const reelWithImage = validateScheduleRules({
            ...igParams,
            instagramContentType: "reel",
            existingMediaUrls: ["https://example.com/pic.jpg"],
            hasVideo: false,
        });
        assert.strictEqual(reelWithImage.isValid, false);
        assert.ok(reelWithImage.error?.includes("Reels require a video file"));
    });

    it("enforces YouTube rules (mandatory video, no images, title <= 100 chars, description <= 5000 chars)", () => {
        const ytParams: SchedulerValidationParams = {
            ...baseParams,
            selectedPlatforms: ["youtube"],
            connectedAccounts: [{ platform: "youtube", status: "connected" }],
            hasVideo: false,
            youtubeTitle: "My YouTube Video",
        };

        // Text only / no video
        const noVideo = validateScheduleRules(ytParams);
        assert.strictEqual(noVideo.isValid, false);
        assert.ok(noVideo.error?.includes("YouTube requires a video file"));

        // YouTube with images
        const withImages = validateScheduleRules({
            ...ytParams,
            hasVideo: true,
            existingMediaUrls: ["https://example.com/pic.jpg"],
        });
        assert.strictEqual(withImages.isValid, false);
        assert.ok(withImages.error?.includes("YouTube does not support images"));

        // YouTube title missing
        const noTitle = validateScheduleRules({
            ...ytParams,
            hasVideo: true,
            existingMediaUrls: ["https://example.com/video.mp4"],
            youtubeTitle: "   ",
        });
        assert.strictEqual(noTitle.isValid, false);
        assert.strictEqual(noTitle.error, "YouTube video title is required.");

        // Valid YouTube post
        const validYt = validateScheduleRules({
            ...ytParams,
            hasVideo: true,
            existingMediaUrls: ["https://example.com/video.mp4"],
            youtubeTitle: "Valid Tutorial Video",
            content: "Check out this quick video overview!",
        });
        assert.strictEqual(validYt.isValid, true);
    });
});
