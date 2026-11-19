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

const connectDB = async () => {
    try {
        if (process.env.NODE_ENV === "test" && !process.env.MONGODB_URL) {
            console.warn("⚠️ [DB] Test environment detected without MONGODB_URL. Skipping direct DB connection.");
            return;
        }
        const mongoUri = process.env.MONGODB_URL;
        if (!mongoUri) {
            throw new Error("MongoDB connection URI is missing. Please set MONGODB_URL in your .env file.");
        }
        mongoose.connection.on("connected", () => {
            console.log('MongoDB connected');
        });
        mongoose.connection.on("error", (err) => {
            console.error('⚠️ [DB] MongoDB connection error:', err?.message || err);
        });
        mongoose.connection.on("disconnected", () => {
            console.warn('⚠️ [DB] MongoDB disconnected.');
        });
        await mongoose.connect(mongoUri);
    } catch (error: any) {
        console.error("MongoDB Connection Error:", error.message || error);
        if (process.env.NODE_ENV !== "test") {
            process.exit(1);
        }
    }
}

export default connectDB;