import { Router } from "express";
import { fillTemplate, planPosts, rewriteText, tailorForPlatforms } from "../controllers/aiController.js";
import { protect } from "../middlewares/authMiddleware.js";

const aiRouter = Router();

aiRouter.use(protect);
aiRouter.post("/rewrite", rewriteText);
aiRouter.post("/tailor", tailorForPlatforms);
aiRouter.post("/plan", planPosts);
aiRouter.post("/template", fillTemplate);

export default aiRouter;
