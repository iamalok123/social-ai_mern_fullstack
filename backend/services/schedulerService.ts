import cron from "node-cron";
import mongoose from "mongoose";
import { Post } from "../models/Post.js";
import { socialPublishingService } from "./social/publishing/socialPublishingService.js";

let isEvaluating = false;

export const evaluateScheduledPosts = async () => {
    // Skip run if MongoDB is temporarily disconnected
    if (mongoose.connection.readyState !== 1) {
        console.warn("⚠️ [SCHEDULER] MongoDB is currently disconnected. Skipping tick until reconnected.");
        return { count: 0, message: "MongoDB disconnected" };
    }

    if (isEvaluating) {
        console.warn("⚠️ [SCHEDULER] Previous evaluation is still running. Skipping concurrent tick.");
        return { count: 0, message: "Evaluation already in progress" };
    }

    isEvaluating = true;
    try {
        const now = new Date();

        // 1. Recover orphaned posts stuck in "publishing" for more than 15 minutes (e.g. from container restarts)
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
        const recoveryResult = await Post.updateMany(
            { status: "publishing", updatedAt: { $lte: fifteenMinutesAgo } },
            { $set: { status: "scheduled" } }
        );
        if (recoveryResult.modifiedCount > 0) {
            console.warn(`⚠️ [SCHEDULER] Recovered ${recoveryResult.modifiedCount} orphaned post(s) from "publishing" back to "scheduled".`);
        }

        const postsToPublish = await Post.find({
            status: "scheduled",
            scheduledFor: { $lte: now }
        });

        let publishedCount = 0;
        let failedCount = 0;
        let retriedCount = 0;

        for (const post of postsToPublish) {
            // Atomically claim post to prevent concurrent ticks or long video transcodes from re-dispatching
            const claimedPost = await Post.findOneAndUpdate(
                { _id: post._id, status: "scheduled" },
                { $set: { status: "publishing" } },
                { returnDocument: "after" }
            );

            if (!claimedPost) {
                // Post was already claimed or updated by another process
                continue;
            }

            const result = await socialPublishingService.publishPost(claimedPost);
            if (result.success) {
                publishedCount++;
            } else if (result.retried) {
                retriedCount++;
            } else {
                failedCount++;
            }
        }

        if (postsToPublish.length > 0) {
            console.log(`Evaluated ${postsToPublish.length} posts at ${now.toISOString()} (Published: ${publishedCount}, Retried: ${retriedCount}, Failed: ${failedCount})`);
        }

        return { count: postsToPublish.length, published: publishedCount, failed: failedCount, retried: retriedCount };
    } catch (error: any) {
        if (error?.name === "MongoServerSelectionError" || error?.code === "ENOTFOUND") {
            console.warn("⚠️ [SCHEDULER] Skipping cron task due to temporary MongoDB network disconnection.");
        } else {
            console.error("Error in scheduler cron task:", error);
        }
        return { error: error?.message || "Scheduler error" };
    } finally {
        isEvaluating = false;
    }
};

let cronTask: any = null;

export const initScheduler = () => {
    console.log("Scheduler service initialized");
    if (!cronTask) {
        cronTask = cron.schedule("* * * * *", async () => {
            await evaluateScheduledPosts();
        });
    }
};

export const stopScheduler = () => {
    if (cronTask) {
        cronTask.stop();
        cronTask = null;
        console.log("Scheduler service stopped");
    }
};


