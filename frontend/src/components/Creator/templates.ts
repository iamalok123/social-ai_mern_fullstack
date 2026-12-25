export type TemplateGroup = "Teach" | "Tell a story" | "Start a conversation" | "Sell";

export interface PostTemplate {
    title: string;
    group: TemplateGroup;
    text: string;
}

export const TEMPLATE_GROUPS: TemplateGroup[] = ["Teach", "Tell a story", "Start a conversation", "Sell"];

export const TEMPLATES: PostTemplate[] = [
    { group: "Teach", title: "Three small fixes", text: "[Problem] is usually one of three things.\n\n1. [First cause] → [quick fix]\n2. [Second cause] → [quick fix]\n3. [Third cause] → [quick fix]\n\nWhich one is it for you?" },
    { group: "Teach", title: "Myth, then fact", text: "Myth: [what most people believe]\n\nFact: [what is really true]\n\nHere is how to use that: [one practical tip]" },
    { group: "Teach", title: "Explain it simply", text: "[Difficult term], in one sentence: [plain explanation].\n\nThink of it like [everyday comparison].\n\nYou will need it when [situation]." },
    { group: "Teach", title: "My tools", text: "What I use to [task]:\n\n• [Tool] for [job]\n• [Tool] for [job]\n• [Tool] for [job]\n\nThe one I'd keep if I could only keep one: [tool], because [reason]." },
    { group: "Tell a story", title: "What I got wrong", text: "I used to think [old belief].\n\nThen [what happened].\n\nNow I [what you do differently], and [what changed]." },
    { group: "Tell a story", title: "Before and after", text: "Before: [how it was]\nAfter: [how it is now]\n\nThe step in between that made the difference: [step]." },
    { group: "Tell a story", title: "A day behind the scenes", text: "What making [thing] really looks like:\n\n[Time]: [what you do]\n[Time]: [what you do]\n[Time]: [the part nobody sees]" },
    { group: "Start a conversation", title: "This or that", text: "[Option A] or [option B]?\n\nI'm [A or B], because [short reason].\n\nYour turn." },
    { group: "Start a conversation", title: "Unpopular opinion", text: "I know not everyone agrees, but [your opinion].\n\nMy reason: [reason]\n\nWhat would change my mind: [honest answer]\n\nHow do you see it?" },
    { group: "Start a conversation", title: "Ask for help", text: "I'm deciding between [A] and [B] for [project].\n\nWhat I like about A: [reason]\nWhat I like about B: [reason]\n\nWhich one would you pick?" },
    { group: "Sell", title: "Something new", text: "[Product] is here.\n\nIt helps [who] to [result], without [annoying part].\n\nWhat's inside:\n• [Feature]\n• [Feature]\n\nTake a look: [link]" },
    { group: "Sell", title: "Answer a doubt", text: "\"[Question or doubt customers have]\"\n\nFair question. [Honest answer]\n\nIf you want to see for yourself: [link or next step]" },
];
