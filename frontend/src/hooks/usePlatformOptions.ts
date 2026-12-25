import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { api } from "../api/axios";
import type { SelectedAudioConfig } from "../components/Media/InstagramAudioModal";
import type { Post } from "../components/Scheduler/types";

export interface UsePlatformOptionsProps {
    mediaFiles: File[];
    existingMediaUrls: string[];
    selectedPlatforms: string[];
    connectedAccounts: any[];
}

export const usePlatformOptions = ({
    mediaFiles,
    existingMediaUrls,
    selectedPlatforms,
    connectedAccounts,
}: UsePlatformOptionsProps) => {
    // Collapsible states for platform option cards
    const [isLinkedinCollapsed, setIsLinkedinCollapsed] = useState(false);
    const [isFacebookCollapsed, setIsFacebookCollapsed] = useState(false);
    const [isInstagramCollapsed, setIsInstagramCollapsed] = useState(false);
    const [isYoutubeCollapsed, setIsYoutubeCollapsed] = useState(false);

    // LinkedIn-specific features
    const [firstComment, setFirstComment] = useState("");
    const [isFirstCommentRequired, setIsFirstCommentRequired] = useState(false);
    const [disableLinkPreview, setDisableLinkPreview] = useState(false);

    // Facebook-specific features
    const [facebookContentType, setFacebookContentType] = useState<"feed" | "reel" | "story">("feed");
    const [facebookTitle, setFacebookTitle] = useState("");
    const [facebookDraft, setFacebookDraft] = useState(false);
    const [facebookTextPreset, setFacebookTextPreset] = useState("");
    const [facebookGeoCountries, setFacebookGeoCountries] = useState("");

    // Instagram-specific features
    const [instagramContentType, setInstagramContentType] = useState<"feed" | "reel" | "story">("feed");
    const [instagramShareToFeed, setInstagramShareToFeed] = useState<boolean>(true);
    const [instagramAudioConfig, setInstagramAudioConfig] = useState<SelectedAudioConfig | null>(null);
    const [isAudioModalOpen, setIsAudioModalOpen] = useState<boolean>(false);
    const [instagramMuteAudio, setInstagramMuteAudio] = useState<boolean>(false);
    const [instagramTrial, setInstagramTrial] = useState<boolean>(false);
    const [instagramTrialGraduation, setInstagramTrialGraduation] = useState<"SS_PERFORMANCE" | "MANUAL">("SS_PERFORMANCE");
    const [instagramThumbnail, setInstagramThumbnail] = useState<string>("");
    const [instagramThumbOffset, setInstagramThumbOffset] = useState<number>(0);
    const [instagramCollaborators, setInstagramCollaborators] = useState<string>("");
    const [instagramLocationId, setInstagramLocationId] = useState<string>("");
    const [instagramPaidPartnership, setInstagramPaidPartnership] = useState<boolean>(false);
    const [instagramSponsors, setInstagramSponsors] = useState<string>("");
    const [instagramCommentsEnabled, setInstagramCommentsEnabled] = useState<boolean>(true);

    // YouTube-specific features
    const [youtubeTitle, setYoutubeTitle] = useState("");
    const [youtubeVisibility, setYoutubeVisibility] = useState<"public" | "private" | "unlisted">("public");
    const [youtubeCategoryId, setYoutubeCategoryId] = useState("22");
    const [youtubeMadeForKids, setYoutubeMadeForKids] = useState(false);
    const [youtubeContainsSyntheticMedia, setYoutubeContainsSyntheticMedia] = useState(false);
    const [youtubePlaylistId, setYoutubePlaylistId] = useState("");
    const [youtubePlaylists, setYoutubePlaylists] = useState<Array<{ id: string; title: string; itemCount?: number }>>([]);
    const [loadingPlaylists, setLoadingPlaylists] = useState(false);
    const [youtubeFirstComment, setYoutubeFirstComment] = useState("");
    const [youtubeCustomThumbnail, setYoutubeCustomThumbnail] = useState("");
    const [youtubeIsShort, setYoutubeIsShort] = useState(false);
    const [editingYoutubePost, setEditingYoutubePost] = useState<Post | null>(null);

    // Fetch YouTube Playlists when YouTube platform is selected
    const fetchYoutubePlaylists = useCallback(async () => {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (!token) return;
        const ytAccount = connectedAccounts.find((a) => a.platform === "youtube" && a.status === "connected");
        if (!ytAccount) return;
        setLoadingPlaylists(true);
        try {
            const { data } = await api.get(`/api/accounts/${ytAccount._id}/youtube/playlists`);
            if (data?.playlists && Array.isArray(data.playlists)) {
                setYoutubePlaylists(data.playlists);
            }
        } catch (e) {
            console.warn("Could not fetch YouTube playlists", e);
        } finally {
            setLoadingPlaylists(false);
        }
    }, [connectedAccounts]);

    useEffect(() => {
        if (selectedPlatforms.includes("youtube")) {
            fetchYoutubePlaylists();
        }
    }, [selectedPlatforms, fetchYoutubePlaylists]);

    // Client-side auto-detection for YouTube Shorts vs Long-Form Video
    // (Duration <= 180s and vertical 9:16 aspect ratio / height > width)
    useEffect(() => {
        const videoFile = mediaFiles.find((f) => f.type.startsWith("video/"));
        const videoUrl = existingMediaUrls.find((u) => /\.(mp4|webm|mov|mkv|ogg)$/i.test(u) || u.includes("/video/upload/"));

        let objectUrlToRevoke: string | null = null;
        let testSrc = "";

        if (videoFile) {
            objectUrlToRevoke = URL.createObjectURL(videoFile);
            testSrc = objectUrlToRevoke;
        } else if (videoUrl) {
            testSrc = videoUrl;
        }

        if (!testSrc) {
            setYoutubeIsShort(false);
            return;
        }

        const videoEl = document.createElement("video");
        videoEl.preload = "metadata";
        videoEl.src = testSrc;

        videoEl.onloadedmetadata = () => {
            const duration = videoEl.duration;
            const width = videoEl.videoWidth;
            const height = videoEl.videoHeight;
            // Short: <= 180s and vertical (height > width)
            const isVertical = height > width;
            const isShortDetected = duration <= 180 && isVertical;
            setYoutubeIsShort(isShortDetected);

            if (objectUrlToRevoke) {
                URL.revokeObjectURL(objectUrlToRevoke);
            }
        };

        videoEl.onerror = () => {
            if (objectUrlToRevoke) {
                URL.revokeObjectURL(objectUrlToRevoke);
            }
        };

        return () => {
            if (objectUrlToRevoke) {
                URL.revokeObjectURL(objectUrlToRevoke);
            }
        };
    }, [mediaFiles, existingMediaUrls]);

    const handleMoveLinkToFirstComment = useCallback((content: string, setContent: (c: string) => void) => {
        const urlRegex = /(https?:\/\/[^\s]+)/gi;
        const urls = content.match(urlRegex);
        if (!urls || urls.length === 0) return;
        const extractedUrl = urls[0];
        const newContent = content.replace(extractedUrl, "").replace(/\n\s*\n\s*\n/g, "\n\n").trim();
        setContent(newContent);
        setFirstComment((prev) => (prev ? `${prev}\n${extractedUrl}` : `🔗 ${extractedUrl}`));
        toast.success("Link moved to the first comment.");
    }, []);

    const buildPlatformSpecificData = useCallback((hasMedia: boolean) => {
        const isFacebookSelected = selectedPlatforms.includes("facebook");
        const isInstagramSelected = selectedPlatforms.includes("instagram");
        const isYouTubeSelected = selectedPlatforms.includes("youtube");

        const platformSpecificData: Record<string, any> = {};

        if (isFacebookSelected) {
            const fbData: Record<string, any> = {
                contentType: facebookContentType,
                draft: facebookDraft,
            };
            if (facebookContentType === "reel" && facebookTitle.trim()) {
                fbData.title = facebookTitle.trim();
            }
            if (facebookTextPreset.trim() && !hasMedia) {
                fbData.textFormatPresetId = facebookTextPreset.trim();
            }
            if (facebookGeoCountries.trim()) {
                const countries = facebookGeoCountries
                    .split(",")
                    .map((c) => c.trim().toUpperCase())
                    .filter((c) => /^[A-Z]{2}$/.test(c));
                if (countries.length > 0) {
                    fbData.geoRestriction = { countries };
                }
            }
            platformSpecificData.facebook = fbData;
        }

        if (isInstagramSelected) {
            const igData: Record<string, any> = {
                contentType: instagramContentType,
            };
            if (instagramContentType === "reel") {
                igData.shareToFeed = instagramShareToFeed;
                if (instagramThumbOffset > 0) {
                    igData.thumbOffset = instagramThumbOffset;
                }
                if (instagramAudioConfig) {
                    igData.audioConfiguration = {
                        audioId: instagramAudioConfig.audioId,
                        audioVolume: instagramAudioConfig.audioVolume,
                        videoVolume: instagramAudioConfig.videoVolume,
                    };
                }
                if (instagramMuteAudio) {
                    igData.muteAudio = true;
                }
                if (instagramTrial) {
                    igData.trialParams = {
                        graduationStrategy: instagramTrialGraduation,
                    };
                }
            }
            if (instagramThumbnail.trim()) {
                igData.instagramThumbnail = instagramThumbnail.trim();
                igData.reelCover = instagramThumbnail.trim();
            }
            if (instagramContentType !== "story") {
                if (instagramCollaborators.trim()) {
                    igData.collaborators = instagramCollaborators
                        .split(",")
                        .map((c) => c.trim().replace(/^@/, ""))
                        .filter(Boolean);
                }
                if (instagramLocationId.trim()) {
                    igData.locationId = instagramLocationId.trim();
                }
                if (instagramPaidPartnership) {
                    igData.isPaidPartnership = true;
                    if (instagramSponsors.trim()) {
                        igData.brandedContentSponsors = instagramSponsors
                            .split(",")
                            .map((s) => s.trim().replace(/^@/, ""))
                            .filter(Boolean);
                    }
                }
                if (!instagramCommentsEnabled) {
                    igData.commentsEnabled = false;
                }
            }
            platformSpecificData.instagram = igData;
        }

        if (isYouTubeSelected) {
            const ytData: Record<string, any> = {
                title: youtubeTitle.trim(),
                visibility: youtubeVisibility,
                categoryId: youtubeCategoryId,
                madeForKids: youtubeMadeForKids,
                containsSyntheticMedia: youtubeContainsSyntheticMedia,
                isShort: youtubeIsShort,
            };
            if (youtubePlaylistId) {
                ytData.playlistId = youtubePlaylistId;
            }
            if (youtubeFirstComment.trim()) {
                ytData.firstComment = youtubeFirstComment.trim();
            }
            if (youtubeCustomThumbnail.trim() && !youtubeIsShort) {
                ytData.thumbnail = youtubeCustomThumbnail.trim();
            }
            platformSpecificData.youtube = ytData;
        }

        return platformSpecificData;
    }, [
        selectedPlatforms,
        facebookContentType,
        facebookDraft,
        facebookTitle,
        facebookTextPreset,
        facebookGeoCountries,
        instagramContentType,
        instagramShareToFeed,
        instagramThumbOffset,
        instagramAudioConfig,
        instagramMuteAudio,
        instagramTrial,
        instagramTrialGraduation,
        instagramThumbnail,
        instagramCollaborators,
        instagramLocationId,
        instagramPaidPartnership,
        instagramSponsors,
        instagramCommentsEnabled,
        youtubeTitle,
        youtubeVisibility,
        youtubeCategoryId,
        youtubeMadeForKids,
        youtubeContainsSyntheticMedia,
        youtubeIsShort,
        youtubePlaylistId,
        youtubeFirstComment,
        youtubeCustomThumbnail,
    ]);

    const resetPlatformOptions = useCallback(() => {
        setFirstComment("");
        setDisableLinkPreview(false);
        setIsFirstCommentRequired(false);
        setFacebookContentType("feed");
        setFacebookTitle("");
        setFacebookDraft(false);
        setFacebookTextPreset("");
        setFacebookGeoCountries("");
        setInstagramContentType("feed");
        setInstagramShareToFeed(true);
        setInstagramAudioConfig(null);
        setInstagramMuteAudio(false);
        setInstagramTrial(false);
        setInstagramTrialGraduation("SS_PERFORMANCE");
        setInstagramThumbnail("");
        setInstagramThumbOffset(0);
        setInstagramCollaborators("");
        setInstagramLocationId("");
        setInstagramPaidPartnership(false);
        setInstagramSponsors("");
        setInstagramCommentsEnabled(true);
        setYoutubeTitle("");
        setYoutubeVisibility("public");
        setYoutubeCategoryId("22");
        setYoutubeMadeForKids(false);
        setYoutubeContainsSyntheticMedia(false);
        setYoutubePlaylistId("");
        setYoutubeFirstComment("");
        setYoutubeCustomThumbnail("");
        setYoutubeIsShort(false);
    }, []);

    /** Fills the options with those of a saved post */
    const loadPlatformOptions = useCallback((post: Post) => {
        resetPlatformOptions();
        const { facebook = {}, instagram = {}, youtube = {} } = post.platformSpecificData ?? {};

        setFirstComment(post.firstComment ?? "");
        setDisableLinkPreview(Boolean(post.disableLinkPreview));

        setFacebookContentType(facebook.contentType ?? "feed");
        setFacebookTitle(facebook.title ?? "");
        setFacebookDraft(Boolean(facebook.draft));
        setFacebookTextPreset(facebook.textFormatPresetId ?? "");
        setFacebookGeoCountries((facebook.geoRestriction?.countries ?? []).join(", "));

        setInstagramContentType(instagram.contentType ?? "feed");
        setInstagramShareToFeed(instagram.shareToFeed ?? true);
        const audio = instagram.audioConfiguration;
        setInstagramAudioConfig(audio?.audioId ? { audioTitle: "Saved audio", audioVolume: 100, videoVolume: 100, ...audio } : null);
        setInstagramMuteAudio(Boolean(instagram.muteAudio));
        setInstagramTrial(Boolean(instagram.trialParams));
        setInstagramTrialGraduation(instagram.trialParams?.graduationStrategy ?? "SS_PERFORMANCE");
        setInstagramThumbnail(instagram.instagramThumbnail ?? "");
        setInstagramThumbOffset(instagram.thumbOffset ?? 0);
        setInstagramCollaborators((instagram.collaborators ?? []).join(", "));
        setInstagramLocationId(instagram.locationId ?? "");
        setInstagramPaidPartnership(Boolean(instagram.isPaidPartnership));
        setInstagramSponsors((instagram.brandedContentSponsors ?? []).join(", "));
        setInstagramCommentsEnabled(instagram.commentsEnabled ?? true);

        setYoutubeTitle(youtube.title ?? "");
        setYoutubeVisibility(youtube.visibility ?? "public");
        setYoutubeCategoryId(youtube.categoryId ?? "22");
        setYoutubeMadeForKids(Boolean(youtube.madeForKids));
        setYoutubeContainsSyntheticMedia(Boolean(youtube.containsSyntheticMedia));
        setYoutubePlaylistId(youtube.playlistId ?? "");
        setYoutubeFirstComment(youtube.firstComment ?? "");
        setYoutubeCustomThumbnail(youtube.thumbnail ?? "");
    }, [resetPlatformOptions]);

    return {
        // Collapsibles
        isLinkedinCollapsed,
        setIsLinkedinCollapsed,
        isFacebookCollapsed,
        setIsFacebookCollapsed,
        isInstagramCollapsed,
        setIsInstagramCollapsed,
        isYoutubeCollapsed,
        setIsYoutubeCollapsed,

        // LinkedIn
        firstComment,
        setFirstComment,
        isFirstCommentRequired,
        setIsFirstCommentRequired,
        disableLinkPreview,
        setDisableLinkPreview,
        handleMoveLinkToFirstComment,

        // Facebook
        facebookContentType,
        setFacebookContentType,
        facebookTitle,
        setFacebookTitle,
        facebookDraft,
        setFacebookDraft,
        facebookTextPreset,
        setFacebookTextPreset,
        facebookGeoCountries,
        setFacebookGeoCountries,

        // Instagram
        instagramContentType,
        setInstagramContentType,
        instagramShareToFeed,
        setInstagramShareToFeed,
        instagramAudioConfig,
        setInstagramAudioConfig,
        isAudioModalOpen,
        setIsAudioModalOpen,
        instagramMuteAudio,
        setInstagramMuteAudio,
        instagramTrial,
        setInstagramTrial,
        instagramTrialGraduation,
        setInstagramTrialGraduation,
        instagramThumbnail,
        setInstagramThumbnail,
        instagramThumbOffset,
        setInstagramThumbOffset,
        instagramCollaborators,
        setInstagramCollaborators,
        instagramLocationId,
        setInstagramLocationId,
        instagramPaidPartnership,
        setInstagramPaidPartnership,
        instagramSponsors,
        setInstagramSponsors,
        instagramCommentsEnabled,
        setInstagramCommentsEnabled,

        // YouTube
        youtubeTitle,
        setYoutubeTitle,
        youtubeVisibility,
        setYoutubeVisibility,
        youtubeCategoryId,
        setYoutubeCategoryId,
        youtubeMadeForKids,
        setYoutubeMadeForKids,
        youtubeContainsSyntheticMedia,
        setYoutubeContainsSyntheticMedia,
        youtubePlaylistId,
        setYoutubePlaylistId,
        youtubePlaylists,
        setYoutubePlaylists,
        loadingPlaylists,
        setLoadingPlaylists,
        youtubeFirstComment,
        setYoutubeFirstComment,
        youtubeCustomThumbnail,
        setYoutubeCustomThumbnail,
        youtubeIsShort,
        setYoutubeIsShort,
        editingYoutubePost,
        setEditingYoutubePost,
        fetchYoutubePlaylists,

        // Utilities
        buildPlatformSpecificData,
        resetPlatformOptions,
        loadPlatformOptions,
    };
};
