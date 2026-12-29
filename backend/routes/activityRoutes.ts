import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { getActivity, getPublishHistory } from "../controllers/activityController.js";

const activityRouter = express.Router();

activityRouter.get('/', protect, getActivity)
activityRouter.get('/history', protect, getPublishHistory)

export default activityRouter;