import type { Faq, IconItem, PopColor } from "./types";

export const HERO = {
    title: ["Write it once.", "Post it everywhere", "it fits."],
    text: "Social AI helps you draft, preview and schedule posts for X, LinkedIn, Instagram, Facebook and YouTube.",
};

export const SAMPLES = [
    { label: "Product launch", text: "It's here! 🎉\n\nOur new house blend is out today: chocolate, orange peel and a very good morning.\n\nFirst 50 bags ship with a free print. #coffee #launchday" },
    { label: "Behind the scenes", text: "What you see: one finished poster.\n\nWhat you don't: 14 test prints, 3 broken squeegees and a lot of ink on the floor.\n\n#studio #behindthescenes" },
    { label: "Quick tip", text: "Quick tip: write the last line of your post first.\n\nIf you know where you're going, the rest is much easier to cut. #writingtips" },
];

export const STEPS = [
    { title: "Connect your accounts", text: "Link the networks you already use. You can disconnect them whenever you like." },
    { title: "Write your post", text: "Start from an idea, a prompt or your own words, and preview it as you go." },
    { title: "Choose a time", text: "Schedule it and you're done. Due posts are picked up every minute." },
];

export const AUDIENCES: { id: string; label: string; color: PopColor; title: string; text: string; points: string[] }[] = [
    {
        id: "creators",
        label: "Creators",
        color: "pink",
        title: "Spend more time making things",
        text: "Plan a week in one sitting and leave the rest of it free for the work you enjoy.",
        points: ["Reels, Stories and Shorts in one place", "An ideas board for the 2 a.m. thoughts", "Caption variations when you're stuck"],
    },
    {
        id: "business",
        label: "Small businesses",
        color: "sun",
        title: "Stay visible on your busiest days",
        text: "Schedule the quiet Monday post before the busy weekend starts.",
        points: ["Five networks from one screen", "Images from a prompt when there's no photo", "A calendar that shows the gaps"],
    },
    {
        id: "freelancers",
        label: "Freelancers",
        color: "mint",
        title: "Market yourself between projects",
        text: "Keep your name in front of people, even when client work takes over.",
        points: ["Longer LinkedIn posts with a first comment", "Drafts saved for a rainy day", "Calendar export for your own planner"],
    },
];

export const SMALL_TOOLS: (IconItem & { color: PopColor })[] = [
    { icon: "hash", color: "coral", title: "Hashtag vault", text: "Save the sets you use most and add them in a click." },
    { icon: "shuffle", color: "violet", title: "Caption variations", text: "Get several takes on the same idea." },
    { icon: "message", color: "sky", title: "First comment", text: "Write it with your LinkedIn or YouTube post." },
    { icon: "clock", color: "sun", title: "Suggested time slots", text: "Common posting times, one click away." },
    { icon: "move", color: "mint", title: "Drag to reschedule", text: "Move a post to another day on the calendar." },
    { icon: "download", color: "pink", title: "Calendar export", text: "Take your schedule with you as an .ics file." },
];

export const HOME_FAQS: Faq[] = [
    { question: "Which networks can I use?", answer: "X, LinkedIn, Instagram, Facebook and YouTube." },
    { question: "Is it free?", answer: "Yes. Social AI is free to use today and doesn't ask for a card." },
    { question: "What does the AI do?", answer: "It suggests post ideas, writes first drafts and variations, and creates images from a prompt. You decide what gets published." },
    { question: "Do posts publish automatically?", answer: "Yes. Connect an account, choose a time, and the post goes out on its own." },
    { question: "Can one post go to several networks?", answer: "Yes. The text is shared, and each network has its own settings, such as the format on Instagram or the title on YouTube." },
    { question: "How do I connect my accounts?", answer: "You sign in on the network's own page and approve access. Social AI never sees your password for that network." },
];
