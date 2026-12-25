const MB = 1024 * 1024;

/** Largest files the media store accepts on its free plan. */
export const MAX_IMAGE_BYTES = 10 * MB;
export const MAX_VIDEO_BYTES = 100 * MB;

interface MediaFile {
    name: string;
    type: string;
    size: number;
}

/** Splits files into those that can be uploaded and those that are too large, with one message for the latter. */
export function sortBySize<T extends MediaFile>(files: T[]): { accepted: T[]; problem: string | null } {
    const limitFor = (file: T) => (file.type.startsWith("video/") ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES);
    const accepted = files.filter((file) => file.size <= limitFor(file));
    const tooLarge = files.filter((file) => file.size > limitFor(file));
    if (tooLarge.length === 0) return { accepted, problem: null };

    const [first] = tooLarge;
    const kind = first.type.startsWith("video/") ? "Videos" : "Pictures";
    const problem = tooLarge.length === 1
        ? `"${first.name}" is too large. ${kind} can be up to ${limitFor(first) / MB} MB.`
        : `${tooLarge.length} files are too large. Pictures can be up to ${MAX_IMAGE_BYTES / MB} MB and videos up to ${MAX_VIDEO_BYTES / MB} MB.`;
    return { accepted, problem };
}
