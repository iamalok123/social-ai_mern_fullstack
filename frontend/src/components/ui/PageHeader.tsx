import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import StreakButton from "../Streak/StreakButton";

interface PageHeaderProps {
    icon: LucideIcon;
    /** Background class of the icon tile */
    color: string;
    title: string;
    actions?: ReactNode;
    /** Second row: tabs on the left, filters on the right */
    tabs?: ReactNode;
    filters?: ReactNode;
}

export default function PageHeader({ icon: Icon, color, title, actions, tabs, filters }: PageHeaderProps) {
    return (
        <header className="shrink-0 border-b border-line px-4 pt-4 sm:px-6">
            <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-3">
                <h1 className="flex items-center gap-3 font-sans text-2xl font-semibold tracking-tight">
                    <span className={`flex size-9 items-center justify-center rounded-xl text-night ${color}`}>
                        <Icon className="size-5" aria-hidden="true" />
                    </span>
                    {title}
                </h1>
                <div className={`flex flex-wrap items-center gap-2.5 ${actions ? "" : "max-md:hidden"}`}>
                    <div className="max-md:hidden"><StreakButton /></div>
                    {actions}
                </div>
            </div>
            {(tabs || filters) && (
                <div className="flex flex-wrap items-center justify-between gap-x-6">
                    <div className="min-w-0 max-w-full">{tabs}</div>
                    {filters && <div className="flex flex-wrap items-center gap-2 py-2">{filters}</div>}
                </div>
            )}
        </header>
    );
}

/** The scrolling part below the header */
export function PageBody({ children, className = "" }: { children: ReactNode; className?: string }) {
    return <div className={`min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 ${className}`}>{children}</div>;
}
