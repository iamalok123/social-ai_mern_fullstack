import type { Faq, IconName, PopColor } from "./types";

export const HERO = {
    title: ["Write it once.", "Post it everywhere", "it fits."],
    text: "Draft, preview and schedule for five networks.",
};

export const SAMPLES = [
    { label: "Product launch", text: "It's here! 🎉\n\nOur new house blend is out today: chocolate, orange peel and a very good morning.\n\nFirst 50 bags ship with a free print. #coffee #launchday" },
    { label: "Behind the scenes", text: "What you see: one finished poster.\n\nWhat you don't: 14 test prints, 3 broken squeegees and a lot of ink on the floor.\n\n#studio #behindthescenes" },
    { label: "Quick tip", text: "Quick tip: write the last line of your post first.\n\nIf you know where you're going, the rest is much easier to cut. #writingtips" },
];

export const STEPS = [
    { title: "Connect", text: "Link your accounts" },
    { title: "Create", text: "Write it or describe it" },
    { title: "Schedule", text: "Pick a time and go" },
];

export const AUDIENCES: { id: "creators" | "shops" | "freelancers"; label: string; color: PopColor; text: string }[] = [
    { id: "creators", label: "Creators", color: "pink", text: "Reels, Stories and Shorts in one place" },
    { id: "shops", label: "Small businesses", color: "sky", text: "Stay visible on your busiest days" },
    { id: "freelancers", label: "Freelancers", color: "mint", text: "Keep posting between projects" },
];

export const SMALL_TOOLS: { icon: IconName; motion: string; color: PopColor; title: string }[] = [
    { icon: "hash", motion: "a-wobble", color: "coral", title: "Hashtag vault" },
    { icon: "shuffle", motion: "a-slide", color: "violet", title: "Caption variations" },
    { icon: "message", motion: "a-beat", color: "sky", title: "First comment" },
    { icon: "clock", motion: "a-wobble", color: "sun", title: "Suggested times" },
    { icon: "move", motion: "a-slide", color: "mint", title: "Drag to reschedule" },
    { icon: "download", motion: "a-drop", color: "pink", title: "Calendar export" },
];

export const HOME_FAQS: Faq[] = [
    { question: "What does the AI do?", answer: "It suggests ideas, writes and rewrites posts, makes a version for each network and can plan a whole week. Answer a few questions once, and it writes for your topic and in your voice. You decide what gets published." },
    { question: "Do posts publish automatically?", answer: "Yes. Connect an account, choose a time, and the post goes out on its own." },
    { question: "Can one post go to several networks?", answer: "Yes. Share one text or write a version for each network. Every network also keeps its own settings, such as the format on Instagram or the title on YouTube." },
    { question: "How do I connect my accounts?", answer: "You sign in on the network's own page and approve access. Social AI never sees your password for that network." },
];
