import { Response } from "express";
import mongoose from "mongoose";
import { AuthRequest } from "../middlewares/authMiddleware.js";
import { cloudinary } from "../config/cloudinary.js";
import { Generation } from "../models/Generation.js";
import { Post } from "../models/Post.js";
import { SocialPlatformRegistry } from "../services/social/core/SocialPlatformRegistry.js";
import { MediaItem } from "../services/social/core/types.js";
import zernio from "../config/zernio.js";
import { getAnalyticsSummary, parseRangeDays } from "../services/analyticsSummaryService.js";
import { getBestTimes } from "../services/bestTimesService.js";
import { evaluateScheduledPosts } from "../services/schedulerService.js";
import { resetPublishState } from "../services/social/publishing/zernioPostState.js";

/**
 * Helper to extract Cloudinary public_id from a secure_url
 */
function extractCloudinaryPublicId(url: string): string | null {
    if (!url || !url.includes("cloudinary.com")) return null;
    try {
        const parts = url.split("/upload/");
        if (parts.length < 2) return null;
        const pathAfterUpload = parts[1];
        const pathWithoutVersion = pathAfterUpload.replace(/^v\d+\//, "");
        const lastDotIndex = pathWithoutVersion.lastIndexOf(".");
        return lastDotIndex !== -1 ? pathWithoutVersion.substring(0, lastDotIndex) : pathWithoutVersion;
    } catch {
        return null;
    }
}

// Get posts (with optional ?page=1&limit=20 pagination)
// GET /api/posts
export const getPosts = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const page = req?.query?.page ? parseInt(req.query.page as string, 10) : null;
        const limit = req?.query?.limit ? parseInt(req.query.limit as string, 10) : null;

        let query = Post.find({ user: req.user._id }).sort({ scheduledFor: -1 });

        if (page && limit && page > 0 && limit > 0) {
            const skip = (page - 1) * limit;
            if (typeof (query as any).skip === "function") {
                query = (query as any).skip(skip).limit(limit);
            }
        }

        const posts = await query;
        res.json(posts);
    } catch (error: any) {
        if (typeof res.status === "function") {
            res.status(500).json({ message: error?.message || "Server error" });
        } else {
            res.json({ message: error?.message || "Server error" });
        }
    }
};

/** Uploads the request's files and returns the fields that creating and editing a post have in common. */
const buildPostFields = async (req: AuthRequest) => {
    const {
        content,
        scheduledFor,
        parsedPlatforms,
        parsedMediaUrls,
        parsedPlatformSpecificData,
        parsedDisableLinkPreview,
        parsedFirstComment,
        parsedTags
    } = req.body;

    const platforms: string[] = parsedPlatforms || (typeof req.body.platforms === "string" ? JSON.parse(req.body.platforms) : req.body.platforms);
    const uploadedMediaItems: MediaItem[] = [];

    // 1. Upload files to Cloudinary via upload_stream
    const files: Express.Multer.File[] = Array.isArray(req.files)
        ? (req.files as Express.Multer.File[])
        : (req.file ? [req.file] : []);

    if (files.length > 0) {
        const uploadPromises = files.map((file) => {
            const isVideoFile = file.mimetype.startsWith("video/");
            return new Promise<MediaItem>((resolve, reject) => {
                const stream = cloudinary.uploader.upload_stream(
                    {
                        resource_type: isVideoFile ? "video" : "auto",
                        folder: "social-ai"
                    },
                    (error, result) => {
                        if (error || !result) reject(error || new Error("Cloudinary upload failed"));
                        else {
                            resolve({
                                url: result.secure_url,
                                type: (result.resource_type === "video" || isVideoFile) ? "video" : "image"
                            });
                        }
                    }
                );
                stream.end(file.buffer);
            });
        });

        const uploadResults = await Promise.all(uploadPromises);
        uploadedMediaItems.push(...uploadResults);
    }

    // 2. Incorporate existing media URLs
    const existingUrls: string[] = parsedMediaUrls || [];
    for (const url of existingUrls) {
        if (typeof url === "string" && url.trim() && !uploadedMediaItems.some((item) => item.url === url)) {
            const isVideo = /\.(mp4|webm|mov|mkv|ogg)$/i.test(url) || url.includes("/video/upload/") || url.includes("/video/");
            uploadedMediaItems.push({
                url: url.trim(),
                type: isVideo ? "video" : "image"
            });
        }
    }

    const mediaUrls = uploadedMediaItems.map((i) => i.url);
    const primaryMedia = uploadedMediaItems[0];

    // 3. Construct structured platformDetails via registered platform services
    const platformDetails: Record<string, any> = {};
    for (const platformId of platforms) {
        const platformService = SocialPlatformRegistry.get(platformId);
        if (platformService) {
            platformDetails[platformService.platformId] = platformService.extractPlatformDetails({
                content,
                mediaItems: uploadedMediaItems,
                platformSpecificData: parsedPlatformSpecificData,
                firstComment: parsedFirstComment,
                disableLinkPreview: parsedDisableLinkPreview
            });
        } else {
            platformDetails[platformId] = {
                status: "pending",
                ...(parsedPlatformSpecificData?.[platformId] || {})
            };
        }
    }

    return {
        content,
        platforms: platforms as any,
        mediaUrl: primaryMedia?.url,
        mediaType: primaryMedia?.type,
        mediaUrls,
        mediaItems: uploadedMediaItems,
        scheduledFor: scheduledFor || undefined,
        status: (req.body.status === "draft" ? "draft" : "scheduled") as "draft" | "scheduled",
        firstComment: parsedFirstComment,
        disableLinkPreview: parsedDisableLinkPreview,
        platformSpecificData: parsedPlatformSpecificData,
        platformDetails,
        tags: parsedTags
    };
};

