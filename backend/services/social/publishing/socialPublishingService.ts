import { Post } from "../../../models/Post.js";
import { Account } from "../../../models/Account.js";
import { ActivityLog } from "../../../models/ActivityLog.js";
import zernio from "../../../config/zernio.js";
import { SocialPlatformRegistry } from "../core/SocialPlatformRegistry.js";
import { MediaItem, ZernioPlatformPayload } from "../core/types.js";
import { randomUUID } from "node:crypto";
import { applyZernioPost, disconnectExpiredAccounts, markPlatformFailed, reportsOf, withTimeout } from "./zernioPostState.js";

export interface PublishResult {
    success: boolean;
    postId: string;
    publishedPlatforms?: string[];
    error?: string;
    retried?: boolean;
    retryCount?: number;
    nextRetryAt?: Date;
    /** Accepted by Zernio, but at least one network has not finished yet. */
    pending?: boolean;
}

/** After this long without a final answer we stop waiting and say so. */
const CONFIRMATION_LIMIT_MS = 24 * 60 * 60 * 1000;

const fetchZernioPost = async (zernioPostId: string): Promise<any> => {
    const response = await withTimeout(zernio.posts.getPost({ path: { postId: zernioPostId } }) as Promise<any>);
    return response?.data?.post ?? response?.data ?? null;
};

/**
 * Zernio refuses a repeated post and names the one it already has. If that one carries our post id,
 * an earlier attempt went through and we continue with it instead of failing or posting twice.
 */
const findOwnEarlierAttempt = async (err: any, post: any): Promise<any> => {
    const existingId = err?.details?.existingPostId ?? err?.response?.data?.details?.existingPostId;
    if (!existingId) return null;
    const existing = await fetchZernioPost(existingId);
    return existing?.metadata?.socialAiPostId === post._id.toString() ? existing : null;
};

/** Saves what Zernio reported and writes one activity entry once every network has answered. */
const recordOutcome = async (post: any, zernioPost: any): Promise<PublishResult> => {
    const status = applyZernioPost(post, zernioPost);
    await post.save();
    await disconnectExpiredAccounts(post, zernioPost);

    const postId = post._id.toString();
    if (status === "publishing") return { success: true, postId, pending: true };

    const published = post.platforms.filter((platform: string) => post.platformDetails[platform]?.status === "published");
    const failed = post.platforms.filter((platform: string) => post.platformDetails[platform]?.status === "failed");
    const description = published.length > 0
        ? `Published post to ${published.join(", ")}${failed.length > 0 ? `. Failed on ${failed.join(", ")}` : ""}`
        : `Failed to publish post: ${post.failedReason}`;
    try {
        await ActivityLog.create({
            user: post.user,
            actionType: published.length > 0 ? "POST_PUBLISHED" : "POST_FAILED",
            description,
            relatedPost: post._id,
        });
    } catch (logErr) {
        console.warn("⚠️ [PUBLISHER] Failed to write ActivityLog:", logErr);
    }

    return published.length > 0
        ? { success: true, postId, publishedPlatforms: published }
        : { success: false, postId, error: post.failedReason };
};

/** Asks Zernio how a post that was still being processed ended. */
export async function reconcilePost(post: any): Promise<PublishResult> {
    const postId = post._id.toString();
    try {
        const zernioPost = await fetchZernioPost(post.zernioPostId);
        if (!zernioPost) throw new Error("Zernio returned no post");
        const result = await recordOutcome(post, zernioPost);
        if (!result.pending) return result;
    } catch (err: any) {
        console.warn(`⚠️ [PUBLISHER] Could not check post ${postId}:`, err?.message || err);
    }

    const startedAt = new Date(post.publishStartedAt ?? post.updatedAt ?? Date.now()).getTime();
    if (Date.now() - startedAt < CONFIRMATION_LIMIT_MS) return { success: true, postId, pending: true };

    const reason = "The network never confirmed this post. Check your profile before you post it again.";
    for (const platform of post.platforms) {
        if (post.platformDetails?.[platform]?.status !== "published") markPlatformFailed(post, platform, reason);
    }
    post.status = post.platforms.some((platform: string) => post.platformDetails?.[platform]?.status === "published")
        ? "partially_published"
        : "failed";
    post.failedReason = reason;
    await post.save();
    return { success: false, postId, error: reason };
}

/**
 * Publishes a post across all its configured platforms via Zernio using functional adapters
 */
