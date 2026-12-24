import { Sparkles } from "lucide-react";

export default function PromptToPost() {
    return (
        <div className="w-full max-w-md">
            <div className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-night px-5 py-3 text-paper">
                Our new coffee blend is out on Friday. Make it cheerful.
            </div>
            <div className="mt-3 flex gap-3 rounded-3xl rounded-bl-md bg-white p-3">
                <img src="/sample-post.svg" alt="" width={112} height={112} loading="lazy" className="size-24 shrink-0 rounded-2xl object-cover sm:size-28" />
                <div className="py-1">
                    <p className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles className="size-4" />Excited</p>
                    <p className="mt-1 text-sm sm:text-base">Friday just got better. Our new blend is here, and it smells like a good mood.</p>
                </div>
            </div>
        </div>
    );
}