/** "Post now" should not wait for the next full minute. */
const publishIfDue = (post: { status?: string | null; scheduledFor?: Date | null }): void => {
    if (post.status === "scheduled" && post.scheduledFor && post.scheduledFor.getTime() <= Date.now()) {
        void evaluateScheduledPosts();
    }
};

// Schedule post, or save it as a draft
// POST /api/posts
export const schedulePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const post = await Post.create({ user: req.user._id, ...(await buildPostFields(req)) });
        res.status(201).json(post);
        publishIfDue(post);
    } catch (error: any) {
        console.error("Schedule Post Error:", error);
        res.status(500).json({ message: error?.message || "Server error" });
    }
};

const EDITABLE = ["draft", "scheduled", "failed"];

// Edit a draft, a scheduled post or a failed post
// PUT /api/posts/:id
export const updatePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const owned = { _id: req.params.id as string, user: req.user._id };
        const current = await Post.findOne(owned);
        if (!current) {
            res.status(404).json({ message: "Post not found." });
            return;
        }
        const locked = "This post is already being published, so it can't be edited any more.";
        if (!EDITABLE.includes(current.status)) {
            res.status(409).json({ message: locked });
            return;
        }

        const fields = await buildPostFields(req);
        const set: Record<string, any> = { retryCount: 0 };
        const unset: Record<string, 1> = { zernioPostId: 1, publishKey: 1, publishStartedAt: 1, failedReason: 1 };
        for (const [name, value] of Object.entries(fields)) {
            if (value === undefined) unset[name] = 1;
            else set[name] = value;
        }

        // The status is part of the filter: if the scheduler took the post meanwhile, nothing changes.
        const post = await Post.findOneAndUpdate(
            { ...owned, status: { $in: EDITABLE as any } },
            { $set: set, $unset: unset },
            { returnDocument: "after" as const }
        );
        if (!post) {
            res.status(409).json({ message: locked });
            return;
        }
        res.json(post);
        publishIfDue(post);
    } catch (error: any) {
        if (error?.name === "CastError") {
            res.status(400).json({ message: "Invalid post ID format." });
            return;
        }
        console.error("Update Post Error:", error);
        res.status(500).json({ message: error?.message || "Failed to save the post" });
    }
};

