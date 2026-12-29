import { Response } from "express";
import { AuthRequest } from "../middlewares/authMiddleware.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { Post } from "../models/Post.js";

// Get all activity
// GET /api/activity
export const getActivity = async (req:AuthRequest, res: Response): Promise<void> => {
    try {
        const activity = await ActivityLog.find({user: req.user._id}).sort
        ({createdAt: -1 }).limit(10).populate("relatedPost", "content");
        res.json(activity)
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Server error" });
    }
}

// One date for every published post. The streak and the weekly goal are counted from this.
// The activity log is kept when a post is deleted, so deleting never breaks a streak.
// GET /api/activity/history
export const getPublishHistory = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const logs = await ActivityLog.find({ user: req.user._id, actionType: "POST_PUBLISHED" })
            .sort({ createdAt: 1 }).select("createdAt relatedPost").lean();

        // Only the first entry of a post counts: later ones are edits of the same post
        const byPost = new Map<string, Date>();
        for (const log of logs as any[]) {
            const key = String(log.relatedPost ?? log._id);
            if (!byPost.has(key)) byPost.set(key, log.createdAt);
        }

        // Published posts from before the activity log existed
        const posts = await Post.find({ user: req.user._id, status: { $in: ["published", "partially_published"] } })
            .select("scheduledFor").lean();
        for (const post of posts as any[]) {
            const key = String(post._id);
            if (!byPost.has(key) && post.scheduledFor) byPost.set(key, post.scheduledFor);
        }

        res.json({ dates: [...byPost.values()].sort((a, b) => a.getTime() - b.getTime()) });
    } catch (error: any) {
        console.error("Publish History Error:", error);
        res.status(500).json({ message: "Your posting history could not be loaded." });
    }
};
