import { Plus } from "lucide-react";
import type { Faq } from "../content/types";

export default function FaqList({ items }: { items: Faq[] }) {
    return (
        <div className="divide-y divide-line border-y border-line">
            {items.map((item, index) => (
                <details key={item.question} open={index === 0}>
                    <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 font-sans text-lg font-medium text-ink md:text-xl">
                        {item.question}
                        <Plus className="accordion-icon size-5 shrink-0 text-accent transition-transform duration-150" aria-hidden="true" />
                    </summary>
                    <p className="max-w-2xl pb-6 text-muted text-pretty">{item.answer}</p>
                </details>
            ))}
        </div>
    );
}
