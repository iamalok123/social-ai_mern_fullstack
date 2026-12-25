/** Files above this size are sent in parts, so a dropped connection costs one part and not the whole video. */
export const PART_SIZE = 20 * 1024 * 1024;

/** Byte ranges of a file, end not included */
export const splitIntoParts = (size: number, partSize = PART_SIZE): [number, number][] =>
    Array.from({ length: Math.max(1, Math.ceil(size / partSize)) }, (_, index) => [index * partSize, Math.min(size, (index + 1) * partSize)]);

/** Runs jobs with a limited number at a time and keeps the order of the results. */
export async function mapLimited<T, R>(items: T[], limit: number, job: (item: T, index: number) => Promise<R>): Promise<R[]> {
    const results = new Array<R>(items.length);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            results[index] = await job(items[index], index);
        }
    }));
    return results;
}
