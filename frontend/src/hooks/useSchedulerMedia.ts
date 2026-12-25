import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { sortBySize } from "../utils/mediaLimits";

export interface UseSchedulerMediaReturn {
    existingMediaUrls: string[];
    mediaFiles: File[];
    mediaFileUrls: string[];
    isDragging: boolean;
    isMediaModalOpen: boolean;
    previewModalMedia: { url: string; type: "image" | "video" } | null;
    allPreviewMediaUrls: string[];
    hasVideo: boolean;
    activeMediaType: "image" | "video" | null;
    previewMediaUrl: string | null;
    totalImagesCount: number;
    totalMediaCount: number;
    setExistingMediaUrls: React.Dispatch<React.SetStateAction<string[]>>;
    setMediaFiles: React.Dispatch<React.SetStateAction<File[]>>;
    setIsDragging: React.Dispatch<React.SetStateAction<boolean>>;
    setIsMediaModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
    setPreviewModalMedia: React.Dispatch<React.SetStateAction<{ url: string; type: "image" | "video" } | null>>;
    handleAddFiles: (newFiles: FileList | File[], maxAllowedImages: number, isTwitterSelected: boolean) => void;
    handleRemoveFile: (index: number) => void;
    handleRemoveExistingMedia: (index: number) => void;
    handleReorderFiles: (fromIndex: number, toIndex: number) => void;
    handleReorderExistingUrls: (fromIndex: number, toIndex: number) => void;
    handleClearAllMedia: () => void;
    handleDragOver: (e: React.DragEvent) => void;
    handleDragLeave: (e: React.DragEvent) => void;
    handleDrop: (e: React.DragEvent, maxAllowedImages: number, isTwitterSelected: boolean) => void;
    resetMedia: () => void;
}

export const useSchedulerMedia = (): UseSchedulerMediaReturn => {
    // Attached image/video URLs from Idea card or URL input
    const [existingMediaUrls, setExistingMediaUrls] = useState<string[]>([]);
    // Newly uploaded File objects (up to 4 images on Twitter or 10-20 on other platforms, or 1 video)
    const [mediaFiles, setMediaFiles] = useState<File[]>([]);
    const [mediaFileUrls, setMediaFileUrls] = useState<string[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
    const [previewModalMedia, setPreviewModalMedia] = useState<{ url: string; type: "image" | "video" } | null>(null);

    // Manage blob object URLs lifecycle cleanly to avoid memory leaks
    useEffect(() => {
        if (mediaFiles.length === 0) {
            setMediaFileUrls([]);
            return;
        }
        const urls = mediaFiles.map((f) => URL.createObjectURL(f));
        setMediaFileUrls(urls);
        return () => {
            urls.forEach((u) => URL.revokeObjectURL(u));
        };
    }, [mediaFiles]);

    // Aggregate preview media URLs (all uploaded blobs + existing URLs)
    const allPreviewMediaUrls = [
        ...mediaFileUrls,
        ...existingMediaUrls,
    ];

    const hasVideo = mediaFiles.some((f) => f.type.startsWith("video/")) ||
        existingMediaUrls.some((u) => /\.(mp4|webm|mov|mkv|ogg)$/i.test(u) || u.includes("/video/upload/"));

    const activeMediaType: "image" | "video" | null = allPreviewMediaUrls.length === 0
        ? null
        : (hasVideo ? "video" : "image");

    const previewMediaUrl = allPreviewMediaUrls.length > 0 ? allPreviewMediaUrls[0] : null;

    const totalImagesCount = (hasVideo ? 0 : mediaFiles.length) +
        existingMediaUrls.filter((u) => !(/\.(mp4|webm|mov|mkv|ogg)$/i.test(u) || u.includes("/video/upload/"))).length;

    const totalMediaCount = mediaFiles.length + existingMediaUrls.length;

    const handleClearAllMedia = useCallback(() => {
        setMediaFiles([]);
        setExistingMediaUrls([]);
    }, []);

    const handleRemoveFile = useCallback((index: number) => {
        setMediaFiles((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const handleRemoveExistingMedia = useCallback((index: number) => {
        setExistingMediaUrls((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const handleReorderFiles = useCallback((fromIndex: number, toIndex: number) => {
        setMediaFiles((prev) => {
            if (fromIndex < 0 || fromIndex >= prev.length || toIndex < 0 || toIndex >= prev.length) return prev;
            const updated = [...prev];
            const [moved] = updated.splice(fromIndex, 1);
            updated.splice(toIndex, 0, moved);
            return updated;
        });
    }, []);

    const handleReorderExistingUrls = useCallback((fromIndex: number, toIndex: number) => {
        setExistingMediaUrls((prev) => {
            if (fromIndex < 0 || fromIndex >= prev.length || toIndex < 0 || toIndex >= prev.length) return prev;
            const updated = [...prev];
            const [moved] = updated.splice(fromIndex, 1);
            updated.splice(toIndex, 0, moved);
            return updated;
        });
    }, []);

    const handleAddFiles = useCallback((newFiles: FileList | File[], maxAllowedImages: number, isTwitterSelected: boolean) => {
        const fileArray = Array.from(newFiles);
        const mediaOnly = fileArray.filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));

        if (mediaOnly.length === 0) {
            toast.error("Please select valid image or video files.");
            return;
        }

        const { accepted: validFiles, problem } = sortBySize(mediaOnly);
        if (problem) toast.error(problem);
        if (validFiles.length === 0) return;

        const isAddingVideo = validFiles.some((f) => f.type.startsWith("video/"));
        if (isAddingVideo) {
            const videoFile = validFiles.find((f) => f.type.startsWith("video/"))!;
            setMediaFiles([videoFile]);
            setExistingMediaUrls([]);
            toast.success(`Loaded video: ${videoFile.name}`);
            return;
        }

        if (hasVideo) {
            const imagesOnly = validFiles.filter((f) => f.type.startsWith("image/")).slice(0, maxAllowedImages);
            setMediaFiles(imagesOnly);
            setExistingMediaUrls([]);
            toast.success(`Loaded ${imagesOnly.length} image(s)`);
            return;
        }

        const currentTotal = mediaFiles.length + existingMediaUrls.length;
        const availableSlots = Math.max(0, maxAllowedImages - currentTotal);

        if (availableSlots <= 0) {
            toast.error(isTwitterSelected ? "Maximum 4 images allowed per post on Twitter/X." : `Maximum ${maxAllowedImages} images allowed per post.`);
            return;
        }

        const imagesToAdd = validFiles.filter((f) => f.type.startsWith("image/")).slice(0, availableSlots);
        setMediaFiles((prev) => [...prev, ...imagesToAdd]);
        toast.success(`Added ${imagesToAdd.length} image(s)`);
    }, [hasVideo, mediaFiles.length, existingMediaUrls.length]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent, maxAllowedImages: number, isTwitterSelected: boolean) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleAddFiles(e.dataTransfer.files, maxAllowedImages, isTwitterSelected);
        }
    }, [handleAddFiles]);

    const resetMedia = useCallback(() => {
        setMediaFiles([]);
        setExistingMediaUrls([]);
    }, []);

    return {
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
        totalMediaCount,
        setExistingMediaUrls,
        setMediaFiles,
        setIsDragging,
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
    };
};
