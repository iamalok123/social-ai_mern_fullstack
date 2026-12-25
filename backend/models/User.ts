import mongoose from "mongoose";

// Answers from the first-time questions. They are added to every AI request.
const creatorProfileSchema = new mongoose.Schema({
    role: { type: String },
    niche: { type: String },
    audience: { type: String },
    goals: [{ type: String }],
    platforms: [{ type: String }],
    tones: [{ type: String }],
    about: { type: String },
    avoid: { type: String },
    language: { type: String },
    weeklyGoal: { type: Number, min: 1, max: 50 }
}, { _id: false });

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String
    },
    name: {
        type: String,
        required: true
    },
    authProvider: {
        type: String,
        enum: ["email", "google"],
        default: "email"
    },
    picture: {
        type: String
    },
    zernioProfileId: {
        type: String
    },
    creatorProfile: {
        type: creatorProfileSchema
    },
    // "pending" is set only when an account is created, so existing accounts are never interrupted
    onboardingStatus: {
        type: String,
        enum: ["pending", "done", "skipped"]
    }
}, { timestamps: true });

export const User = mongoose.model('User', userSchema)