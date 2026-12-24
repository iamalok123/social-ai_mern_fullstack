import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { postValidationMiddleware } from "../middlewares/postValidationMiddleware.js";
import { deletePost, getDashboardAnalytics, getPostAnalytics, getPosts, schedulePost, getSignedUploadUrl, reschedulePost } from "../controllers/postController.js";
import { deleteGeneration, generatePost, getGenerations, generateCaptionVariations } from "../controllers/generationController.js";
import { upload } from "../config/multer.js";
import { evaluateScheduledPosts } from "../services/schedulerService.js";
import { editYoutubePostDescription } from "../services/social/platforms/youtube/youtubeController.js";

const postRouter = express.Router();

postRouter.get('/cron-trigger', async (_req, res) => {
    try {
        const result = await evaluateScheduledPosts();
        res.status(200).json({ status: "ok", result, timestamp: new Date() });
    } catch (error: any) {
        res.status(500).json({ status: "error", message: error?.message });
    }
});

postRouter.get('/', protect, getPosts);
postRouter.get('/analytics/summary', protect, getDashboardAnalytics);
postRouter.get('/:id/analytics', protect, getPostAnalytics);
postRouter.delete('/:id', protect, deletePost);
postRouter.patch('/:id/reschedule', protect, reschedulePost);
postRouter.post('/:id/youtube/edit', protect, editYoutubePostDescription);
postRouter.get('/generations', protect, getGenerations);
postRouter.delete('/generations/:id', protect, deleteGeneration);
postRouter.post('/signed-upload-url', protect, getSignedUploadUrl);
postRouter.post('/', protect, upload.array("media", 10), postValidationMiddleware, schedulePost);
postRouter.post('/generate', protect, generatePost);
postRouter.post('/generate-variations', protect, generateCaptionVariations);

export default postRouter;
