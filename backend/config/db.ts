import dns from "node:dns";
import mongoose from "mongoose";

// Guard DNS server overriding so it only executes when not in production or when explicitly enabled via an environment flag
try {
    if (process.env.NODE_ENV !== "production" || process.env.OVERRIDE_DNS === "true") {
        dns.setServers(["8.8.8.8", "8.8.4.4"]);
    }
} catch (dnsErr) {
    console.warn("⚠️ [DNS] Failed to set custom DNS servers, using default system resolver:", dnsErr);
}

let listenersAttached = false;
let retryTimer: NodeJS.Timeout | null = null;

const connectDB = async (attempt = 0): Promise<void> => {
    try {
        if (process.env.NODE_ENV === "test" && !process.env.MONGODB_URL) {
            console.warn("⚠️ [DB] Test environment detected without MONGODB_URL. Skipping direct DB connection.");
            return;
        }

        const mongoUri = process.env.MONGODB_URL;
        if (!mongoUri) {
            console.error("❌ [DB] MongoDB connection URI is missing. Please set MONGODB_URL in your .env file.");
            if (process.env.NODE_ENV !== "test") {
                process.exit(1);
            }
            return;
        }

        if (!listenersAttached) {
            listenersAttached = true;
            mongoose.connection.on("connected", () => {
                console.log("MongoDB connected");
            });
            mongoose.connection.on("error", (err) => {
                console.error("⚠️ [DB] MongoDB connection error:", err?.message || err);
            });
            mongoose.connection.on("disconnected", () => {
                console.warn("⚠️ [DB] MongoDB disconnected.");
            });
        }

        if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2) {
            return;
        }

        await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 10000,
        });

        if (retryTimer) {
            clearTimeout(retryTimer);
            retryTimer = null;
        }
    } catch (error: any) {
        console.error(`MongoDB Connection Error (attempt ${attempt + 1}):`, error?.message || error);
        if (process.env.NODE_ENV !== "test") {
            const backoffMs = Math.min(30000, 5000 * Math.pow(2, attempt));
            console.warn(`🔄 [DB] Retrying MongoDB connection in ${backoffMs / 1000}s...`);
            retryTimer = setTimeout(() => {
                void connectDB(attempt + 1);
            }, backoffMs);
            retryTimer.unref();
        }
    }
};

export default connectDB;