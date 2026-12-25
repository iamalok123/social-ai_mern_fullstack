import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
    icon: LucideIcon;
    color: string;
    title: string;
    text?: string;
    children?: ReactNode;
}

export default function EmptyState({ icon: Icon, color, title, text, children }: EmptyStateProps) {
    return (
        <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center">
            <span className="relative mb-5 flex size-24 items-center justify-center" aria-hidden="true">
                <span className={`absolute inset-0 rotate-6 rounded-3xl border-2 border-night ${color}`} />
                <span className="absolute inset-4 -rotate-3 rounded-2xl border-2 border-night bg-white" />
                <Icon className="relative size-8 text-night" />
            </span>
            <h2 className="font-sans text-xl font-semibold">{title}</h2>
            {text && <p className="mt-1.5 text-[15px] text-muted">{text}</p>}
            {children && <div className="mt-5 flex flex-wrap justify-center gap-2.5">{children}</div>}
        </div>
    );
}
