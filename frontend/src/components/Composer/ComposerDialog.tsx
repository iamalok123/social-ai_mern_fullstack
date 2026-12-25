import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { toast } from "sonner";
import { api, API_PATHS, errorMessage } from "../../api/axios";
import { useAppData } from "../../context/AppDataContext";
import { useAuth } from "../../context/AuthContext";
import type { ComposerStart } from "../../context/ComposerContext";
import { usePlatformOptions, useSchedulerMedia, useSchedulerValidation } from "../../hooks";
import { getInstagramBadgeInfo } from "../../utils/accountUtils";
import { isTooLong, textFor } from "../../utils/networkRules";
import { dayKey, mediaOf, nextFreeSlot, tagsOf, timeKey } from "../../utils/postUtils";
import { getActivePlatformDisplayName } from "../../utils/schedulerUtils";
import { uploadError, uploadMedia } from "../../utils/uploadMedia";
import InstagramAudioModal from "../Media/InstagramAudioModal";
import MediaManagerModal from "../Media/MediaManagerModal";
import MediaUploader from "../Scheduler/composer/MediaUploader";
import PlatformOptionsContainer from "../Scheduler/platforms/PlatformOptionsContainer";
import SchedulerLivePreview from "../Scheduler/preview/SchedulerLivePreview";
import Button from "../ui/Button";
import Dialog from "../ui/Dialog";
import { networkName } from "../ui/NetworkIcon";
import CaptionEditor, { SHARED } from "./CaptionEditor";
import ChannelPicker from "./ChannelPicker";
import TagInput from "./TagInput";
import TimeMenu, { describeTime } from "./TimeMenu";

const LAST_CHANNELS = "social_ai_last_channels";

