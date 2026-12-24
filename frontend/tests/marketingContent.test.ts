import { describe, it } from "node:test";
import assert from "node:assert";
import { readdirSync, readFileSync } from "node:fs";
import { CHANNELS } from "../src/marketing/content/channels.ts";
import { FEATURES, getFeature } from "../src/marketing/content/features.ts";
import { FOOTER_GROUPS, PUBLIC_PATHS } from "../src/marketing/content/navigation.ts";
import { measurePost } from "../src/marketing/composer/measure.ts";

const root = new URL("../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const x = CHANNELS.find((channel) => channel.slug === "x")!;

/** The upload route accepts 10 files, whatever the network allows. */
const UPLOAD_LIMIT = 10;

describe("Marketing content", () => {
    it("links only to pages that exist", () => {
        const known = new Set([...PUBLIC_PATHS, "/login"]);
        for (const link of FOOTER_GROUPS.flatMap((group) => group.links)) {
            assert.ok(known.has(link.to.split(/[?#]/)[0]), `Unknown link: ${link.to}`);
        }
    });

    it("lists every public page in the sitemap", () => {
        const paths = [...read("public/sitemap.xml").matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((match) => match[1]);
        assert.deepStrictEqual(paths.sort(), [...PUBLIC_PATHS].sort());
    });

    it("shows the same limits as the backend adapters", () => {
        for (const { platformId, limits } of CHANNELS) {
            const adapter = read(`../backend/services/social/platforms/${platformId}/${platformId}Service.ts`);
            const characters = Number(adapter.match(/maxCharacters: (\d+)/)?.[1]);
            const media = Number(adapter.match(/maxMediaCount: (\d+)/)?.[1]);
            assert.strictEqual(limits.characters, characters, platformId);
            assert.strictEqual(limits.media, Math.min(media, UPLOAD_LIMIT), platformId);
        }
    });

    it("makes no claims about things the product doesn't have", () => {
        const banned = /tiktok|pinterest|free trial|\d+-day|team seats?|approval workflow|\d+\+ reviews|thousands of|trusted by/i;
        for (const folder of ["content", "sections", "pages", "layout"]) {
            for (const file of readdirSync(new URL(`src/marketing/${folder}/`, root))) {
                assert.doesNotMatch(read(`src/marketing/${folder}/${file}`), banned, file);
            }
        }
    });

    it("has unique slugs and handles unknown ones", () => {
        assert.strictEqual(new Set(PUBLIC_PATHS).size, 2 + FEATURES.length + CHANNELS.length);
        assert.strictEqual(getFeature("nope"), undefined);
    });
});

describe("Composer character count", () => {
    it("handles empty text, the exact limit and one over", () => {
        assert.deepStrictEqual(measurePost("", x), { count: 0, limit: 280, over: 0 });
        assert.strictEqual(measurePost("a".repeat(280), x).over, 0);
        assert.strictEqual(measurePost("a".repeat(281), x).over, 1);
    });

    it("counts links as 23 and emoji as 2 on X only", () => {
        const link = "https://example.com/a/very/long/address/that/keeps/going";
        assert.strictEqual(measurePost(link, x).count, 23);
        assert.strictEqual(measurePost("🎉", x).count, 2);
        assert.strictEqual(measurePost(link, CHANNELS[1]).count, link.length);
    });

    it("keeps every sample post within its network's limit", () => {
        for (const channel of CHANNELS) assert.strictEqual(measurePost(channel.samplePost, channel).over, 0, channel.name);
    });
});