export async function publishPost(post: any): Promise<PublishResult> {
    // Already accepted by Zernio: only its outcome is missing, so never send it again.
    if (post.zernioPostId) return reconcilePost(post);

    let targetedAccounts: any[] = [];

    try {
        // Find connected accounts for all specified platforms
        const accounts = await Account.find({
            user: post.user,
            platform: { $in: post.platforms },
            status: "connected",
            zernioAccountId: { $exists: true }
        });

        targetedAccounts = accounts;

        if (accounts.length === 0) {
            const noAccountMsg = `No connected active accounts found for post ${post._id} on platforms: ${post.platforms.join(", ")}`;
            console.warn(`⚠️ [PUBLISHER] ${noAccountMsg}`);
            post.status = "failed";
            post.failedReason = noAccountMsg;
            await post.save();
            return { success: false, postId: post._id.toString(), error: noAccountMsg };
        }

        for (const platform of post.platforms) {
            if (!accounts.some((account: any) => account.platform === platform)) {
                markPlatformFailed(post, platform, "This channel is not connected.");
            }
        }

        // Consolidate mediaItems payload first
        let mediaItemsPayload: MediaItem[] = [];
        if (Array.isArray(post.mediaItems) && post.mediaItems.length > 0) {
            mediaItemsPayload = post.mediaItems.map((item: any) => ({
                type: item.type || "image",
                url: item.url,
                title: item.title,
                altText: item.altText,
                thumbnail: item.thumbnail
            }));
        } else if (Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0) {
            mediaItemsPayload = post.mediaUrls.map((url: string) => ({
                type: (/\.(mp4|webm|mov|mkv|ogg)$/i.test(url) || url.includes("/video/")) ? "video" : "image",
                url
            }));
        } else if (post.mediaUrl) {
            const resolvedMediaType = post.mediaType || (
                (/\.(mp4|webm|mov|mkv|ogg)$/i.test(post.mediaUrl) || post.mediaUrl.includes("/video/")) ? "video" : "image"
            );
            mediaItemsPayload = [{
                type: resolvedMediaType,
                url: post.mediaUrl
            }];
        }

        // Build Zernio platforms payload via registered functional adapters
        const zernioPlatforms: ZernioPlatformPayload[] = [];
        for (const acc of accounts) {
            const adapter = SocialPlatformRegistry.get(acc.platform);
            if (adapter) {
                const entry = adapter.buildZernioPlatformEntry(acc, post);
                // If multiple accounts and this platform has stricter media limit, assign non-destructive customMedia
                if (accounts.length > 1 && adapter.filterMediaItems && mediaItemsPayload.length > 0) {
                    const filtered = adapter.filterMediaItems([...mediaItemsPayload]);
                    if (filtered.length < mediaItemsPayload.length) {
                        entry.customMedia = filtered.map((m) => ({ type: m.type, url: m.url }));
                    }
                }
                zernioPlatforms.push(entry);
            } else {
                // Generic fallback for any unregistered platform
                zernioPlatforms.push({
                    platform: acc.platform,
                    accountId: acc.zernioAccountId!,
                    ...(post.platformSpecificData?.[acc.platform]
                        ? { platformSpecificData: post.platformSpecificData[acc.platform] }
                        : {})
                });
            }
        }

        // If single account targets a platform with specific media filtering
        if (accounts.length === 1) {
            const singleAdapter = SocialPlatformRegistry.get(accounts[0].platform);
            if (singleAdapter?.filterMediaItems && mediaItemsPayload.length > 0) {
                mediaItemsPayload = singleAdapter.filterMediaItems([...mediaItemsPayload]);
            }
        }

        // Attach YouTube custom thumbnail if specified and not short
        const ytThumbnail = post.platformDetails?.youtube?.thumbnail || post.platformSpecificData?.youtube?.thumbnail;
        const ytIsShort = post.platformDetails?.youtube?.isShort || post.platformSpecificData?.youtube?.isShort;
        if (ytThumbnail && !ytIsShort && mediaItemsPayload.length > 0) {
            mediaItemsPayload[0].thumbnail = ytThumbnail;
        }

        const payload: Record<string, any> = {
            content: post.content,
            publishNow: true,
            platforms: zernioPlatforms,
            metadata: { socialAiPostId: post._id.toString() },
        };

        // Attach tags if provided (specifically for YouTube)
        const ytTags = post.platformDetails?.youtube?.tags || post.platformSpecificData?.youtube?.tags;
        if (Array.isArray(ytTags) && ytTags.length > 0) {
            payload.tags = ytTags;
        }

        if (mediaItemsPayload.length > 0) {
            payload.mediaItems = mediaItemsPayload;
        }

        console.log(`🚀 [PUBLISHER] Publishing post ${post._id} to Zernio across ${accounts.length} account(s)...`);

        // Saved before sending, so a retry after a timeout or a restart reuses the same request id.
        if (!post.publishKey) post.publishKey = randomUUID();
        post.publishStartedAt = new Date();
        await post.save();

        let publishedPost: any;
        try {
            const response = await withTimeout(zernio.posts.createPost({
                body: payload as any,
                headers: { "x-request-id": post.publishKey }
            }) as Promise<any>);
            publishedPost = response?.data?.post || response?.data;
        } catch (sendErr) {
            publishedPost = await findOwnEarlierAttempt(sendErr, post);
            if (!publishedPost) throw sendErr;
        }
        if (!publishedPost) {
            throw new Error("Failed to get post object from Zernio response");
        }

        const reports = reportsOf(publishedPost);
        const allPlatformsFailed =
            publishedPost.status === "failed" ||
            (reports.length > 0 && reports.every((report: any) => report.status === "failed"));

        if (allPlatformsFailed) {
            // This request id now belongs to a failed Zernio post, so another attempt needs a new one.
            post.publishKey = undefined;
            const firstFailed = reports.find((report: any) => report.errorMessage) ?? reports[0];
            throw Object.assign(
                new Error(firstFailed?.errorMessage || "Publishing failed across all platforms"),
                { category: firstFailed?.errorCategory }
            );
        }

        console.log(`✅ [PUBLISHER] Zernio accepted post: ${publishedPost._id || publishedPost.id}`);
        return await recordOutcome(post, publishedPost);
    } catch (err: any) {
        // Zernio has the post and only our own bookkeeping failed. The post stays "publishing" in the
        // database, and the next run finds it again by its request id.
        if (post.zernioPostId) {
            console.error(`❌ [PUBLISHER] Post ${post._id} was accepted but could not be saved:`, err?.message || err);
            return { success: true, postId: post._id.toString(), pending: true };
        }

        let errorMsg = "Failed to publish post";

        // Run error normalization through the targeted platform adapters
        for (const acc of targetedAccounts) {
            const adapter = SocialPlatformRegistry.get(acc.platform);
            const normalized = adapter?.normalizeError(err);
            if (normalized) {
                errorMsg = normalized;
                break;
            }
        }

        if (errorMsg === "Failed to publish post") {
            const rawError =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                (typeof err?.response?.data === "string" ? err.response.data : "") ||
                err?.message ||
                "Failed to publish post";
            errorMsg = typeof rawError === "string" ? rawError : JSON.stringify(rawError);
        }

        // Detect token expiration / revocation (401)
        const statusCode = err?.response?.status ?? err?.statusCode;
        const rawErrStr = JSON.stringify(err?.response?.data || err?.message || "");
        // The Zernio SDK reports a refusal of our own API key as a plain 401. That says nothing about
        // the user's social accounts, so it must not disconnect them.
        const isServiceAuthError =
            err?.statusCode === 401 &&
            err?.code !== "ACCOUNT_DISCONNECTED" &&
            (/api.?key/i.test(rawErrStr) || !/expired|revoked|invalid_token/i.test(rawErrStr));
        const isTokenExpired = !isServiceAuthError && (
            statusCode === 401 ||
            err?.code === "ACCOUNT_DISCONNECTED" ||
            err?.category === "auth_expired" ||
            /expired|revoked|invalid_token|unauthorized/i.test(errorMsg) ||
            /expired|revoked|invalid_token|unauthorized/i.test(rawErrStr)
        );

        if (isServiceAuthError) {
            errorMsg = "Our publishing service is temporarily unavailable. Your channels are still connected.";
            console.error("❌ [PUBLISHER] Zernio refused our API key. Check ZERNIO_API_KEY.");
        }

        if (isTokenExpired) {
            errorMsg = "Social account token expired or revoked. Please visit Channels & Accounts to reconnect your account.";
            try {
                let accountsToDisconnect = targetedAccounts;

                // Identify if a specific platform or account was pinpointed in the error
                const errorPlatformAccount = targetedAccounts.find((acc) => {
                    const platRegex = new RegExp(`\\b${acc.platform}\\b`, "i");
                    const accIdRegex = acc.zernioAccountId ? new RegExp(acc.zernioAccountId, "i") : null;
                    return platRegex.test(rawErrStr) || platRegex.test(errorMsg) || (accIdRegex && accIdRegex.test(rawErrStr));
                });

                if (errorPlatformAccount && targetedAccounts.length > 1) {
                    accountsToDisconnect = [errorPlatformAccount];
                    errorMsg = `Your ${errorPlatformAccount.platform.toUpperCase()} token expired or was revoked. Please visit Channels & Accounts to reconnect.`;
                }

                if (accountsToDisconnect.length > 0) {
                    const disconnectedAccountIds = accountsToDisconnect.map((a: any) => a._id);
                    await Account.updateMany(
                        { _id: { $in: disconnectedAccountIds } },
                        { status: "disconnected" }
                    );
                    console.warn(`⚠️ [PUBLISHER] Marked account(s) ${disconnectedAccountIds.join(", ")} as disconnected due to expired token.`);
                }
            } catch (accErr) {
                console.error("Failed to update account status to disconnected:", accErr);
            }
        }

        // Publishing Retry Engine: Detect transient network/server failures for exponential backoff
        const isTransient =
            !isTokenExpired &&
            (isServiceAuthError ||
             err?.category === "platform_error" ||
             err?.category === "system_error" ||
             statusCode === 429 ||
             statusCode === 500 ||
             statusCode === 502 ||
             statusCode === 503 ||
             statusCode === 504 ||
             err?.code === "ECONNRESET" ||
             err?.code === "ETIMEDOUT" ||
             err?.code === "ENOTFOUND" ||
             err?.code === "ECONNREFUSED" ||
             /timeout|network|gateway|temporarily unavailable|rate limit|fetch failed/i.test(errorMsg) ||
             /timeout|network|gateway|temporarily unavailable|rate limit|fetch failed/i.test(rawErrStr));

        const currentRetry = typeof post.retryCount === "number" ? post.retryCount : 0;
        const maxRetries = typeof post.maxRetries === "number" ? post.maxRetries : 3;

        if (isTransient && currentRetry < maxRetries) {
            const nextRetryCount = currentRetry + 1;
            const backoffMinutes = Math.pow(2, nextRetryCount);
            const nextScheduledFor = new Date(Date.now() + backoffMinutes * 60 * 1000);

            console.warn(`⚠️ [PUBLISHER] Transient error detected for post ${post._id}. Rescheduling attempt ${nextRetryCount}/${maxRetries} for ${nextScheduledFor.toISOString()} (+${backoffMinutes}m backoff).`);

            post.retryCount = nextRetryCount;
            post.status = "scheduled";
            post.scheduledFor = nextScheduledFor;
            post.failedReason = `Transient failure (${errorMsg}). Retrying attempt ${nextRetryCount}/${maxRetries} in ${backoffMinutes} minute(s).`;

            await post.save();

            try {
                await ActivityLog.create({
                    user: post.user,
                    actionType: "POST_FAILED",
                    description: `Publish attempt ${nextRetryCount}/${maxRetries} failed with transient error: ${errorMsg}. Rescheduled with exponential backoff for ${nextScheduledFor.toISOString()}`,
                    relatedPost: post._id,
                });
            } catch (logErr) {
                console.warn("⚠️ [PUBLISHER] Failed to write retry ActivityLog:", logErr);
            }

            return {
                success: false,
                postId: post._id.toString(),
                error: errorMsg,
                retried: true,
                retryCount: nextRetryCount,
                nextRetryAt: nextScheduledFor
            };
        }

        console.error(`❌ [PUBLISHER] Failed to publish post ${post._id}:`, errorMsg);

        // Update Post model status and per-platform failed reason
        post.status = "failed";
        post.failedReason = errorMsg;

        if (!post.platformDetails) {
            post.platformDetails = {};
        }
        for (const acc of targetedAccounts) {
            if (!post.platformDetails[acc.platform]) {
                post.platformDetails[acc.platform] = {};
            }
            post.platformDetails[acc.platform].status = "failed";
            post.platformDetails[acc.platform].failedReason = errorMsg;
        }

        await post.save();

        try {
            await ActivityLog.create({
                user: post.user,
                actionType: "POST_FAILED",
                description: `Failed to publish post: ${errorMsg}`,
                relatedPost: post._id,
            });
        } catch (logErr) {
            console.warn("⚠️ [PUBLISHER] Failed to write failure ActivityLog:", logErr);
        }

        return {
            success: false,
            postId: post._id.toString(),
            error: errorMsg
        };
    }
}

// Backward-compatible export
export const socialPublishingService = {
    publishPost,
    reconcilePost
};
