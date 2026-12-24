import type { Feature } from "./types";

export const FEATURES: Feature[] = [
    {
        slug: "ideas",
        name: "Ideas",
        color: "sun",
        icon: "board",
        menuText: "Keep every idea on one board",
        cardTitle: "Catch ideas before they escape",
        cardText: "Drop thoughts on a board, move them along, and turn the good ones into posts.",
        headline: "A home for every half-formed idea",
        intro: "Collect ideas on a simple board and move them from rough note to ready to post.",
        benefits: [
            { icon: "board", title: "Three clear stages", text: "Backlog, In Progress and Ready to Post. Drag a card when it moves on." },
            { icon: "sparkles", title: "Brainstorm with AI", text: "Give it a topic and get a set of ideas to pick from." },
            { icon: "image", title: "Notes, tags and images", text: "Keep the thought, the reference and the label together." },
        ],
        details: [
            { title: "Never start from zero", text: "When it's time to post, open the board. The ideas you had on Tuesday are still there on Friday." },
            { title: "From card to post", text: "Send a finished idea to the scheduler and carry on from there." },
        ],
        faqs: [
            { question: "Can I add images to an idea?", answer: "Yes. Upload an image to a card and keep it with your notes." },
            { question: "Does AI write the ideas for me?", answer: "It can suggest ideas from a topic. You choose which to keep and edit them however you like." },
        ],
    },
    {
        slug: "create",
        name: "Create",
        color: "violet",
        icon: "sparkles",
        menuText: "Captions and images from a prompt",
        cardTitle: "Skip the blank page",
        cardText: "Describe what you want to say. Get a caption, hashtags and an image to work from.",
        headline: "From a rough thought to a first draft",
        intro: "Describe your post, choose a tone, and start editing instead of staring at a blank box.",
        benefits: [
            { icon: "sparkles", title: "Five tones", text: "Professional, creative, funny, minimalist or excited." },
            { icon: "shuffle", title: "Caption variations", text: "Generate several takes on one idea and pick your favourite." },
            { icon: "image", title: "Matching images", text: "Create an image with the caption when you don't have a photo." },
        ],
        details: [
            { title: "You stay the editor", text: "Every draft is yours to change. Nothing is published until you schedule it." },
            { title: "Pick up where you left off", text: "Past drafts are saved, so you can come back to one you liked." },
        ],
        faqs: [
            { question: "Do I have to use AI?", answer: "No. You can write everything yourself and use Social AI only to preview and schedule." },
            { question: "Can I edit what it writes?", answer: "Yes. Treat it as a first draft and change anything you like before scheduling." },
        ],
    },
    {
        slug: "previews",
        name: "Previews",
        color: "sky",
        icon: "eye",
        menuText: "See the post on each network",
        cardTitle: "See it before they do",
        cardText: "Check your post in each network's own layout, with its limits built in.",
        headline: "Know how it looks before it's live",
        intro: "Preview one post on five networks and catch the awkward line break before anyone else does.",
        benefits: [
            { icon: "eye", title: "Five layouts", text: "X, LinkedIn, Instagram, Facebook and YouTube, side by side with your text." },
            { icon: "check", title: "Limits checked for you", text: "Find out about a long caption or a missing image while you can still fix it." },
            { icon: "video", title: "Every format", text: "Preview Reels, Stories and Shorts as well as standard posts." },
        ],
        details: [
            { title: "It updates as you type", text: "Change a word and the preview changes with it. No saving, no refreshing." },
            { title: "Different rules, one place", text: "X counts links differently and Instagram needs an image. You don't have to remember any of it." },
        ],
        faqs: [
            { question: "Will the live post look exactly the same?", answer: "It will be close. Networks change their design often and show posts differently on each device." },
            { question: "Can I try previews without an account?", answer: "Yes. The composer on our home page works without signing up." },
        ],
    },
    {
        slug: "publish",
        name: "Publish",
        color: "mint",
        icon: "calendar",
        menuText: "Schedule once for five networks",
        cardTitle: "Pick a time. Go live your life.",
        cardText: "Schedule to five networks at once and move things around on a calendar.",
        headline: "Schedule it, then get on with your day",
        intro: "Choose your networks, pick a time, and let Social AI publish while you do something else.",
        benefits: [
            { icon: "calendar", title: "Drag to reschedule", text: "Plans changed? Move the post to another day on the calendar." },
            { icon: "clock", title: "Suggested time slots", text: "Pick a common posting time in one click, or set your own." },
            { icon: "download", title: "Calendar export", text: "Download scheduled posts as an .ics file for your own calendar." },
        ],
        details: [
            { title: "Checked every minute", text: "The scheduler looks for posts that are due every minute and sends them to each network." },
            { title: "Know what happened", text: "See which posts were published, and if a network refuses one, see why." },
        ],
        faqs: [
            { question: "Do posts publish automatically?", answer: "Yes. Once your account is connected and the post is scheduled, it's published for you." },
            { question: "Can I change a scheduled post?", answer: "You can move it to another time or delete it before it goes out." },
        ],
    },
];

export const getFeature = (slug: string | undefined): Feature | undefined =>
    FEATURES.find((feature) => feature.slug === slug);
