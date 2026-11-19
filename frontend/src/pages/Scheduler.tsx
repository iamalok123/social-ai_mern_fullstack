import { useEffect, useState, useCallback } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import InstagramAudioModal from "../components/Media/InstagramAudioModal";
import MediaManagerModal from "../components/Media/MediaManagerModal";
import { getActivePlatformDisplayName } from "../utils/schedulerUtils";
import { getInstagramBadgeInfo } from "../utils/accountUtils";
import { toast } from "sonner";
import { api, API_PATHS } from "../api/axios";

import type { Post, AnalyticsData } from "../components/Scheduler/types";
import HeaderActionsPortal from "../components/Scheduler/HeaderActionsPortal";
import SchedulerComposer from "../components/Scheduler/composer/SchedulerComposer";
import SchedulerLivePreview from "../components/Scheduler/preview/SchedulerLivePreview";
import PostHistoryTab from "../components/Scheduler/history/PostHistoryTab";
import DeleteConfirmModal from "../components/Scheduler/modals/DeleteConfirmModal";
import PostAnalyticsModal from "../components/Scheduler/modals/PostAnalyticsModal";
import EditYoutubeDescriptionModal from "../components/Scheduler/modals/EditYoutubeDescriptionModal";
import MediaLightboxModal from "../components/Scheduler/modals/MediaLightboxModal";
import PostCalendarView from "../components/Scheduler/calendar/PostCalendarView";
import { exportPostsToICalendar } from "../utils/calendarExportUtils";

import { useSchedulerMedia, usePlatformOptions, useSchedulerValidation } from "../hooks";

