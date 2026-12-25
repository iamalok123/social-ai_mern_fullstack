import { useMemo, useCallback } from "react";
import { toast } from "sonner";
import { calculateTwitterLength, getMediaUploaderHint } from "../utils/schedulerUtils.ts";
import { textFor } from "../utils/networkRules.ts";

const PLATFORM_NAMES: Record<string, string> = {
    twitter: "Twitter / X",
    linkedin: "LinkedIn",
    facebook: "Facebook",
    instagram: "Instagram",
    youtube: "YouTube",
};

export interface SchedulerValidationParams {
    selectedPlatforms: string[];
    scheduledDate: string;
    scheduledTime: string;
    content: string;
    connectedAccounts: any[];
    firstComment: string;
    isFirstCommentRequired: boolean;
    mediaFiles: File[];
    existingMediaUrls: string[];
    hasVideo: boolean;
    facebookContentType: "feed" | "reel" | "story";
    instagramContentType: "feed" | "reel" | "story";
    youtubeTitle: string;
    youtubeFirstComment: string;
    /** Text written for one network only */
    versions?: Record<string, string>;
}

export interface UseSchedulerValidationProps {
    selectedPlatforms: string[];
}

/**
 * Pure validation engine for social post scheduling rules across Twitter, LinkedIn, Facebook, Instagram, and YouTube.
 */
export function validateScheduleRules(params: SchedulerValidationParams): { isValid: boolean; error?: string } {
    const {
        selectedPlatforms,
        scheduledDate,
        scheduledTime,
        content,
        connectedAccounts,
        firstComment,
        isFirstCommentRequired,
        mediaFiles,
        existingMediaUrls,
        hasVideo,
        facebookContentType,
        instagramContentType,
        youtubeTitle,
        youtubeFirstComment,
        versions,
    } = params;

    if (selectedPlatforms.length === 0) {
        return { isValid: false, error: "Select at least one platform" };
    }

    if (!scheduledDate || !scheduledTime) {
        return { isValid: false, error: "Select date and time" };
    }

    // Check for disconnected/expired platform accounts
    const disconnectedSelected = selectedPlatforms.find((p) => {
        const acc = connectedAccounts.find((a) => a.platform === p);
        return acc && acc.status === "disconnected";
    });
    if (disconnectedSelected) {
        const platformName = PLATFORM_NAMES[disconnectedSelected] || disconnectedSelected;
        return {
            isValid: false,
            error: `Your ${platformName} account has an expired session. Reconnect it on the Channels page before scheduling.`,
        };
    }

    const isTwitter = selectedPlatforms.includes("twitter");
    const isLinkedIn = selectedPlatforms.includes("linkedin");
    const isFacebook = selectedPlatforms.includes("facebook");
    const isInstagram = selectedPlatforms.includes("instagram");
    const isYouTube = selectedPlatforms.includes("youtube");

    // Twitter character & URL length validation
    if (isTwitter) {
        const twitterLength = calculateTwitterLength(textFor("twitter", content, versions));
        if (twitterLength > 280) {
            return {
                isValid: false,
                error: `Post exceeds Twitter's 280 character limit (Current: ${twitterLength}/280). Please shorten your content.`,
            };
        }
    }

    // LinkedIn character limit validation (3,000 characters)
    const linkedInLength = textFor("linkedin", content, versions).length;
    if (isLinkedIn && linkedInLength > 3000) {
        return {
            isValid: false,
            error: `Post exceeds LinkedIn's 3,000 character limit (Current: ${linkedInLength}/3,000). Please shorten your content.`,
        };
    }

    if (isFirstCommentRequired && !firstComment.trim()) {
        return {
            isValid: false,
            error: "First Comment is marked as required for this LinkedIn post. Please enter first comment content.",
        };
    }

    const totalImagesCount = (hasVideo ? 0 : mediaFiles.length) +
        existingMediaUrls.filter((u) => !(/\.(mp4|webm|mov|mkv|ogg)$/i.test(u) || u.includes("/video/upload/"))).length;

    if (isTwitter && !hasVideo && totalImagesCount > 4) {
        return {
            isValid: false,
            error: `Twitter/X only supports up to 4 images (You have ${totalImagesCount}). Please remove excess images before scheduling.`,
        };
    }

    if (isFacebook) {
        if (totalImagesCount > 0 && hasVideo) {
            return { isValid: false, error: "Facebook does not allow mixing images and videos in the same post." };
        }
        if (totalImagesCount > 10) {
            return { isValid: false, error: `Facebook allows a maximum of 10 images (You have ${totalImagesCount}). Please remove excess images.` };
        }
        if (facebookContentType === "reel" && !hasVideo) {
            return { isValid: false, error: "Facebook Reels require a video file." };
        }
        if (facebookContentType === "story" && totalImagesCount === 0 && !hasVideo) {
            return { isValid: false, error: "Facebook Stories require an image or video." };
        }
    }

    const hasMedia = mediaFiles.length > 0 || existingMediaUrls.length > 0;
    const totalMediaCount = mediaFiles.length + existingMediaUrls.length;

    // Caption requirement (single-platform Instagram stories can omit caption)
    const isSingleInstagramStory = selectedPlatforms.length === 1 && selectedPlatforms[0] === "instagram" && instagramContentType === "story";
    if (!content.trim() && !isSingleInstagramStory) {
        return { isValid: false, error: "Please enter post caption / content." };
    }

    if (isInstagram) {
        if (!hasMedia) {
            return { isValid: false, error: "Instagram requires an image or video." };
        }
        if (instagramContentType === "story" && totalMediaCount > 1) {
            return {
                isValid: false,
                error: `Instagram Stories only support 1 media item (You have ${totalMediaCount}). Please keep only 1 image or video.`,
            };
        }
        if (instagramContentType === "reel" && !hasVideo) {
            return { isValid: false, error: "Instagram Reels require a video file." };
        }
        if (instagramContentType === "feed" && totalMediaCount > 10) {
            return { isValid: false, error: `Instagram carousel allows a maximum of 10 items (You have ${totalMediaCount}).` };
        }
    }

    if (isYouTube) {
        if (!hasVideo) {
            return { isValid: false, error: "YouTube requires a video file. Please attach a video." };
        }
        if (totalImagesCount > 0) {
            return { isValid: false, error: "YouTube does not support images. Please remove all images before scheduling." };
        }
        const totalVideoCount = mediaFiles.filter((f) => f.type.startsWith("video/")).length +
            existingMediaUrls.filter((u) => /\.(mp4|webm|mov|mkv|ogg)$/i.test(u) || u.includes("/video/upload/")).length;
        if (totalVideoCount > 1) {
            return { isValid: false, error: "YouTube allows a maximum of 1 video per post." };
        }
        if (!youtubeTitle.trim()) {
            return { isValid: false, error: "YouTube video title is required." };
        }
        if (youtubeTitle.trim().length > 100) {
            return {
                isValid: false,
                error: `YouTube video title exceeds 100 characters (Current: ${youtubeTitle.trim().length}/100).`,
            };
        }
        if (content.length > 5000) {
            return {
                isValid: false,
                error: `YouTube description exceeds 5,000 characters (Current: ${content.length}/5,000).`,
            };
        }
        if (youtubeFirstComment.trim().length > 10000) {
            return { isValid: false, error: "YouTube first comment cannot exceed 10,000 characters." };
        }
    }

    return { isValid: true };
}

