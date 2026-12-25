import "dotenv/config";
import express, { NextFunction, Request, Response } from 'express';
import cors from "cors";
import rateLimit from "express-rate-limit";
import connectDB from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import socialAuthRouter from "./routes/socialAuthRoutes.js";
import accountRouter from "./routes/accountRoutes.js";
import postRouter from "./routes/postRoutes.js";
import activityRouter from "./routes/activityRoutes.js";
import ideaRouter from "./routes/ideaRoutes.js";
import profileRouter from "./routes/profileRoutes.js";
import aiRouter from "./routes/aiRoutes.js";
import platformRouter from "./routes/platformRoutes.js";
import "./services/social/index.js";
import { initScheduler, stopScheduler } from "./services/schedulerService.js";
import { initMediaCleanupScheduler, stopMediaCleanupScheduler } from "./services/mediaCleanupService.js";
import { getHealth, getHealthLive, getHealthReady } from "./controllers/healthController.js";
import { securityHeadersMiddleware } from "./middlewares/securityHeadersMiddleware.js";
import mongoose from "mongoose";

const app = express();

// Trust the first reverse proxy hop (Render / Cloudflare) so express-rate-limit
// and req.ip accurately identify client IPs via X-Forwarded-For without ValidationError
app.set("trust proxy", 1);

// Disable Express fingerprinting header
app.disable("x-powered-by");

// HTTP Security Headers (Defensive Hardening per Cloudflare Security Guidelines)
app.use(securityHeadersMiddleware);

// Middleware
const allowedOrigins = [
    process.env.FRONTEND_URL,
    "http://localhost:5173",
    "http://localhost:3000",
    "https://social-ai-v69.vercel.app",
].filter(Boolean).map((o) => (o as string).replace(/\/$/, "")) as string[];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const sanitizedOrigin = origin.replace(/\/$/, "");
        if (allowedOrigins.includes(sanitizedOrigin) || /\.vercel\.app$/.test(sanitizedOrigin)) {
            return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"), false);
    },
    credentials: true,
}));

// Rate Limiting (Increased threshold to safely support legitimate polling and multi-tab usage)
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500,                  // 500 requests per window per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,                   // 20 auth attempts per window per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many authentication attempts, please try again later." },
});

const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 60,                   // 60 AI requests per window per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "You have used the AI a lot in a short time. Please wait a few minutes." },
});

// Health Check Endpoints (placed before rate limiter for orchestrators, external pingers & uptime monitors)
app.get('/health', getHealth);
app.get('/health/live', getHealthLive);
app.get('/health/ready', getHealthReady);

app.use(generalLimiter);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

const port = process.env.PORT || 3000;

app.get('/', (_req: Request, res: Response) => {
    res.send('Server is Live!');
});

app.use("/api/auth", authLimiter, authRouter);
app.use("/api/oauth", socialAuthRouter);
app.use("/api/accounts", accountRouter);
app.use("/api/posts", postRouter);
app.use("/api/platforms", platformRouter);
app.use("/api/ideas", ideaRouter);
app.use("/api/activity", activityRouter);
app.use("/api/profile", profileRouter);
app.use("/api/ai", aiLimiter, aiRouter);

// Global Error Handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Global Error Handler caught:", err?.message || err);

    if (err?.message === "CORS origin not allowed") {
        res.status(403).json({ message: "CORS origin not allowed" });
        return;
    }

    if (err?.name === "CastError") {
        res.status(400).json({ message: "Invalid resource identifier" });
        return;
    }

    if (err?.name === "ValidationError") {
        res.status(400).json({ message: err?.message || "Validation error" });
        return;
    }

    if (err?.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({ message: "That file is too large. Files sent this way can be up to 10 MB." });
        return;
    }

    const statusCode = err?.status || err?.statusCode || 500;
    res.status(statusCode).json({ message: err?.response?.data?.message || err?.message || "Internal Server Error" });
});

if (process.env.NODE_ENV !== "test") {
    // Bind HTTP server immediately so Render/cloud health probes succeed without waiting on DB cold-start
    const server = app.listen(port, (error?: Error & { code?: string }) => {
        // Express reports a failed start here too, for example when another program uses the port
        if (error) {
            console.error(error.code === "EADDRINUSE"
                ? `Port ${port} is already used by another program. Stop that program or set another PORT, then start again.`
                : `The server could not start: ${error.message}`);
            process.exit(1);
        }
        console.log(`Server is running at http://localhost:${port}`);
    });

    // Connect to MongoDB asynchronously with built-in retry resilience
    void connectDB();

    // Initialize Schedulers (both safely check mongoose.connection.readyState === 1 before running)
    initScheduler();
    initMediaCleanupScheduler();

    const gracefulShutdown = async (signal: string) => {
        console.log(`Received ${signal}. Starting graceful shutdown...`);
        stopScheduler();
        stopMediaCleanupScheduler();
        server.close(async () => {
            console.log("HTTP server closed.");
            try {
                await mongoose.connection.close(false);
                console.log("MongoDB connection closed.");
            } catch (closeErr) {
                console.error("Error closing MongoDB connection:", closeErr);
            }
            process.exit(0);
        });

        setTimeout(() => {
            console.error("Graceful shutdown timeout exceeded. Forcing exit.");
            process.exit(1);
        }, 10000).unref();
    };

    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

export default app;
