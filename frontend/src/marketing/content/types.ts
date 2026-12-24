export type ChannelSlug = "x" | "linkedin" | "instagram" | "facebook" | "youtube";
export type FeatureSlug = "publish" | "create" | "ideas" | "previews";
export type PopColor = "coral" | "violet" | "sun" | "sky" | "mint" | "pink";
export type IconName =
    | "board" | "sparkles" | "eye" | "calendar" | "hash" | "shuffle" | "message"
    | "clock" | "move" | "download" | "link" | "image" | "video" | "check" | "users" | "lock";

export interface TextItem {
    title: string;
    text: string;
}

export interface IconItem extends TextItem {
    icon: IconName;
}

export interface Faq {
    question: string;
    answer: string;
}

export interface Channel {
    slug: ChannelSlug;
    /** Matches platformId in the backend adapters. */
    platformId: "twitter" | "linkedin" | "instagram" | "facebook" | "youtube";
    name: string;
    color: PopColor;
    limits: { characters: number; media: number };
    formats: string;
    menuText: string;
    headline: string;
    intro: string;
    samplePost: string;
    tools: IconItem[];
    faqs: Faq[];
}

export interface Feature {
    slug: FeatureSlug;
    name: string;
    color: PopColor;
    icon: IconName;
    menuText: string;
    /** Used by the home page panel. */
    cardTitle: string;
    cardText: string;
    /** Used by the feature page. */
    headline: string;
    intro: string;
    benefits: IconItem[];
    details: TextItem[];
    faqs: Faq[];
}
