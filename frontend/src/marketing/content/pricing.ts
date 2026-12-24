import type { Faq } from "./types";

export const PRICING = {
    title: "Free. That's the whole table.",
    text: "Everything in Social AI is free to use today. If that ever changes, this is the page that will say so.",
    included: [
        "All five networks",
        "Scheduling and calendar",
        "AI captions and images",
        "Live previews",
        "Ideas board",
        "Hashtag vault",
        "Calendar export",
        "Published post results, when your network reports them",
    ],
};

export const PRICING_FAQS: Faq[] = [
    { question: "Do I need a card to sign up?", answer: "No. You need an email address and a password, or a Google account." },
    { question: "Are there paid plans?", answer: "Not today. There's one version and everyone gets all of it." },
    { question: "Do the networks have their own limits?", answer: "Yes. Each network sets its own rules for text and media, shown in the table above." },
];
