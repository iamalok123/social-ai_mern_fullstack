import multer from "multer";

const storage = multer.memoryStorage();

// Memory-safe upload bounds to prevent Render 512MB RAM Linux OOM crashes
export const upload = multer({
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024, // 50 MB max per single video file
        files: 10                    // Max 10 files per request
    },
    fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith("image/") && !file.mimetype.startsWith("video/")) {
            return cb(new Error("Unsupported file type. Only images and videos are allowed."));
        }
        cb(null, true);
    }
});