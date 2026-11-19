import { cloudinary } from "../config/cloudinary.js";
import { Post } from "../models/Post.js";
import { Generation } from "../models/Generation.js";
import { Idea } from "../models/Idea.js";
import cron from "node-cron";
import mongoose from "mongoose";

export interface MediaCleanupOptions {
    graceHours?: number; // Minimum age before media can be considered orphaned (default: 2 hours)
    maxAssets?: number;  // Max assets to scan per run (default: 100)
    dryRun?: boolean;     // If true, detect orphans without destroying them in Cloudinary
}

export interface MediaCleanupResult {
    scanned: number;
    deleted: number;
    skipped: number;
    errors: number;
    orphans: string[];
    message?: string;
}

/**
 * Checks if a Cloudinary public ID or secure URL is referenced in Post, Generation, or Idea documents.
 */
export const isMediaReferencedInDatabase = async (publicId: string, secureUrl?: string): Promise<boolean> => {
    const escapedPublicId = publicId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const idRegex = new RegExp(escapedPublicId, "i");

    const postConditions: any[] = [
        { mediaUrl: idRegex },
        { mediaUrls: idRegex },
        { "platformSpecificData.youtube.thumbnail": idRegex },
        { "platformSpecificData.instagram.instagramThumbnail": idRegex },
    ];
    if (secureUrl) {
        postConditions.push({ mediaUrl: secureUrl }, { mediaUrls: secureUrl });
    }

    const isPostMatch = await Post.exists({ $or: postConditions });
    if (isPostMatch) return true;

    const genConditions: any[] = [{ mediaUrl: idRegex }];
    if (secureUrl) genConditions.push({ mediaUrl: secureUrl });
    const isGenMatch = await Generation.exists({ $or: genConditions });
    if (isGenMatch) return true;

    const ideaConditions: any[] = [{ images: idRegex }];
    if (secureUrl) ideaConditions.push({ images: secureUrl });
    const isIdeaMatch = await Idea.exists({ $or: ideaConditions });
    if (isIdeaMatch) return true;

    return false;
};

/**
 * Scans Cloudinary assets under the 'social-ai/' folder and destroys assets that are
 * not referenced in any database document and are older than the grace period.
 */
export const cleanupOrphanMedia = async (options: MediaCleanupOptions = {}): Promise<MediaCleanupResult> => {
    const graceHours = options.graceHours ?? 2;
    const maxAssets = options.maxAssets ?? 100;
    const dryRun = options.dryRun ?? false;

    // Safety Guard 1: Cloudinary credentials check
    if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET || !process.env.CLOUDINARY_CLOUD_NAME) {
        console.warn("⚠️ [MEDIA CLEANUP] Cloudinary credentials not configured. Skipping orphan cleanup.");
        return {
            scanned: 0,
            deleted: 0,
            skipped: 0,
            errors: 0,
            orphans: [],
            message: "Cloudinary credentials not configured",
        };
    }

    // Safety Guard 2: MongoDB readiness check (do NOT purge if DB is offline to prevent false positives)
    if (mongoose.connection.readyState !== 1) {
        console.warn("⚠️ [MEDIA CLEANUP] MongoDB disconnected. Aborting cleanup to prevent false-positive deletions.");
        return {
            scanned: 0,
            deleted: 0,
            skipped: 0,
            errors: 0,
            orphans: [],
            message: "MongoDB disconnected",
        };
    }

    const cutoffTimestamp = new Date(Date.now() - graceHours * 3600 * 1000);
    const result: MediaCleanupResult = {
        scanned: 0,
        deleted: 0,
        skipped: 0,
        errors: 0,
        orphans: [],
    };

    const resourceTypes: Array<"image" | "video"> = ["image", "video"];

    for (const resourceType of resourceTypes) {
        try {
            const apiRes: any = await cloudinary.api.resources({
                type: "upload",
                prefix: "social-ai/",
                resource_type: resourceType,
                max_results: maxAssets,
            });

            const resources = apiRes?.resources || [];

            for (const asset of resources) {
                result.scanned++;
                const assetCreatedAt = new Date(asset.created_at);

                // Preserve freshly uploaded assets within the grace window (active drafts / composing)
                if (assetCreatedAt > cutoffTimestamp) {
                    result.skipped++;
                    continue;
                }

                try {
                    const isReferenced = await isMediaReferencedInDatabase(asset.public_id, asset.secure_url);

                    if (!isReferenced) {
                        result.orphans.push(asset.public_id);

                        if (!dryRun) {
                            await cloudinary.uploader.destroy(asset.public_id, {
                                resource_type: resourceType,
                            });
                            result.deleted++;
                            console.log(`🧹 [MEDIA CLEANUP] Deleted orphaned ${resourceType} from Cloudinary: ${asset.public_id}`);
                        } else {
                            console.log(`[DRY RUN] Identified orphaned ${resourceType}: ${asset.public_id}`);
                        }
                    } else {
                        result.skipped++;
                    }
                } catch (assetErr: any) {
                    result.errors++;
                    console.warn(`⚠️ [MEDIA CLEANUP] Error processing asset ${asset.public_id}:`, assetErr?.message || assetErr);
                }
            }
        } catch (typeErr: any) {
            console.warn(`⚠️ [MEDIA CLEANUP] Failed listing ${resourceType} resources from Cloudinary:`, typeErr?.message || typeErr);
        }
    }

    console.log(`🧹 [MEDIA CLEANUP COMPLETE] Scanned: ${result.scanned}, Deleted: ${result.deleted}, Skipped: ${result.skipped}, Errors: ${result.errors}`);
    return result;
};

let cleanupCronTask: any = null;

export const initMediaCleanupScheduler = () => {
    if (!cleanupCronTask) {
        // Runs daily at 03:00 AM UTC
        cleanupCronTask = cron.schedule("0 3 * * *", async () => {
            console.log("🧹 [MEDIA CLEANUP] Starting automated daily Cloudinary orphan media cleanup...");
            await cleanupOrphanMedia();
        });
        console.log("Media cleanup scheduler initialized (daily at 03:00 AM UTC)");
    }
};

export const stopMediaCleanupScheduler = () => {
    if (cleanupCronTask) {
        cleanupCronTask.stop();
        cleanupCronTask = null;
        console.log("Media cleanup scheduler stopped");
    }
};
