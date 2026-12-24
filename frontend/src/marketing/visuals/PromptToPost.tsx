import { Sparkles } from "lucide-react";
import { order } from "../ui/order";

export default function PromptToPost() {
    return (
        <div className="relative w-full max-w-sm">
            <div className="ml-auto w-fit rounded-3xl rounded-br-md bg-night px-5 py-3 text-lg font-medium text-paper">
                <span className="make-type block whitespace-nowrap">A cosy coffee post</span>
            </div>
            <span className="make-spark absolute -left-1 top-6 z-10 flex size-16 items-center justify-center rounded-full border-2 border-night bg-pop-sun">
                <Sparkles className="size-8" />
            </span>
            <div className="ml-6 mt-4 rounded-3xl border-2 border-night bg-white p-3">
                <div className="rounded-2xl bg-night/8">
                    <img src="/sample-post.svg" alt="" className="make-paint aspect-[8/4.4] w-full rounded-2xl object-cover" />
                </div>
                <div className="grid gap-2 px-1 pb-1 pt-3">
                    {["w-full bg-night/25", "w-4/5 bg-night/25", "w-2/5 bg-pop-violet"].map((line, index) => (
                        <span key={line} className={`make-line h-2.5 rounded-full ${line}`} style={order(index)} />
                    ))}
                </div>
            </div>
        </div>
    );
}
