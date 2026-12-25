import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddleware.js";
import { User } from "../models/User.js";
import { sanitizeCreatorProfile } from "../services/ai/creatorProfile.js";

const profileResponse = (user: any) => ({
    creatorProfile: user?.creatorProfile ?? null,
    needsOnboarding: user?.onboardingStatus === "pending"
});

// Get the creator profile
// GET /api/profile
export const getProfile = async (req: AuthRequest, res: Response): Promise<void> => {
    res.json(profileResponse(req.user));
};

// Save the creator profile, or skip the first-time questions
// PUT /api/profile
export const updateProfile = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const changes = req.body?.skip === true
            ? { onboardingStatus: "skipped" as const }
            : { creatorProfile: sanitizeCreatorProfile(req.body), onboardingStatus: "done" as const };
        const user = await User.findByIdAndUpdate(req.user._id, { $set: changes }, { returnDocument: "after" });
        if (!user) {
            res.status(404).json({ message: "User not found." });
            return;
        }
        res.json(profileResponse(user));
    } catch (error: any) {
        console.error("Update Profile Error:", error);
        res.status(500).json({ message: "Your answers could not be saved. Please try again." });
    }
};
