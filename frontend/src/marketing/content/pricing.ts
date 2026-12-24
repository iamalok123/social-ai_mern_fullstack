import type { Faq, IconName } from "./types";

export const PRICING: { title: string; text: string; included: { icon: IconName; label: string }[] } = {
    title: "Free. All of it.",
    text: "Everything is free to use today. No card needed.",
    included: [
        { icon: "users", label: "All five networks" },
        { icon: "calendar", label: "Scheduling" },
        { icon: "sparkles", label: "AI captions and images" },
        { icon: "eye", label: "Live previews" },
        { icon: "board", label: "Ideas board" },
        { icon: "hash", label: "Hashtag vault" },
        { icon: "download", label: "Calendar export" },
        { icon: "check", label: "Post results" },
    ],
};

export const PRICING_FAQS: Faq[] = [
    { question: "Do I need a card to sign up?", answer: "No. You need an email address and a password, or a Google account." },
    { question: "Are there paid plans?", answer: "Not today. There's one version and everyone gets all of it." },
    { question: "Do the networks have their own limits?", answer: "Yes. Each network sets its own rules for text and media, drawn to scale above." },
];
