import type { Channel, ChannelSlug } from "./types";

export const CHANNELS: Channel[] = [
    {
        slug: "x",
        platformId: "twitter",
        name: "X",
        color: "sky",
        limits: { characters: 280, media: 4 },
        formats: "Posts",
        menuText: "Short posts with a live character count",
        headline: "Say it in 280, right on time",
        intro: "Write, check and schedule posts for X, with a counter that counts the way X does.",
        samplePost: "We rebuilt our onboarding from scratch.\n\nHalf the steps, twice the coffee. See what changed: https://example.com/onboarding #buildinpublic",
        tools: [
            { icon: "link", title: "Links counted properly", text: "Every link counts as 23 characters, the same way X counts it." },
            { icon: "image", title: "Up to 4 images", text: "Add images and check how the grid looks before it goes out." },
            { icon: "sparkles", title: "Captions from a prompt", text: "Describe the post, pick a tone and edit the result." },
        ],
        faqs: [
            { question: "Do links use up my character limit?", answer: "Each link counts as 23 characters, however long it is. The counter already takes that into account." },
            { question: "Can I schedule threads?", answer: "Not yet. You can schedule single posts with text, images or video." },
        ],
    },
    {
        slug: "linkedin",
        platformId: "linkedin",
        name: "LinkedIn",
        color: "violet",
        limits: { characters: 3000, media: 10 },
        formats: "Posts",
        menuText: "Longer posts with a first comment",
        headline: "Show up on LinkedIn without living there",
        intro: "Draft longer posts, see where they get cut off, and schedule them for the working day.",
        samplePost: "Three things I'd tell myself before my first launch:\n\n1. Ship the small version.\n2. Talk to users before you build the big one.\n3. Celebrate anyway.\n\nWhat would you add?",
        tools: [
            { icon: "message", title: "First comment", text: "Write the first comment with the post, so your link is ready when it goes out." },
            { icon: "link", title: "Link preview on or off", text: "Choose whether a link shows its preview card." },
            { icon: "eye", title: "See the hook", text: "Check which part of the post shows before \"see more\"." },
        ],
        faqs: [
            { question: "How long can a LinkedIn post be?", answer: "Up to 3,000 characters. The composer shows a live count and tells you when you go over." },
            { question: "Can I add a first comment?", answer: "Yes. Write it with the post and it's published along with it." },
        ],
    },
    {
        slug: "instagram",
        platformId: "instagram",
        name: "Instagram",
        color: "pink",
        limits: { characters: 2200, media: 10 },
        formats: "Posts, Reels, Stories",
        menuText: "Posts, carousels, Reels and Stories",
        headline: "Plan the feed, the Reel and the Story",
        intro: "Set up each Instagram format in one place and check it before your followers do.",
        samplePost: "Slow mornings, strong coffee. ☕\n\nOur new house blend lands on Friday. Who's in?\n\n#coffee #smallbusiness",
        tools: [
            { icon: "video", title: "Three formats", text: "Schedule feed posts, Reels and Stories, including carousels of up to 10 items." },
            { icon: "users", title: "Collaborators", text: "Invite collaborators and mark paid partnerships as you schedule." },
            { icon: "sparkles", title: "Audio for Reels", text: "Search for audio and balance it against your video's own sound." },
        ],
        faqs: [
            { question: "Can I post text only?", answer: "No. Instagram needs at least one image or video, and the composer reminds you if it's missing." },
            { question: "Which formats can I schedule?", answer: "Feed posts, carousels, Reels and Stories." },
        ],
    },
    {
        slug: "facebook",
        platformId: "facebook",
        name: "Facebook",
        color: "coral",
        limits: { characters: 63206, media: 10 },
        formats: "Posts, Reels, Stories",
        menuText: "Page posts, Reels and Stories",
        headline: "Keep your Facebook Page lively",
        intro: "Schedule Page posts, Reels and Stories alongside everything else you publish.",
        samplePost: "We're open late this Thursday! 🎉\n\nCome by after work for live music, new prints and something sweet from the bakery next door.",
        tools: [
            { icon: "video", title: "Three formats", text: "Choose a feed post, a Reel or a Story when you schedule." },
            { icon: "image", title: "Up to 10 images", text: "Add a set of photos and preview the layout." },
            { icon: "calendar", title: "One calendar", text: "See Page posts next to your other networks and drag them to a new day." },
        ],
        faqs: [
            { question: "Which Facebook formats are supported?", answer: "Feed posts, Reels and Stories." },
            { question: "How many images can I add?", answer: "Up to 10 images in one post, or one video." },
        ],
    },
    {
        slug: "youtube",
        platformId: "youtube",
        name: "YouTube",
        color: "sun",
        limits: { characters: 5000, media: 1 },
        formats: "Videos, Shorts",
        menuText: "Videos and Shorts with full details",
        headline: "Upload once, publish on schedule",
        intro: "Prepare titles, descriptions and settings for videos and Shorts ahead of time.",
        samplePost: "How we print a poster by hand\n\nFrom sketch to final pull in under five minutes. Tell us what you'd like to see next.\n\n#screenprint #studio",
        tools: [
            { icon: "video", title: "Videos and Shorts", text: "Mark an upload as a Short and preview it that way." },
            { icon: "board", title: "Playlists and categories", text: "Put a video in the right playlist before it goes live." },
            { icon: "lock", title: "Visibility settings", text: "Choose public, unlisted or private, and set the audience." },
        ],
        faqs: [
            { question: "Can I set a custom thumbnail?", answer: "Yes for standard videos. YouTube doesn't accept custom thumbnails for Shorts through its publishing service." },
            { question: "Does the text become the description?", answer: "Yes. The title is a separate field, and the description can be up to 5,000 characters." },
        ],
    },
];

export const getChannel = (slug: string | undefined): Channel | undefined =>
    CHANNELS.find((channel) => channel.slug === slug);

export const channelBySlug = Object.fromEntries(
    CHANNELS.map((channel) => [channel.slug, channel]),
) as Record<ChannelSlug, Channel>;
