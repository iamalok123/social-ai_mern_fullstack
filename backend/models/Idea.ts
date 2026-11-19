import mongoose from "mongoose";

const ideaSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: "",
    },
    columnId: {
        type: String,
        required: true,
        default: "backlog",
    },
    images: [{
        type: String,
    }],
    tags: [{
        type: String,
    }],
}, { timestamps: true });

// Compound index for querying user Kanban boards by column and creation date
ideaSchema.index({ user: 1, columnId: 1, createdAt: -1 });

export const Idea = mongoose.model("Idea", ideaSchema);