// Try a failed post again. When only some networks failed, only those are repeated.
// POST /api/posts/:id/retry
export const retryPost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const post: any = await Post.findOne({ _id: req.params.id as string, user: req.user._id });
        if (!post) {
            res.status(404).json({ message: "Post not found." });
            return;
        }

        if (post.status === "failed") {
            resetPublishState(post);
            post.status = "scheduled";
            post.scheduledFor = new Date();
            await post.save();
            res.json(post);
            publishIfDue(post);
            return;
        }

        if (post.status === "partially_published" && post.zernioPostId) {
            await zernio.posts.retryPost({ path: { postId: post.zernioPostId } });
            for (const platform of post.platforms) {
                const details = post.platformDetails?.[platform];
                // Channels that were never sent are not part of the Zernio post and stay failed
                if (details?.status === "failed" && details.publishedPostId) details.status = "publishing";
            }
            post.status = "publishing";
            post.publishStartedAt = new Date();
            await post.save();
            res.json(post);
            return;
        }

        res.status(400).json({ message: "Only posts that failed can be tried again." });
    } catch (error: any) {
        if (error?.name === "CastError") {
            res.status(400).json({ message: "Invalid post ID format." });
            return;
        }
        console.error("Retry Post Error:", error);
        res.status(502).json({ message: error?.message || "The post could not be sent again." });
    }
};

// Best times to post, from the user's own results
// GET /api/posts/best-times
export const getPostingTimes = async (req: AuthRequest, res: Response): Promise<void> => {
    res.json(await getBestTimes(req.user));
};

// Delete upcoming scheduled post
// DELETE /api/posts/:id
export const deletePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== "string") {
            if (typeof res.status === "function") {
                res.status(400).json({ message: "Invalid post ID format." });
            } else {
                res.json({ message: "Invalid post ID format." });
            }
            return;
        }

        const post = await Post.findOne({ _id: id, user: req.user._id });

        if (!post) {
            if (typeof res.status === "function") {
                res.status(404).json({ message: "Post not found" });
            } else {
                res.json({ message: "Post not found" });
            }
            return;
        }

        if (post.status === "publishing" || post.status === "partially_published") {
            res.status(409).json({ message: "This post is already on its way to your channels, so it can't be deleted here." });
            return;
        }

        if (post.status === "published") {
            if (typeof res.status === "function") {
                res.status(400).json({ message: "Published posts cannot be deleted." });
            } else {
                res.json({ message: "Published posts cannot be deleted." });
            }
            return;
        }

        // Delete all associated media from Cloudinary if not used in other active posts/generations
        const urlsToCleanup: string[] = [
            ...(post.mediaUrls || []),
            ...(post.mediaUrl ? [post.mediaUrl] : [])
        ];
        const uniqueUrls = Array.from(new Set(urlsToCleanup));

        for (const url of uniqueUrls) {
            const publicId = extractCloudinaryPublicId(url);
            if (publicId) {
                const isUsedInOtherPost = await Post.exists({ _id: { $ne: post._id }, $or: [{ mediaUrl: url }, { mediaUrls: url }] });
                const isUsedInGen = await Generation.exists({ mediaUrl: url });
                if (!isUsedInOtherPost && !isUsedInGen) {
                    try {
                        const isVideo = /\.(mp4|webm|mov|mkv|ogg)$/i.test(url) || url.includes("/video/upload/");
                        const cloudRes = await cloudinary.uploader.destroy(publicId, {
                            resource_type: isVideo ? "video" : "image"
                        });
                        console.log(`🗑️ [CLOUDINARY POST MEDIA DELETED] Public ID: ${publicId}, Result:`, cloudRes);
                    } catch (cloudErr: any) {
                        console.warn(`⚠️ [CLOUDINARY DELETE ERROR] Failed to delete post media ${publicId}:`, cloudErr?.message || cloudErr);
                    }
                }
            }
        }

        await Post.deleteOne({ _id: id });
        console.log(`🗑️ [SCHEDULED POST DELETED] Post ID: ${id}`);
        res.json({ message: "Scheduled post deleted successfully", id });
    } catch (error: any) {
        if (error?.name === "CastError") {
            if (typeof res.status === "function") {
                res.status(400).json({ message: "Invalid post ID format." });
            } else {
                res.json({ message: "Invalid post ID format." });
            }
            return;
        }
        console.error("Delete Post Error:", error);
        if (typeof res.status === "function") {
            res.status(500).json({ message: error?.message || "Failed to delete scheduled post" });
        } else {
            res.json({ message: error?.message || "Failed to delete scheduled post" });
        }
    }
};

