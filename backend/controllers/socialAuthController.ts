import { Request, Response } from "express";
import zernio from "../config/zernio.js";
import { User } from "../models/User.js";
import { Account } from "../models/Account.js";
import { AuthRequest } from "../middlewares/authMiddleware.js";


// Helper to ensure user has a dedicated Zernio Profile.
const getOrCreateZernioProfile = async (user: any): Promise<string> => {
    try {
        if (user?.zernioProfileId) {
            return user.zernioProfileId;
        }

        const profileName = `usr_${user._id}`;

        const result = await zernio.profiles.listProfiles();
        const data = result.data as any;
        const profiles: any[] = Array.isArray(data) ? data : data?.profiles || data?.data || [];

        // Check if an isolated profile for this specific user exists
        const existingProfile = profiles.find(
            (p: any) => p.name === profileName || p.name === `${user.name || user.email}'s workspace`
        );

        if (existingProfile) {
            const pid = existingProfile._id || existingProfile.id;
            await User.findByIdAndUpdate(user._id, { zernioProfileId: pid });
            return pid;
        }

        const createResult = await zernio.profiles.createProfile({
            body: { name: profileName } as any,
        });
        const created = (createResult.data as any)?.profile || createResult.data;

        const pid = created?._id || created?.id;
        if (!pid) {
            throw new Error('Failed to create Zernio Profile');
        }

        await User.findByIdAndUpdate(user._id, { zernioProfileId: pid });
        return pid;
    } catch (error) {
        console.error("Error creating or fetching Zernio profile:", error);
        throw error;
    }
}



// Generate OAuth Authorization URL
// GET /api/auth/:platform

export const generateAuthUrl = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { platform } = req.params;
        const profileId = await getOrCreateZernioProfile(req.user);

        const origin = req.headers.origin || process.env.FRONTEND_URL || "http://localhost:5173";
        let redirectUrl = `${origin}/accounts`;

        const queryParams: Record<string, any> = {
            profileId,
        };

        if (platform === "instagram") {
            // Direct Instagram Login vs Instagram via Facebook Page
            const method = req.query.loginMethod === "facebook_login" ? "facebook_login" : "instagram_login";
            queryParams.loginMethod = method;
            redirectUrl = `${origin}/accounts?loginMethod=${encodeURIComponent(method)}`;
        }

        queryParams.redirectUrl = redirectUrl;
        queryParams.redirect_url = redirectUrl;

        const result = await zernio.connect.getConnectUrl({
            path: { platform: platform as any },
            query: queryParams as any
        });

        const data = result.data as any;
        console.log("getConnectUrl response:", JSON.stringify(data, null, 2));

        const authUrl = data?.authUrl || data?.auth_url || data?.url;
        if (!authUrl) {
            throw new Error(`Failed to get connect url from zernio. Response: ${JSON.stringify(data)}`);
        }

        res.status(200).json({ url: authUrl });
    }
    catch (error: any) {
        res.status(500).json({ message: error?.message || "Internal Server Error" });
    }
};



// Sync connected accounts from Zernio into MongoDB
// GET /api/auth/sync
export const syncAccounts = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const profileId = await getOrCreateZernioProfile(req.user);
        const result = await zernio.accounts.listAccounts({
            query: { profileId } as any
        });

        const data = result.data as any;
        const zernioAccounts: any[] = data?.accounts || (Array.isArray(data) ? data : []);
        const supportedPlatforms = ["twitter", "linkedin", "facebook", "instagram", "youtube"];
        const syncedAccounts = [];

        for (const zAccount of zernioAccounts) {
            const zid = zAccount._id || zAccount.id;
            if (!zid) {
                console.warn("Skipping account with no ID:", zAccount);
                continue;
            }

            const rawPlatform = (zAccount.platform || zAccount.type || "").toLowerCase();
            const normalizedPlatform = supportedPlatforms.find((p) => rawPlatform.includes(p));

            if (!normalizedPlatform) {
                console.log(`Skipping unsupported platform: "${rawPlatform}"`);
                continue;
            }

            // Accurately determine loginMethod based on platform and connection method
            let loginMethod = "standard";
            if (normalizedPlatform === "instagram") {
                const zMeta = (zAccount.metadata || {}) as Record<string, any>;
                const explicitMethod = zMeta.loginMethod || zAccount.loginMethod || (req.query.loginMethod as string);
                const hasFbLinked = Boolean(
                    zMeta.selectedPageId ||
                    zMeta.selectedPageName ||
                    zAccount.facebookPageId ||
                    zAccount.pageId ||
                    explicitMethod === "facebook_login"
                );

                if (hasFbLinked || explicitMethod === "facebook_login") {
                    loginMethod = "facebook_login";
                } else {
                    loginMethod = "instagram_login";
                }
            }

            const isFbLinked = loginMethod === "facebook_login";

            const capabilities = {
                posting: true,
                analytics: true,
                catalogAudio: normalizedPlatform === "instagram" ? isFbLinked : true,
                paidPartnership: normalizedPlatform === "instagram" ? isFbLinked : true,
            };

            const account = await Account.findOneAndUpdate(
                { zernioAccountId: zid, user: req.user._id },
                {
                    user: req.user._id,
                    platform: normalizedPlatform,
                    handle: zAccount.username || zAccount.name || zAccount.handle || "Unknown",
                    zernioAccountId: zid,
                    status: "connected",
                    avatarUrl: zAccount.profilePicture || zAccount.avatarUrl || zAccount.picture || zAccount.profile_image_url,
                    loginMethod,
                    capabilities,
                    metadata: zAccount.metadata || {},
                },
                { upsert: true, returnDocument: 'after' }
            );
            syncedAccounts.push(account);
        }

        res.json(syncedAccounts);
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Failed to sync accounts" });
    }
}