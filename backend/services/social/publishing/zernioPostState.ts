import { Account } from "../../../models/Account.js";

/** Longest we wait for one Zernio call. The request id makes a later retry safe. */
export const ZERNIO_TIMEOUT_MS = 90 * 1000;

const PENDING = new Set(["pending", "publishing", "processing", "scheduled", "draft"]);

type PlatformState = "publishing" | "published" | "failed";
export type PostState = PlatformState | "partially_published";

export async function withTimeout<T>(work: Promise<T>, ms: number = ZERNIO_TIMEOUT_MS): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(
            () => reject(Object.assign(new Error("Publishing request timeout"), { code: "ETIMEDOUT" })),
            ms
        );
    });
    try {
        return await Promise.race([work, timeout]);
    } finally {
        clearTimeout(timer);
    }
}

export const reportsOf = (zernioPost: any): any[] =>
    Array.isArray(zernioPost?.platforms) ? zernioPost.platforms : [];

const detailsFor = (post: any, platform: string): any => {
    if (!post.platformDetails) post.platformDetails = {};
    if (!post.platformDetails[platform]) post.platformDetails[platform] = {};
    return post.platformDetails[platform];
};

export const markPlatformFailed = (post: any, platform: string, reason: string): void => {
    const details = detailsFor(post, platform);
    details.status = "failed";
    details.failedReason = reason;
};

/** A report without a status says nothing by itself, so the post's own status decides. */
const stateOfReport = (report: any, postStatus: unknown): PlatformState => {
    const status = report?.status ?? postStatus;
    if (status === "failed") return "failed";
    return PENDING.has(status as string) ? "publishing" : "published";
};

/**
 * Copies what Zernio reports onto our post and returns the post's new status.
 * A network that is still working stays "publishing"; it is never counted as published early.
 */
export const applyZernioPost = (post: any, zernioPost: any): PostState => {
    const reports = reportsOf(zernioPost);
    const zernioId = zernioPost?._id || zernioPost?.id;
    const states: PlatformState[] = [];
    const reasons: string[] = [];

    for (const platform of post.platforms) {
        const details = detailsFor(post, platform);
        const own = reports.filter((report) => report?.platform === platform);

        // Never sent (for example the channel is not connected): keep the failure we recorded.
        if (own.length === 0 && details.status === "failed") {
            states.push("failed");
            reasons.push(`${platform}: ${details.failedReason}`);
            continue;
        }

        const ownStates = own.length > 0
            ? own.map((report) => stateOfReport(report, zernioPost?.status))
            : [stateOfReport(null, zernioPost?.status)];
        const state: PlatformState = ownStates.includes("publishing")
            ? "publishing"
            : ownStates.includes("published") ? "published" : "failed";
        states.push(state);

        details.status = state;
        details.publishedPostId = zernioId;
        if (state === "failed") {
            details.failedReason = own.find((report) => report.errorMessage)?.errorMessage || "Publishing failed on this platform";
            reasons.push(`${platform}: ${details.failedReason}`);
            continue;
        }

        details.failedReason = undefined;
        if (state === "published") {
            const live = own.find((report) => report.platformPostUrl) || own[0];
            details.publishedAt = live?.publishedAt ? new Date(live.publishedAt) : details.publishedAt || new Date();
            if (live?.platformPostUrl) details.platformPostUrl = live.platformPostUrl;
        }
    }

    post.zernioPostId = zernioId;
    if (states.includes("publishing")) post.status = "publishing";
    else if (!states.includes("failed")) post.status = "published";
    else post.status = states.includes("published") ? "partially_published" : "failed";
    post.failedReason = reasons.length > 0 ? reasons.join(" · ") : undefined;
    return post.status;
};

/** Marks only the accounts whose own sign-in expired, as named by Zernio. */
export const disconnectExpiredAccounts = async (post: any, zernioPost: any): Promise<void> => {
    for (const report of reportsOf(zernioPost)) {
        if (report?.status !== "failed" || report.errorCategory !== "auth_expired") continue;
        const accountId = typeof report.accountId === "string" ? report.accountId : report.accountId?._id;
        await Account.updateMany(
            { user: post.user, platform: report.platform, ...(accountId ? { zernioAccountId: accountId } : {}) },
            { status: "disconnected" }
        );
    }
};

/** Makes a post ready to be sent again as a new Zernio post. */
export const resetPublishState = (post: any): void => {
    post.zernioPostId = undefined;
    post.publishKey = undefined;
    post.publishStartedAt = undefined;
    post.retryCount = 0;
    post.failedReason = undefined;
    for (const platform of post.platforms ?? []) {
        const details = post.platformDetails?.[platform];
        if (!details) continue;
        details.status = "pending";
        details.failedReason = undefined;
        details.publishedPostId = undefined;
    }
};