// Get the dashboard analytics summary (real Zernio data only)
// GET /api/posts/analytics/summary
export const getDashboardAnalytics = async (req: AuthRequest, res: Response): Promise<void> => {
    const platform = SocialPlatformRegistry.has(req.query?.platform as string) ? (req.query.platform as string) : undefined;
    res.json(await getAnalyticsSummary(req.user, Date.now(), { days: parseRangeDays(req.query?.days), platform }));
};

// Get post analytics
// GET /api/posts/:id/analytics
export const getPostAnalytics = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        if (!id || typeof id !== "string") {
            res.status(400).json({ message: "Invalid post ID format." });
            return;
        }

        const post = await Post.findOne({ _id: id, user: req.user._id });
        if (!post) {
            res.status(404).json({ message: "Post not found" });
            return;
        }

        const platform = (req.query.platform as string) || (post.platforms?.[0] as string) || "instagram";
        const externalId = (post.platformDetails as any)?.[platform]?.publishedPostId || (post as any).publishedPostId;
        if (!externalId) {
            res.status(400).json({ message: `Post has not been published to ${platform} or lacks an external ID` });
            return;
        }

        const result = await zernio.analytics.getAnalytics({
            query: {
                platform,
                postId: externalId
            } as any
        });

        res.json((result.data as any) || result);
    } catch (error: any) {
        if (error?.name === "CastError") {
            res.status(400).json({ message: "Invalid post ID format." });
            return;
        }
        res.status(500).json({ message: error?.response?.data?.message || error?.message || "Failed to fetch post analytics" });
    }
};

// Generate signed Cloudinary upload params for direct client-to-Cloudinary uploads
// POST /api/posts/signed-upload-url
export const getSignedUploadUrl = async (_req: AuthRequest, res: Response): Promise<void> => {
    try {
        const timestamp = Math.round(Date.now() / 1000);
        const folder = "social-ai";
        const paramsToSign = {
            folder,
            timestamp,
        };

        const apiSecret = process.env.CLOUDINARY_API_SECRET;
        const apiKey = process.env.CLOUDINARY_API_KEY;
        const cloudName = process.env.CLOUDINARY_CLOUD_NAME;

        if (!apiSecret || !apiKey || !cloudName) {
            res.status(500).json({ message: "Cloudinary credentials not configured on server" });
            return;
        }

        const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

        res.json({
            signature,
            timestamp,
            apiKey,
            cloudName,
            folder
        });
    } catch (error: any) {
        console.error("Signed Upload URL Error:", error);
        res.status(500).json({ message: error?.message || "Failed to generate signed upload URL" });
    }
};

// Reschedule an upcoming post to a new date/time (e.g. via interactive calendar drag-and-drop)
// PATCH /api/posts/:id/reschedule
export const reschedulePost = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params;
        const { scheduledFor } = req.body;

        if (!id || typeof id !== "string") {
            res.status(400).json({ message: "Invalid post ID format." });
            return;
        }

        if (!scheduledFor || isNaN(new Date(scheduledFor).getTime())) {
            res.status(400).json({ message: "Valid scheduledFor date timestamp is required." });
            return;
        }

        const post = await Post.findOne({ _id: id, user: req.user._id });
        if (!post) {
            res.status(404).json({ message: "Post not found." });
            return;
        }

        if (post.status === "published") {
            res.status(400).json({ message: "Cannot reschedule an already published post." });
            return;
        }

        if (post.status === "publishing" || post.status === "partially_published") {
            res.status(409).json({ message: "This post is already being published." });
            return;
        }

        if (post.status === "failed") resetPublishState(post);
        // Applies only while the status is unchanged, so a post the scheduler just took is not sent twice
        (post as any).$where = { status: post.status };
        post.scheduledFor = new Date(scheduledFor);
        if (post.status !== "draft") post.status = "scheduled";
        await post.save();

        res.status(200).json({ message: "Post rescheduled successfully", post });
    } catch (error: any) {
        if (error?.name === "CastError") {
            res.status(400).json({ message: "Invalid post ID format." });
            return;
        }
        if (error?.name === "DocumentNotFoundError") {
            res.status(409).json({ message: "This post is already being published." });
            return;
        }
        console.error("Reschedule Post Error:", error);
        res.status(500).json({ message: error?.message || "Failed to reschedule post" });
    }
};