export const useSchedulerValidation = ({ selectedPlatforms }: UseSchedulerValidationProps) => {
    const isTwitterSelected = useMemo(() => selectedPlatforms.includes("twitter"), [selectedPlatforms]);
    const isLinkedInSelected = useMemo(() => selectedPlatforms.includes("linkedin"), [selectedPlatforms]);
    const isFacebookSelected = useMemo(() => selectedPlatforms.includes("facebook"), [selectedPlatforms]);
    const isInstagramSelected = useMemo(() => selectedPlatforms.includes("instagram"), [selectedPlatforms]);
    const isYouTubeSelected = useMemo(() => selectedPlatforms.includes("youtube"), [selectedPlatforms]);

    const maxAllowedImages = useMemo(() => {
        return isTwitterSelected ? 4 : (isFacebookSelected || isInstagramSelected ? 10 : 20);
    }, [isTwitterSelected, isFacebookSelected, isInstagramSelected]);

    const mediaUploaderHint = useMemo(() => {
        return getMediaUploaderHint(
            selectedPlatforms,
            isTwitterSelected,
            isFacebookSelected,
            isInstagramSelected,
            isLinkedInSelected,
            isYouTubeSelected
        );
    }, [
        selectedPlatforms,
        isTwitterSelected,
        isFacebookSelected,
        isInstagramSelected,
        isLinkedInSelected,
        isYouTubeSelected,
    ]);

    const handlePlatformToggleWarning = useCallback((
        platformId: string,
        isTurningOn: boolean,
        currentImagesCount: number,
        hasVideo: boolean
    ) => {
        if (!isTurningOn) return;

        if (platformId === "twitter" && !hasVideo && currentImagesCount > 4) {
            toast.warning(`Twitter/X allows a maximum of 4 images. You currently have ${currentImagesCount} images attached. Please remove excess images before scheduling to Twitter.`);
        }
        if (platformId === "facebook" && !hasVideo && currentImagesCount > 10) {
            toast.warning(`Facebook allows a maximum of 10 images. You currently have ${currentImagesCount} images attached. Please remove excess images before scheduling to Facebook.`);
        }
        if (platformId === "youtube" && currentImagesCount > 0 && !hasVideo) {
            toast.warning("YouTube only supports videos (MP4, MOV, WebM). Please remove attached images before publishing to YouTube.");
        }
    }, []);

    const validateScheduleForm = useCallback((params: SchedulerValidationParams): { isValid: boolean; error?: string } => {
        return validateScheduleRules(params);
    }, []);

    const handleScheduleValidationToast = useCallback((params: SchedulerValidationParams): boolean => {
        const result = validateScheduleForm(params);
        if (!result.isValid && result.error) {
            toast.error(result.error);
            return false;
        }
        return true;
    }, [validateScheduleForm]);

    return {
        isTwitterSelected,
        isLinkedInSelected,
        isFacebookSelected,
        isInstagramSelected,
        isYouTubeSelected,
        maxAllowedImages,
        mediaUploaderHint,
        handlePlatformToggleWarning,
        validateScheduleForm,
        handleScheduleValidationToast,
    };
};
