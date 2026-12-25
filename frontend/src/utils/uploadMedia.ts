import axios from "axios";
import { api, API_PATHS } from "../api/axios";
import { mapLimited, splitIntoParts } from "./parallel";

const PARALLEL_FILES = 3;
const TRIES_PER_PART = 3;

interface UploadPermit {
    signature: string;
    timestamp: number;
    apiKey: string;
    cloudName: string;
    folder: string;
}

const worthRetrying = (error: any) => !error?.response || error.response.status >= 500 || error.response.status === 429;

async function uploadFile(file: File, permit: UploadPermit, onProgress: (sent: number) => void): Promise<string> {
    const url = `https://api.cloudinary.com/v1_1/${permit.cloudName}/${file.type.startsWith("video/") ? "video" : "image"}/upload`;
    const parts = splitIntoParts(file.size);
    const uploadId = crypto.randomUUID();
    let result: any = null;

    for (const [start, end] of parts) {
        const body = new FormData();
        body.append("file", parts.length > 1 ? file.slice(start, end) : file, file.name);
        body.append("api_key", permit.apiKey);
        body.append("timestamp", String(permit.timestamp));
        body.append("signature", permit.signature);
        body.append("folder", permit.folder);
        const headers = parts.length > 1
            ? { "X-Unique-Upload-Id": uploadId, "Content-Range": `bytes ${start}-${end - 1}/${file.size}` }
            : undefined;

        for (let attempt = 1; ; attempt++) {
            try {
                const { data } = await axios.post(url, body, {
                    headers,
                    onUploadProgress: ({ loaded }) => onProgress(Math.min(end, start + loaded)),
                });
                result = data;
                break;
            } catch (error) {
                if (attempt >= TRIES_PER_PART || !worthRetrying(error)) throw error;
                await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
            }
        }
        onProgress(end);
    }
    if (!result?.secure_url) throw new Error("The upload did not finish.");
    return result.secure_url;
}

/** Uploads files straight to the media store, three at a time. Reports one figure from 0 to 100 for all of them. */
export async function uploadMedia(files: File[], onProgress: (percent: number) => void): Promise<string[]> {
    if (files.length === 0) return [];
    const { data: permit } = await api.post<UploadPermit>(API_PATHS.POSTS.SIGNED_UPLOAD_URL);
    const total = files.reduce((sum, file) => sum + file.size, 0) || 1;
    const sent = files.map(() => 0);
    return mapLimited(files, PARALLEL_FILES, (file, index) =>
        uploadFile(file, permit, (bytes) => {
            sent[index] = bytes;
            onProgress(Math.min(100, Math.round((sent.reduce((sum, value) => sum + value, 0) / total) * 100)));
        }),
    );
}

export const uploadError = (error: any): string =>
    error?.response?.data?.error?.message || error?.response?.data?.message || "The upload did not finish. Check your connection and try again.";