const Scheduler = () => {
    const { user } = useAuth();
    const location = useLocation();

    const [activeTab, setActiveTab] = useState<"create" | "history" | "calendar">("create");
    const [posts, setPosts] = useState<Post[]>([]);

    const [content, setContent] = useState("");
    const [scheduledDate, setScheduledDate] = useState("");
    const [scheduledTime, setScheduledTime] = useState("");
    const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
    const [activePreviewIndex, setActivePreviewIndex] = useState(0);

    const [connectedAccounts, setConnectedAccounts] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    // Custom Hook 1: Media state, drag-and-drop, and blob URL management
    const {
        existingMediaUrls,
        mediaFiles,
        mediaFileUrls,
        isDragging,
        isMediaModalOpen,
        previewModalMedia,
        allPreviewMediaUrls,
        hasVideo,
        activeMediaType,
        previewMediaUrl,
        totalImagesCount,
        setExistingMediaUrls,
        setMediaFiles,
        setIsMediaModalOpen,
        setPreviewModalMedia,
        handleAddFiles,
        handleRemoveFile,
        handleRemoveExistingMedia,
        handleReorderFiles,
        handleReorderExistingUrls,
        handleClearAllMedia,
        handleDragOver,
        handleDragLeave,
        handleDrop,
        resetMedia,
    } = useSchedulerMedia();

    // Custom Hook 2: Platform constraints, character limits, and pre-flight validation
    const {
        isTwitterSelected,
        isLinkedInSelected,
        isFacebookSelected,
        isInstagramSelected,
        isYouTubeSelected,
        maxAllowedImages,
        mediaUploaderHint,
        handlePlatformToggleWarning,
        handleScheduleValidationToast,
    } = useSchedulerValidation({ selectedPlatforms });

    // Custom Hook 3: Sub-platform options for LinkedIn, Facebook, Instagram, and YouTube
    const {
        isLinkedinCollapsed,
        setIsLinkedinCollapsed,
        isFacebookCollapsed,
        setIsFacebookCollapsed,
        isInstagramCollapsed,
        setIsInstagramCollapsed,
        isYoutubeCollapsed,
        setIsYoutubeCollapsed,
        firstComment,
        setFirstComment,
        isFirstCommentRequired,
        setIsFirstCommentRequired,
        disableLinkPreview,
        setDisableLinkPreview,
        handleMoveLinkToFirstComment,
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
        loadingPlaylists,
        youtubeFirstComment,
        setYoutubeFirstComment,
        youtubeCustomThumbnail,
        setYoutubeCustomThumbnail,
        youtubeIsShort,
        editingYoutubePost,
        setEditingYoutubePost,
        fetchYoutubePlaylists,
        buildPlatformSpecificData,
        resetPlatformOptions,
    } = usePlatformOptions({
        mediaFiles,
        existingMediaUrls,
        selectedPlatforms,
        connectedAccounts,
    });

    // History and Modal state
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [deleteConfirmPost, setDeleteConfirmPost] = useState<Post | null>(null);
    const [expandedPostIds, setExpandedPostIds] = useState<string[]>([]);
    const [analyticsModalPost, setAnalyticsModalPost] = useState<string | null>(null);
    const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
    const [loadingAnalytics, setLoadingAnalytics] = useState<boolean>(false);

    // Reset active preview index if it goes out of range
    useEffect(() => {
        if (activePreviewIndex >= selectedPlatforms.length && selectedPlatforms.length > 0) {
            setActivePreviewIndex(0);
        }
    }, [selectedPlatforms, activePreviewIndex]);

    const handlePrevPreview = () => {
        if (selectedPlatforms.length <= 1) return;
        setActivePreviewIndex((prev) => (prev > 0 ? prev - 1 : selectedPlatforms.length - 1));
    };

    const handleNextPreview = () => {
        if (selectedPlatforms.length <= 1) return;
        setActivePreviewIndex((prev) => (prev < selectedPlatforms.length - 1 ? prev + 1 : 0));
    };

    // Fetch accounts to proactively check for disconnected/expired tokens
    useEffect(() => {
        let isMounted = true;
        const fetchAccounts = async () => {
            try {
                const { data } = await api.get(API_PATHS.ACCOUNTS.GET_ALL);
                if (isMounted) setConnectedAccounts(data);
            } catch (e: any) {
                if (e?.response?.status !== 401) {
                    console.warn("Could not fetch accounts for status checks", e);
                }
            }
        };
        fetchAccounts();
        return () => {
            isMounted = false;
        };
    }, []);

    // Read location state when navigated from Kanban / Ideas board or AI Composer
    useEffect(() => {
        if (location.state) {
            const { content: stateContent, images, mediaUrl, title, description } = location.state as any;

            if (stateContent) {
                setContent(stateContent);
            } else if (title) {
                setContent(description ? `${title}\n\n${description}` : title);
            }

            const urls: string[] = [];
            if (Array.isArray(images)) {
                urls.push(...images.filter((img: any) => typeof img === "string" && img.trim().length > 0));
            }
            if (typeof mediaUrl === "string" && mediaUrl.trim() && !urls.includes(mediaUrl)) {
                urls.push(mediaUrl);
            }

            setExistingMediaUrls(urls);
            setMediaFiles([]);
            setActiveTab("create");
        }
    }, [location.state, setExistingMediaUrls, setMediaFiles]);

    const fetchPosts = useCallback(async (isBackground = false) => {
        if (isBackground && typeof document !== "undefined" && document.visibilityState !== "visible") {
            return;
        }

        try {
            const { data } = await api.get(API_PATHS.POSTS.GET_ALL);
            setPosts(data);
        } catch (error: any) {
            if (error?.response?.status === 401) {
                return;
            }
            if (!isBackground) {
                toast.error(error?.response?.data?.message || error.message || "Failed to fetch posts");
            }
        }
    }, []);

    useEffect(() => {
        let interval: ReturnType<typeof setInterval> | null = null;
        (async () => await fetchPosts(false))();

        interval = setInterval(async () => {
            if (!localStorage.getItem("token")) {
                if (interval) clearInterval(interval);
                return;
            }
            await fetchPosts(true);
        }, 20000);

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [fetchPosts]);

    const togglePostExpansion = (id: string) => {
        setExpandedPostIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const formatRelativeSchedule = (dateString: string) => {
        try {
            const target = new Date(dateString);
            const now = new Date();
            const diffMs = target.getTime() - now.getTime();

            if (diffMs <= 0) return "Due for publishing";

            const diffMins = Math.round(diffMs / 60000);
            if (diffMins < 60) return `in ${diffMins} min${diffMins !== 1 ? 's' : ''}`;

            const diffHours = Math.floor(diffMins / 60);
            const remainingMins = diffMins % 60;
            if (diffHours < 24) {
                return remainingMins > 0 ? `in ${diffHours}h ${remainingMins}m` : `in ${diffHours} hr${diffHours !== 1 ? 's' : ''}`;
            }

            const diffDays = Math.floor(diffHours / 24);
            return `in ${diffDays} day${diffDays !== 1 ? 's' : ''}`;
        } catch {
            return "";
        }
    };

    const handleDeletePost = async (postId: string) => {
        setDeletingId(postId);
        try {
            await api.delete(API_PATHS.POSTS.DELETE(postId));
            setPosts((prev) => prev.filter((p) => p._id !== postId));
            toast.success("Post deleted successfully");
            setDeleteConfirmPost(null);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error?.message || "Failed to delete post");
        } finally {
            setDeletingId(null);
        }
    };

    const connectedInstagramAccount = connectedAccounts.find((a) => a.platform === "instagram");
    const instagramBadge = getInstagramBadgeInfo(connectedInstagramAccount);
    const isInstagramViaFacebook = instagramBadge.isFacebookLogin;

    const handleViewAnalytics = async (postId: string) => {
        setLoadingAnalytics(true);
        setAnalyticsModalPost(postId);
        try {
            const { data } = await api.get(API_PATHS.POSTS.ANALYTICS(postId));
            setAnalyticsData(data?.data || data?.analytics || data);
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to fetch post analytics");
            setAnalyticsModalPost(null);
            setAnalyticsData(null);
        } finally {
            setLoadingAnalytics(false);
        }
    };

    const togglePlatform = (id: string) => {
        setSelectedPlatforms((prev) => {
            const isTurningOn = !prev.includes(id);
            const updated = isTurningOn ? [...prev, id] : prev.filter((p) => p !== id);
            handlePlatformToggleWarning(id, isTurningOn, totalImagesCount, hasVideo);
            return updated;
        });
    };

    const handleSchedule = async (e: React.FormEvent) => {
        e.preventDefault();

        const isFormValid = handleScheduleValidationToast({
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
        });

        if (!isFormValid) return;

        const scheduledFor = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString();
        const platformSpecificData = buildPlatformSpecificData(allPreviewMediaUrls.length > 0);

        const formData = new FormData();
        formData.append("content", content);
        formData.append("scheduledFor", scheduledFor);
        formData.append("status", "scheduled");
        formData.append("platforms", JSON.stringify(selectedPlatforms));

        if (firstComment.trim()) {
            formData.append("firstComment", firstComment.trim());
        }
        if (disableLinkPreview) {
            formData.append("disableLinkPreview", "true");
        }
        if (Object.keys(platformSpecificData).length > 0) {
            formData.append("platformSpecificData", JSON.stringify(platformSpecificData));
        }

        setLoading(true);
        try {
            const finalMediaUrls: string[] = [...existingMediaUrls];

            // Direct client-to-Cloudinary signed upload to eliminate Node.js buffer memory spikes
            if (mediaFiles.length > 0) {
                let directUploadSucceeded = false;
                try {
                    toast.loading(`Signing upload credentials for ${mediaFiles.length} file(s)...`, { id: "media-upload" });
                    const { data: signData } = await api.post(API_PATHS.POSTS.SIGNED_UPLOAD_URL);
                    const { signature, timestamp, apiKey, cloudName, folder } = signData;

                    for (let i = 0; i < mediaFiles.length; i++) {
                        const file = mediaFiles[i];
                        const isVideo = file.type.startsWith("video/");
                        const resourceType = isVideo ? "video" : "image";

                        toast.loading(`Uploading ${file.name} directly to Cloudinary (${i + 1}/${mediaFiles.length})...`, {
                            id: "media-upload",
                        });

                        const cloudFormData = new FormData();
                        cloudFormData.append("file", file);
                        cloudFormData.append("api_key", apiKey);
                        cloudFormData.append("timestamp", String(timestamp));
                        cloudFormData.append("signature", signature);
                        cloudFormData.append("folder", folder);

                        const cloudRes = await axios.post(
                            `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
                            cloudFormData,
                            {
                                headers: { "Content-Type": "multipart/form-data" },
                                onUploadProgress: (progressEvent) => {
                                    if (progressEvent.total) {
                                        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                                        toast.loading(`Uploading ${file.name} (${percent}%)...`, { id: "media-upload" });
                                    }
                                }
                            }
                        );

                        if (cloudRes.data?.secure_url) {
                            finalMediaUrls.push(cloudRes.data.secure_url);
                        }
                    }
                    directUploadSucceeded = true;
                    toast.success("Media uploaded directly to Cloudinary!", { id: "media-upload" });
                } catch (directErr: any) {
                    console.warn("Direct Cloudinary upload failed, falling back to server upload:", directErr);
                    toast.dismiss("media-upload");
                }

                if (!directUploadSucceeded) {
                    // Fallback to server-side multipart stream if direct client upload fails
                    mediaFiles.forEach((file) => {
                        formData.append("media", file);
                    });
                    if (existingMediaUrls.length > 0) {
                        formData.append("mediaUrls", JSON.stringify(existingMediaUrls));
                    }
                    await api.post(API_PATHS.POSTS.SCHEDULE, formData, {
                        headers: { "Content-Type": "multipart/form-data" },
                    });
                    toast.success("Post scheduled successfully!");
                    setContent("");
                    setScheduledDate("");
                    setScheduledTime("");
                    setSelectedPlatforms([]);
                    resetMedia();
                    resetPlatformOptions();
                    await fetchPosts();
                    return;
                }
            }

            // Direct upload succeeded or text-only: send clean JSON payload
            const postPayload: Record<string, any> = {
                content,
                scheduledFor,
                status: "scheduled",
                platforms: selectedPlatforms,
                mediaUrls: finalMediaUrls,
                platformSpecificData: Object.keys(platformSpecificData).length > 0 ? platformSpecificData : undefined,
                firstComment: firstComment.trim() || undefined,
                disableLinkPreview: disableLinkPreview || undefined,
            };

            await api.post(API_PATHS.POSTS.SCHEDULE, postPayload);
            toast.success("Post scheduled successfully!");
            setContent("");
            setScheduledDate("");
            setScheduledTime("");
            setSelectedPlatforms([]);
            resetMedia();
            resetPlatformOptions();
            fetchPosts();
        } catch (error: any) {
            toast.error(error?.response?.data?.message || error?.message || "Failed to schedule post");
        } finally {
            setLoading(false);
        }
    };

    const handleReEditFailedPost = (post: Post) => {
        setContent(post.content);
        if (Array.isArray(post.platforms)) setSelectedPlatforms(post.platforms);
        if (Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0) {
            setExistingMediaUrls(post.mediaUrls);
        } else if (post.mediaUrl) {
            setExistingMediaUrls([post.mediaUrl]);
        }
        setActiveTab("create");
        toast.success("Loaded failed post into Composer for editing");
    };

    const handleDuplicatePost = (post: Post) => {
        setContent(post.content);
        if (Array.isArray(post.platforms)) setSelectedPlatforms(post.platforms);
        if (Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0) {
            setExistingMediaUrls(post.mediaUrls);
        } else if (post.mediaUrl) {
            setExistingMediaUrls([post.mediaUrl]);
        }
        if (post.firstComment) {
            setFirstComment(post.firstComment);
        }
        setActiveTab("create");
        toast.success("Duplicated post into Composer as new draft!");
    };

    const handleReschedulePost = async (postId: string, newScheduledFor: string) => {
        try {
            await api.patch(API_PATHS.POSTS.RESCHEDULE(postId), {
                scheduledFor: newScheduledFor,
            });
            setPosts((prev) =>
                prev.map((p) => (p._id === postId ? { ...p, scheduledFor: newScheduledFor, status: "scheduled" } : p))
            );
            toast.success("Post rescheduled successfully!");
        } catch (err: any) {
            toast.error(err.response?.data?.message || "Failed to reschedule post");
        }
    };

    const handleCreateForDate = (dateStr: string) => {
        setScheduledDate(dateStr);
        if (!scheduledTime) {
            setScheduledTime("09:00");
        }
        setActiveTab("create");
        toast.info(`Drafting post for ${dateStr} at ${scheduledTime || "09:00"}`);
    };

    return (
        <div className="flex flex-col gap-6 w-full max-w-6xl mx-auto">
            {/* Header Portal for Toggle Buttons & Calendar Export */}
            <HeaderActionsPortal
                activeTab={activeTab}
                onTabChange={setActiveTab}
                postsCount={posts.length}
                onExportCalendar={() => exportPostsToICalendar(posts)}
            />

            {/* TAB 1: CREATE POST */}
            {activeTab === "create" && (
                <div className="w-full flex flex-col lg:flex-row items-start justify-center gap-6">
                    {/* Left Form Box */}
                    <SchedulerComposer
                        selectedPlatforms={selectedPlatforms}
                        onTogglePlatform={togglePlatform}
                        content={content}
                        onContentChange={setContent}
                        onMoveLinkToFirstComment={() => handleMoveLinkToFirstComment(content, setContent)}
                        allPreviewMediaUrls={allPreviewMediaUrls}
                        hasVideo={hasVideo}
                        activeMediaType={activeMediaType}
                        mediaFiles={mediaFiles}
                        existingMediaUrls={existingMediaUrls}
                        maxAllowedImages={maxAllowedImages}
                        mediaUploaderHint={mediaUploaderHint}
                        isDragging={isDragging}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, maxAllowedImages, isTwitterSelected)}
                        onRemoveFile={handleRemoveFile}
                        onRemoveExistingMedia={handleRemoveExistingMedia}
                        onAddFiles={(files) => handleAddFiles(files, maxAllowedImages, isTwitterSelected)}
                        onOpenMediaModal={() => setIsMediaModalOpen(true)}
                        scheduledDate={scheduledDate}
                        onScheduledDateChange={setScheduledDate}
                        scheduledTime={scheduledTime}
                        onScheduledTimeChange={setScheduledTime}
                        firstComment={firstComment}
                        onFirstCommentChange={setFirstComment}
                        isFirstCommentRequired={isFirstCommentRequired}
                        onFirstCommentRequiredChange={setIsFirstCommentRequired}
                        disableLinkPreview={disableLinkPreview}
                        onDisableLinkPreviewChange={setDisableLinkPreview}
                        isLinkedinCollapsed={isLinkedinCollapsed}
                        onToggleLinkedinCollapse={() => setIsLinkedinCollapsed((prev) => !prev)}
                        facebookContentType={facebookContentType}
                        onFacebookContentTypeChange={setFacebookContentType}
                        facebookTitle={facebookTitle}
                        onFacebookTitleChange={setFacebookTitle}
                        facebookDraft={facebookDraft}
                        onFacebookDraftChange={setFacebookDraft}
                        facebookTextPreset={facebookTextPreset}
                        onFacebookTextPresetChange={setFacebookTextPreset}
                        facebookGeoCountries={facebookGeoCountries}
                        onFacebookGeoCountriesChange={setFacebookGeoCountries}
                        isFacebookCollapsed={isFacebookCollapsed}
                        onToggleFacebookCollapse={() => setIsFacebookCollapsed((prev) => !prev)}
                        instagramContentType={instagramContentType}
                        onInstagramContentTypeChange={setInstagramContentType}
                        instagramShareToFeed={instagramShareToFeed}
                        onInstagramShareToFeedChange={setInstagramShareToFeed}
                        instagramAudioConfig={instagramAudioConfig}
                        onInstagramAudioConfigChange={setInstagramAudioConfig}
                        onOpenAudioModal={() => setIsAudioModalOpen(true)}
                        instagramMuteAudio={instagramMuteAudio}
                        onInstagramMuteAudioChange={setInstagramMuteAudio}
                        instagramTrial={instagramTrial}
                        onInstagramTrialChange={setInstagramTrial}
                        instagramTrialGraduation={instagramTrialGraduation}
                        onInstagramTrialGraduationChange={setInstagramTrialGraduation}
                        instagramThumbnail={instagramThumbnail}
                        onInstagramThumbnailChange={setInstagramThumbnail}
                        instagramThumbOffset={instagramThumbOffset}
                        onInstagramThumbOffsetChange={setInstagramThumbOffset}
                        instagramCollaborators={instagramCollaborators}
                        onInstagramCollaboratorsChange={setInstagramCollaborators}
                        instagramLocationId={instagramLocationId}
                        onInstagramLocationIdChange={setInstagramLocationId}
                        instagramPaidPartnership={instagramPaidPartnership}
                        onInstagramPaidPartnershipChange={setInstagramPaidPartnership}
                        instagramSponsors={instagramSponsors}
                        onInstagramSponsorsChange={setInstagramSponsors}
                        instagramCommentsEnabled={instagramCommentsEnabled}
                        onInstagramCommentsEnabledChange={setInstagramCommentsEnabled}
                        isInstagramViaFacebook={isInstagramViaFacebook}
                        isInstagramCollapsed={isInstagramCollapsed}
                        onToggleInstagramCollapse={() => setIsInstagramCollapsed((prev) => !prev)}
                        youtubeTitle={youtubeTitle}
                        onYoutubeTitleChange={setYoutubeTitle}
                        youtubeVisibility={youtubeVisibility}
                        onYoutubeVisibilityChange={setYoutubeVisibility}
                        youtubeCategoryId={youtubeCategoryId}
                        onYoutubeCategoryIdChange={setYoutubeCategoryId}
                        youtubeMadeForKids={youtubeMadeForKids}
                        onYoutubeMadeForKidsChange={setYoutubeMadeForKids}
                        youtubeContainsSyntheticMedia={youtubeContainsSyntheticMedia}
                        onYoutubeContainsSyntheticMediaChange={setYoutubeContainsSyntheticMedia}
                        youtubePlaylistId={youtubePlaylistId}
                        onYoutubePlaylistIdChange={setYoutubePlaylistId}
                        youtubePlaylists={youtubePlaylists}
                        isLoadingPlaylists={loadingPlaylists}
                        onRefreshPlaylists={fetchYoutubePlaylists}
                        youtubeFirstComment={youtubeFirstComment}
                        onYoutubeFirstCommentChange={setYoutubeFirstComment}
                        youtubeCustomThumbnail={youtubeCustomThumbnail}
                        onYoutubeCustomThumbnailChange={setYoutubeCustomThumbnail}
                        youtubeIsShort={youtubeIsShort}
                        isYoutubeCollapsed={isYoutubeCollapsed}
                        onToggleYoutubeCollapse={() => setIsYoutubeCollapsed((prev) => !prev)}
                        onSubmit={handleSchedule}
                        loading={loading}
                    />

                    {/* Right Column: Unified Live Social Media Post Preview with Navigation (< >) */}
                    {selectedPlatforms.length > 0 && (
                        <SchedulerLivePreview
                            selectedPlatforms={selectedPlatforms}
                            activePreviewIndex={activePreviewIndex}
                            onPrevPreview={handlePrevPreview}
                            onNextPreview={handleNextPreview}
                            onSelectPreviewIndex={setActivePreviewIndex}
                            content={content}
                            previewMediaUrl={previewMediaUrl}
                            allPreviewMediaUrls={allPreviewMediaUrls}
                            activeMediaType={activeMediaType}
                            user={user}
                            firstComment={firstComment}
                            disableLinkPreview={disableLinkPreview}
                            onOpenMediaModal={() => setIsMediaModalOpen(true)}
                            facebookContentType={facebookContentType}
                            facebookTitle={facebookTitle}
                            facebookDraft={facebookDraft}
                            facebookTextPreset={facebookTextPreset}
                            instagramContentType={instagramContentType}
                            instagramCollaborators={instagramCollaborators}
                            instagramLocationId={instagramLocationId}
                            instagramPaidPartnership={instagramPaidPartnership}
                            instagramSponsors={instagramSponsors}
                            instagramAudioConfig={instagramAudioConfig}
                            instagramMuteAudio={instagramMuteAudio}
                            instagramTrial={instagramTrial}
                            instagramCommentsEnabled={instagramCommentsEnabled}
                            youtubeTitle={youtubeTitle}
                            youtubeVisibility={youtubeVisibility}
                            youtubeIsShort={youtubeIsShort}
                            youtubeFirstComment={youtubeFirstComment}
                            youtubeCustomThumbnail={youtubeCustomThumbnail}
                            youtubeMadeForKids={youtubeMadeForKids}
                            youtubeContainsSyntheticMedia={youtubeContainsSyntheticMedia}
                        />
                    )}
                </div>
            )}

            {/* TAB 2: POST HISTORY */}
            {activeTab === "history" && (
                <PostHistoryTab
                    posts={posts}
                    expandedPostIds={expandedPostIds}
                    onToggleExpand={togglePostExpansion}
                    onPreviewMedia={setPreviewModalMedia}
                    onDeleteUpcoming={setDeleteConfirmPost}
                    deletingId={deletingId}
                    onViewAnalytics={handleViewAnalytics}
                    onReEdit={handleReEditFailedPost}
                    onDuplicate={handleDuplicatePost}
                    onEditYoutubeDescription={(post) => setEditingYoutubePost(post)}
                    formatRelativeSchedule={formatRelativeSchedule}
                    onCreatePostClick={() => setActiveTab("create")}
                />
            )}

            {/* TAB 3: CALENDAR VIEW */}
            {activeTab === "calendar" && (
                <PostCalendarView
                    posts={posts}
                    onReschedulePost={handleReschedulePost}
                    onCreateForDate={handleCreateForDate}
                    onPreviewMedia={setPreviewModalMedia}
                />
            )}

            {/* DELETE CONFIRMATION MODAL (FOR UPCOMING / SCHEDULED POSTS ONLY) */}
            <DeleteConfirmModal
                post={deleteConfirmPost}
                deletingId={deletingId}
                onClose={() => setDeleteConfirmPost(null)}
                onConfirm={handleDeletePost}
            />

            {/* MEDIA LIGHTBOX PREVIEW MODAL */}
            <MediaLightboxModal
                media={previewModalMedia}
                onClose={() => setPreviewModalMedia(null)}
            />

            {/* Media Manager Gallery Modal Popup with Blur Background & Close Cross */}
            <MediaManagerModal
                isOpen={isMediaModalOpen}
                onClose={() => setIsMediaModalOpen(false)}
                mediaFiles={mediaFiles}
                mediaFileUrls={mediaFileUrls}
                existingMediaUrls={existingMediaUrls}
                onRemoveFile={handleRemoveFile}
                onRemoveExistingUrl={handleRemoveExistingMedia}
                onReorderFiles={handleReorderFiles}
                onReorderExistingUrls={handleReorderExistingUrls}
                onAddFiles={(files) => handleAddFiles(files, maxAllowedImages, isTwitterSelected)}
                maxAllowed={maxAllowedImages}
                platformName={getActivePlatformDisplayName(
                    isTwitterSelected,
                    isFacebookSelected,
                    isInstagramSelected,
                    isLinkedInSelected,
                    isYouTubeSelected
                )}
                onClearAll={handleClearAllMedia}
            />

            {/* Instagram Catalog Audio Modal */}
            <InstagramAudioModal
                isOpen={isAudioModalOpen}
                onClose={() => setIsAudioModalOpen(false)}
                onSelectAudio={(config) => setInstagramAudioConfig(config)}
                currentAudioConfig={instagramAudioConfig}
                accountId={connectedInstagramAccount?._id}
            />

            {/* Post Analytics Modal */}
            <PostAnalyticsModal
                postId={analyticsModalPost}
                analyticsData={analyticsData}
                loading={loadingAnalytics}
                onClose={() => {
                    setAnalyticsModalPost(null);
                    setAnalyticsData(null);
                }}
            />

            {/* YouTube Description Edit Modal */}
            <EditYoutubeDescriptionModal
                isOpen={Boolean(editingYoutubePost)}
                post={editingYoutubePost}
                onClose={() => setEditingYoutubePost(null)}
                onSuccess={(updatedPostId, newContent) => {
                    setPosts((prev) =>
                        prev.map((p) => (p._id === updatedPostId ? { ...p, content: newContent } : p))
                    );
                    setEditingYoutubePost(null);
                }}
            />
        </div>
    );
};

export default Scheduler;
