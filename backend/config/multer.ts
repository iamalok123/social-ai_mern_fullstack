import multer from "multer";

const storage = multer.memoryStorage();

// Files sent here are held in memory, and the free server has 512 MB. The app itself uploads straight to
// Cloudinary, whose free plan accepts pictures up to 10 MB.
export const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB per file
        files: 10                    // Max 10 files per request
    },
    fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith("image/") && !file.mimetype.startsWith("video/")) {
            return cb(new Error("Unsupported file type. Only images and videos are allowed."));
        }
        cb(null, true);
    }
});