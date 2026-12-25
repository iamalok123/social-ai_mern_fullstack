import cron from "node-cron";
import mongoose from "mongoose";
import { Post } from "../models/Post.js";
import { socialPublishingService } from "./social/publishing/socialPublishingService.js";

let isEvaluating = false;

/** Posts taken per run and sent at the same time, so one slow video does not hold up the rest. */
const BATCH_SIZE = 20;
const PARALLEL_POSTS = 4;

/** Runs a job for every item with a fixed number of workers. One failure does not stop the others. */
export const runLimited = async <T>(items: T[], limit: number, job: (item: T) => Promise<void>): Promise<void> => {
    const queue = [...items];
    const worker = async () => {
        for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
            try {
                await job(item);
            } catch (error: any) {
                console.error("❌ [SCHEDULER] A post could not be processed:", error?.message || error);
            }
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
};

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

        // 1. Recover posts stuck in "publishing" for more than 15 minutes that Zernio never confirmed
        // (e.g. from container restarts). Their saved request id keeps the next attempt from posting twice.
        const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
        const recoveryResult = await Post.updateMany(
            { status: "publishing", updatedAt: { $lte: fifteenMinutesAgo }, zernioPostId: null },
            { $set: { status: "scheduled" } }
        );
        if (recoveryResult.modifiedCount > 0) {
            console.warn(`⚠️ [SCHEDULER] Recovered ${recoveryResult.modifiedCount} orphaned post(s) from "publishing" back to "scheduled".`);
        }

        const postsToPublish = await Post.find(
            { status: "scheduled", scheduledFor: { $lte: now } },
            null,
            { sort: { scheduledFor: 1 }, limit: BATCH_SIZE }
        );

        let publishedCount = 0;
        let failedCount = 0;
        let retriedCount = 0;

        await runLimited(postsToPublish, PARALLEL_POSTS, async (post) => {
            // Atomically claim post to prevent concurrent ticks or long video transcodes from re-dispatching
            const claimedPost = await Post.findOneAndUpdate(
                { _id: post._id, status: "scheduled" },
                { $set: { status: "publishing" } },
                { returnDocument: "after" }
            );

            // Post was already claimed or updated by another process
            if (!claimedPost) return;

            const result = await socialPublishingService.publishPost(claimedPost);
            if (result.success) publishedCount++;
            else if (result.retried) retriedCount++;
            else failedCount++;
        });

        // 2. Ask Zernio about posts that a network was still processing (mostly videos)
        const unconfirmedPosts = await Post.find(
            { status: "publishing", zernioPostId: { $ne: null } },
            null,
            { sort: { updatedAt: 1 }, limit: BATCH_SIZE }
        );
        await runLimited(unconfirmedPosts, PARALLEL_POSTS, async (post) => {
            await socialPublishingService.reconcilePost(post);
        });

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


