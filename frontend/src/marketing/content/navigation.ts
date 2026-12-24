import { CHANNELS } from "./channels.ts";
import { FEATURES } from "./features.ts";

export const SIGNUP_PATH = "/login?mode=signup";
export const LOGIN_PATH = "/login";
export const PRICING_PATH = "/pricing";

export const featurePath = (slug: string) => `/features/${slug}`;
export const channelPath = (slug: string) => `/channels/${slug}`;

/** Every public page. The sitemap and the link tests rely on this list. */
export const PUBLIC_PATHS: string[] = [
    "/",
    PRICING_PATH,
    ...FEATURES.map((feature) => featurePath(feature.slug)),
    ...CHANNELS.map((channel) => channelPath(channel.slug)),
];

export const FOOTER_GROUPS = [
    { title: "Features", links: FEATURES.map((feature) => ({ label: feature.name, to: featurePath(feature.slug) })) },
    { title: "Channels", links: CHANNELS.map((channel) => ({ label: channel.name, to: channelPath(channel.slug) })) },
    {
        title: "Product",
        links: [
            { label: "Pricing", to: PRICING_PATH },
            { label: "Questions", to: "/#questions" },
            { label: "Log in", to: LOGIN_PATH },
            { label: "Start free", to: SIGNUP_PATH },
        ],
    },
];