const lastChannels = (): string[] => {
    try {
        const saved = JSON.parse(localStorage.getItem(LAST_CHANNELS) ?? "[]");
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
};

const ownVersions = (data: Record<string, any> = {}): Record<string, string> =>
    Object.fromEntries(Object.entries(data).filter(([, value]) => value?.customContent).map(([id, value]) => [id, value.customContent]));

export default function ComposerDialog({ start, onClose }: { start: ComposerStart; onClose: () => void }) {
    const { user } = useAuth();
    const { posts, accounts, times, replacePost, refreshPosts } = useAppData();
    const source = start.post ?? start.copyOf;
    const connected = accounts.filter((account) => account.status === "connected").map((account) => account.platform as string);

    const [texts, setTexts] = useState(() => ({
        content: source?.content ?? start.content ?? "",
        versions: source ? ownVersions(source.platformSpecificData) : start.versions ?? {},
    }));
    const [platforms, setPlatforms] = useState<string[]>(() => {
        if (source) return source.platforms;
        if (start.platforms?.length) return start.platforms;
        const last = lastChannels().filter((id) => connected.includes(id));
        return last.length > 0 ? last : connected.slice(0, 1);
    });
    const [tags, setTags] = useState<string[]>(source?.tags ?? start.tags ?? []);
    const suggestion = useMemo(() => nextFreeSlot(posts, times), [posts, times]);
    const [date, setDate] = useState<Date | null>(() => {
        if (start.date) return start.date;
        const saved = start.post?.scheduledFor ? new Date(start.post.scheduledFor) : null;
        return saved && saved > new Date() ? saved : suggestion;
    });
    const [openedWith] = useState(date ? date.getTime() : null);
    const [active, setActive] = useState(SHARED);
    const [previewIndex, setPreviewIndex] = useState(0);
    const [showPreview, setShowPreview] = useState(false);
    const [hashtagsOpen, setHashtagsOpen] = useState(false);
    const [saving, setSaving] = useState<"draft" | "scheduled" | null>(null);
    const [progress, setProgress] = useState<number | null>(null);
    const [asking, setAsking] = useState(false);

    const media = useSchedulerMedia();
    const { mediaFiles, existingMediaUrls, allPreviewMediaUrls, hasVideo, setExistingMediaUrls, setMediaFiles } = media;
    const rules = useSchedulerValidation({ selectedPlatforms: platforms });
    const options = usePlatformOptions({ mediaFiles, existingMediaUrls, selectedPlatforms: platforms, connectedAccounts: accounts });
    const { loadPlatformOptions } = options;

    useEffect(() => {
        setExistingMediaUrls(source ? mediaOf(source) : start.mediaUrls ?? []);
        if (source) loadPlatformOptions(source);
    }, [source, start.mediaUrls, setExistingMediaUrls, loadPlatformOptions]);

    const activeTab = platforms.includes(active) ? active : SHARED;
    const shownPreview = previewIndex < platforms.length ? previewIndex : 0;
    const instagramAccount = accounts.find((account) => account.platform === "instagram");
    const { content, versions } = texts;
    const isEmpty = !content.trim() && !Object.values(versions).some((text) => text.trim()) && allPreviewMediaUrls.length === 0;

    const changed = isEmpty ? false
        : !start.post
            || content !== start.post.content
            || mediaFiles.length > 0
            || existingMediaUrls.join() !== mediaOf(start.post).join()
            || platforms.join() !== start.post.platforms.join()
            || tags.join() !== (start.post.tags ?? []).join()
            || (date ? date.getTime() : null) !== openedWith
            || JSON.stringify(versions) !== JSON.stringify(ownVersions(start.post.platformSpecificData));

    const togglePlatform = (id: string) => {
        const turningOn = !platforms.includes(id);
        rules.handlePlatformToggleWarning(id, turningOn, media.totalImagesCount, hasVideo);
        setPlatforms(turningOn ? [...platforms, id] : platforms.filter((item) => item !== id));
    };

    const selectText = (id: string) => {
        setActive(id);
        if (id !== SHARED) setPreviewIndex(platforms.indexOf(id));
    };

    const problem = (when: Date): string | null => {
        const missing = platforms.filter((id) => !connected.includes(id));
        if (missing.length > 0) return `Connect ${missing.map(networkName).join(" and ")} first, or save this as a draft.`;
        const tooLong = platforms.filter((id) => isTooLong(id, textFor(id, content, versions)));
        if (tooLong.length > 0) return `The text is too long for ${tooLong.map(networkName).join(" and ")}. Shorten it, or write a version for that channel.`;
        if (date && when.getTime() < Date.now() - 60_000) return "This time has passed. Choose a later one.";
        return rules.validateScheduleForm({
            selectedPlatforms: platforms,
            scheduledDate: dayKey(when),
            scheduledTime: timeKey(when),
            content,
            versions,
            connectedAccounts: accounts,
            firstComment: options.firstComment,
            isFirstCommentRequired: options.isFirstCommentRequired,
            mediaFiles,
            existingMediaUrls,
            hasVideo,
            facebookContentType: options.facebookContentType,
            instagramContentType: options.instagramContentType,
            youtubeTitle: options.youtubeTitle,
            youtubeFirstComment: options.youtubeFirstComment,
        }).error ?? null;
    };

    const save = async (status: "draft" | "scheduled") => {
        const when = date ?? new Date();
        const error = status === "draft" ? (isEmpty ? "Add some text or media first." : null) : problem(when);
        if (error) {
            toast.error(error);
            return;
        }

        setSaving(status);
        let mediaUrls = existingMediaUrls;
        try {
            if (mediaFiles.length > 0) {
                setProgress(0);
                const uploaded = await uploadMedia(mediaFiles, setProgress);
                // Same order as in the preview. Kept, so that a second try does not upload again.
                mediaUrls = [...uploaded, ...existingMediaUrls];
                setExistingMediaUrls(mediaUrls);
                setMediaFiles([]);
            }
        } catch (uploadFailure) {
            toast.error(uploadError(uploadFailure));
            setSaving(null);
            return;
        } finally {
            setProgress(null);
        }

        const platformSpecificData = options.buildPlatformSpecificData(mediaUrls.length > 0);
        for (const id of platforms) {
            if (versions[id]?.trim() && versions[id] !== content) {
                platformSpecificData[id] = { ...platformSpecificData[id], customContent: versions[id] };
            }
        }
        const body = {
            content,
            status,
            scheduledFor: status === "draft" && !date ? undefined : when.toISOString(),
            platforms,
            mediaUrls,
            platformSpecificData,
            firstComment: options.firstComment.trim() || undefined,
            disableLinkPreview: options.disableLinkPreview || undefined,
            tags,
        };
        try {
            const { data } = start.post
                ? await api.put(API_PATHS.POSTS.UPDATE(start.post._id), body)
                : await api.post(API_PATHS.POSTS.SCHEDULE, body);
            if (data?._id) replacePost(data);
            void refreshPosts();
            localStorage.setItem(LAST_CHANNELS, JSON.stringify(platforms));
            toast.success(status === "draft" ? "Draft saved." : date ? `Scheduled for ${describeTime(when)}.` : "On its way to your channels.");
            onClose();
        } catch (saveFailure) {
            toast.error(errorMessage(saveFailure, "The post could not be saved. Please try again."));
            setSaving(null);
        }
    };

    const requestClose = () => {
        // Windows that open on top of the composer close first
        if (hashtagsOpen) setHashtagsOpen(false);
        else if (media.isMediaModalOpen) media.setIsMediaModalOpen(false);
        else if (options.isAudioModalOpen) options.setIsAudioModalOpen(false);
        else if (saving) return;
        else if (changed) setAsking(true);
        else onClose();
    };

    return (
        <>
            <Dialog
                tall
                width={platforms.length > 0 ? "max-w-6xl" : "max-w-3xl"}
                title={start.post ? (start.post.status === "draft" ? "Edit draft" : "Edit post") : "Create post"}
                onClose={requestClose}
                headerActions={platforms.length > 0 && (
                    <button type="button" aria-pressed={showPreview} onClick={() => setShowPreview(!showPreview)} className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:bg-ink/8 lg:hidden">
                        <Eye className="size-4" aria-hidden="true" />{showPreview ? "Edit" : "Preview"}
                    </button>
                )}
                footer={
                    <>
                        <Button variant="ghost" loading={saving === "draft"} disabled={Boolean(saving)} onClick={() => save("draft")}>Save draft</Button>
                        {progress !== null && (
                            <div className="order-last flex w-full items-center gap-3 sm:order-none sm:w-52" role="progressbar" aria-label="Uploading media" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${progress}%` }} /></div>
                                <span className="text-sm font-semibold tabular-nums">{progress}%</span>
                            </div>
                        )}
                        <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5">
                            <TimeMenu date={date} suggestion={suggestion} fromResults={times?.source === "results"} onChange={setDate} />
                            <Button variant="primary" loading={saving === "scheduled"} disabled={Boolean(saving)} onClick={() => save("scheduled")}>{date ? "Schedule" : "Post now"}</Button>
                        </div>
                    </>
                }
            >
                <div className="flex min-h-0 flex-1">
                    <div className={`min-w-0 flex-1 space-y-5 overflow-y-auto p-5 ${showPreview ? "hidden lg:block" : ""}`}>
                        <ChannelPicker selected={platforms} accounts={accounts} onToggle={togglePlatform} />
                        <CaptionEditor
                            texts={texts}
                            onChange={setTexts}
                            platforms={platforms}
                            active={activeTab}
                            onActiveChange={selectText}
                            firstComment={options.firstComment}
                            onMoveLinkToFirstComment={() => options.handleMoveLinkToFirstComment(content, (next) => setTexts({ content: next, versions }))}
                            hashtagsOpen={hashtagsOpen}
                            onHashtagsOpenChange={setHashtagsOpen}
                        />
                        <MediaUploader
                            allPreviewMediaUrls={allPreviewMediaUrls}
                            hasVideo={hasVideo}
                            mediaFiles={mediaFiles}
                            existingMediaUrls={existingMediaUrls}
                            maxAllowedImages={rules.maxAllowedImages}
                            mediaUploaderHint={rules.mediaUploaderHint}
                            isDragging={media.isDragging}
                            onDragOver={media.handleDragOver}
                            onDragLeave={media.handleDragLeave}
                            onDrop={(event) => media.handleDrop(event, rules.maxAllowedImages, rules.isTwitterSelected)}
                            onRemoveFile={media.handleRemoveFile}
                            onRemoveExistingMedia={media.handleRemoveExistingMedia}
                            onAddFiles={(files) => media.handleAddFiles(files, rules.maxAllowedImages, rules.isTwitterSelected)}
                            onOpenMediaModal={() => media.setIsMediaModalOpen(true)}
                        />
                        <PlatformOptionsContainer
                            selectedPlatforms={platforms}
                            firstComment={options.firstComment}
                            onFirstCommentChange={options.setFirstComment}
                            isFirstCommentRequired={options.isFirstCommentRequired}
                            onFirstCommentRequiredChange={options.setIsFirstCommentRequired}
                            disableLinkPreview={options.disableLinkPreview}
                            onDisableLinkPreviewChange={options.setDisableLinkPreview}
                            isLinkedinCollapsed={options.isLinkedinCollapsed}
                            onToggleLinkedinCollapse={() => options.setIsLinkedinCollapsed((value) => !value)}
                            facebookContentType={options.facebookContentType}
                            onFacebookContentTypeChange={options.setFacebookContentType}
                            facebookTitle={options.facebookTitle}
                            onFacebookTitleChange={options.setFacebookTitle}
                            facebookDraft={options.facebookDraft}
                            onFacebookDraftChange={options.setFacebookDraft}
                            facebookTextPreset={options.facebookTextPreset}
                            onFacebookTextPresetChange={options.setFacebookTextPreset}
                            facebookGeoCountries={options.facebookGeoCountries}
                            onFacebookGeoCountriesChange={options.setFacebookGeoCountries}
                            hasMedia={allPreviewMediaUrls.length > 0}
                            isFacebookCollapsed={options.isFacebookCollapsed}
                            onToggleFacebookCollapse={() => options.setIsFacebookCollapsed((value) => !value)}
                            instagramContentType={options.instagramContentType}
                            onInstagramContentTypeChange={options.setInstagramContentType}
                            instagramShareToFeed={options.instagramShareToFeed}
                            onInstagramShareToFeedChange={options.setInstagramShareToFeed}
                            instagramAudioConfig={options.instagramAudioConfig}
                            onInstagramAudioConfigChange={options.setInstagramAudioConfig}
                            onOpenAudioModal={() => options.setIsAudioModalOpen(true)}
                            instagramMuteAudio={options.instagramMuteAudio}
                            onInstagramMuteAudioChange={options.setInstagramMuteAudio}
                            instagramTrial={options.instagramTrial}
                            onInstagramTrialChange={options.setInstagramTrial}
                            instagramTrialGraduation={options.instagramTrialGraduation}
                            onInstagramTrialGraduationChange={options.setInstagramTrialGraduation}
                            instagramThumbnail={options.instagramThumbnail}
                            onInstagramThumbnailChange={options.setInstagramThumbnail}
                            instagramThumbOffset={options.instagramThumbOffset}
                            onInstagramThumbOffsetChange={options.setInstagramThumbOffset}
                            instagramCollaborators={options.instagramCollaborators}
                            onInstagramCollaboratorsChange={options.setInstagramCollaborators}
                            instagramLocationId={options.instagramLocationId}
                            onInstagramLocationIdChange={options.setInstagramLocationId}
                            instagramPaidPartnership={options.instagramPaidPartnership}
                            onInstagramPaidPartnershipChange={options.setInstagramPaidPartnership}
                            instagramSponsors={options.instagramSponsors}
                            onInstagramSponsorsChange={options.setInstagramSponsors}
                            instagramCommentsEnabled={options.instagramCommentsEnabled}
                            onInstagramCommentsEnabledChange={options.setInstagramCommentsEnabled}
                            isInstagramViaFacebook={getInstagramBadgeInfo(instagramAccount).isFacebookLogin}
                            isInstagramCollapsed={options.isInstagramCollapsed}
                            onToggleInstagramCollapse={() => options.setIsInstagramCollapsed((value) => !value)}
                            youtubeTitle={options.youtubeTitle}
                            onYoutubeTitleChange={options.setYoutubeTitle}
                            youtubeVisibility={options.youtubeVisibility}
                            onYoutubeVisibilityChange={options.setYoutubeVisibility}
                            youtubeCategoryId={options.youtubeCategoryId}
                            onYoutubeCategoryIdChange={options.setYoutubeCategoryId}
                            youtubeMadeForKids={options.youtubeMadeForKids}
                            onYoutubeMadeForKidsChange={options.setYoutubeMadeForKids}
                            youtubeContainsSyntheticMedia={options.youtubeContainsSyntheticMedia}
                            onYoutubeContainsSyntheticMediaChange={options.setYoutubeContainsSyntheticMedia}
                            youtubePlaylistId={options.youtubePlaylistId}
                            onYoutubePlaylistIdChange={options.setYoutubePlaylistId}
                            youtubePlaylists={options.youtubePlaylists}
                            isLoadingPlaylists={options.loadingPlaylists}
                            onRefreshPlaylists={options.fetchYoutubePlaylists}
                            youtubeFirstComment={options.youtubeFirstComment}
                            onYoutubeFirstCommentChange={options.setYoutubeFirstComment}
                            youtubeCustomThumbnail={options.youtubeCustomThumbnail}
                            onYoutubeCustomThumbnailChange={options.setYoutubeCustomThumbnail}
                            youtubeIsShort={options.youtubeIsShort}
                            hasVideo={hasVideo}
                            isYoutubeCollapsed={options.isYoutubeCollapsed}
                            onToggleYoutubeCollapse={() => options.setIsYoutubeCollapsed((value) => !value)}
                        />
                        <TagInput tags={tags} known={tagsOf(posts)} onChange={setTags} />
                    </div>

                    {platforms.length > 0 && (
                        <div className={`overflow-y-auto border-line bg-canvas p-5 lg:block lg:w-[27rem] lg:border-l ${showPreview ? "w-full" : "hidden"}`}>
                            <SchedulerLivePreview
                                selectedPlatforms={platforms}
                                activePreviewIndex={shownPreview}
                                onPrevPreview={() => setPreviewIndex((shownPreview + platforms.length - 1) % platforms.length)}
                                onNextPreview={() => setPreviewIndex((shownPreview + 1) % platforms.length)}
                                onSelectPreviewIndex={setPreviewIndex}
                                content={textFor(platforms[shownPreview], content, versions)}
                                previewMediaUrl={media.previewMediaUrl}
                                allPreviewMediaUrls={allPreviewMediaUrls}
                                activeMediaType={media.activeMediaType}
                                user={user}
                                firstComment={options.firstComment}
                                disableLinkPreview={options.disableLinkPreview}
                                onOpenMediaModal={() => media.setIsMediaModalOpen(true)}
                                facebookContentType={options.facebookContentType}
                                facebookTitle={options.facebookTitle}
                                facebookDraft={options.facebookDraft}
                                facebookTextPreset={options.facebookTextPreset}
                                instagramContentType={options.instagramContentType}
                                instagramCollaborators={options.instagramCollaborators}
                                instagramLocationId={options.instagramLocationId}
                                instagramPaidPartnership={options.instagramPaidPartnership}
                                instagramSponsors={options.instagramSponsors}
                                instagramAudioConfig={options.instagramAudioConfig}
                                instagramMuteAudio={options.instagramMuteAudio}
                                instagramTrial={options.instagramTrial}
                                instagramCommentsEnabled={options.instagramCommentsEnabled}
                                youtubeTitle={options.youtubeTitle}
                                youtubeVisibility={options.youtubeVisibility}
                                youtubeIsShort={options.youtubeIsShort}
                                youtubeFirstComment={options.youtubeFirstComment}
                                youtubeCustomThumbnail={options.youtubeCustomThumbnail}
                                youtubeMadeForKids={options.youtubeMadeForKids}
                                youtubeContainsSyntheticMedia={options.youtubeContainsSyntheticMedia}
                            />
                        </div>
                    )}
                </div>

                <MediaManagerModal
                    isOpen={media.isMediaModalOpen}
                    onClose={() => media.setIsMediaModalOpen(false)}
                    mediaFiles={mediaFiles}
                    mediaFileUrls={media.mediaFileUrls}
                    existingMediaUrls={existingMediaUrls}
                    onRemoveFile={media.handleRemoveFile}
                    onRemoveExistingUrl={media.handleRemoveExistingMedia}
                    onReorderFiles={media.handleReorderFiles}
                    onReorderExistingUrls={media.handleReorderExistingUrls}
                    onAddFiles={(files) => media.handleAddFiles(files, rules.maxAllowedImages, rules.isTwitterSelected)}
                    maxAllowed={rules.maxAllowedImages}
                    platformName={getActivePlatformDisplayName(rules.isTwitterSelected, rules.isFacebookSelected, rules.isInstagramSelected, rules.isLinkedInSelected, rules.isYouTubeSelected)}
                    onClearAll={media.handleClearAllMedia}
                />
                <InstagramAudioModal
                    isOpen={options.isAudioModalOpen}
                    onClose={() => options.setIsAudioModalOpen(false)}
                    onSelectAudio={options.setInstagramAudioConfig}
                    currentAudioConfig={options.instagramAudioConfig}
                    accountId={instagramAccount?._id}
                />
            </Dialog>

            {asking && (
                <Dialog
                    title={start.post ? "Leave without saving?" : "Keep this post?"}
                    width="max-w-md"
                    onClose={() => setAsking(false)}
                    footer={
                        <>
                            <Button variant="ghost" className="text-accent" onClick={onClose}>{start.post ? "Drop changes" : "Delete it"}</Button>
                            {start.post && start.post.status !== "draft"
                                ? <Button variant="primary" onClick={() => setAsking(false)}>Keep editing</Button>
                                : <Button variant="primary" onClick={() => { setAsking(false); void save("draft"); }}>Save draft</Button>}
                        </>
                    }
                >
                    <p className="p-5 text-[15px] text-muted">{start.post ? "Your changes are not saved yet." : "You can save it as a draft and finish it later."}</p>
                </Dialog>
            )}
        </>
    );
}
