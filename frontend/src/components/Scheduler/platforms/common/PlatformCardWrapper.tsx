import React from "react";
import { ChevronUpIcon, ChevronDownIcon } from "lucide-react";

interface PlatformCardWrapperProps {
    platformId: string;
    title: string;
    subtitle?: string;
    badge?: React.ReactNode;
    icon?: React.ElementType;
    iconBgClass?: string;
    isCollapsed: boolean;
    onToggleCollapse: () => void;
    children: React.ReactNode;
}

export const PlatformCardWrapper: React.FC<PlatformCardWrapperProps> = ({
    platformId,
    title,
    subtitle,
    badge,
    icon: Icon,
    iconBgClass = "bg-slate-800 text-white",
    isCollapsed,
    onToggleCollapse,
    children,
}) => {
    return (
        <div
            data-platform={platformId}
            className={`p-4 rounded-2xl border-2 border-line ${
                isCollapsed ? "" : "space-y-3.5"
            }`}
        >
            <div
                className={`flex items-center justify-between gap-2 ${
                    isCollapsed ? "" : "border-b border-slate-200/70 dark:border-zinc-800/70 pb-2.5"
                }`}
            >
                <div className="flex items-center gap-2">
                    <span
                        className={`size-7 rounded-lg ${iconBgClass} flex items-center justify-center text-white shadow-2xs shrink-0`}
                    >
                        {Icon && <Icon className="size-4 text-white" />}
                    </span>
                    <span className="text-base font-semibold">
                        {title}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {badge}
                    {subtitle && (
                        <span className="text-[13px] font-medium text-slate-500 dark:text-zinc-400 hidden sm:inline">
                            {subtitle}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-ink/8 hover:text-ink"
                        aria-expanded={!isCollapsed}
                        aria-label={isCollapsed ? `Show ${title} options` : `Hide ${title} options`}
                    >
                        {isCollapsed ? (
                            <ChevronDownIcon className="size-4" />
                        ) : (
                            <ChevronUpIcon className="size-4" />
                        )}
                    </button>
                </div>
            </div>

            {!isCollapsed && (
                <div className="space-y-3.5 animate-in fade-in duration-150">
                    {children}
                </div>
            )}
        </div>
    );
};

export default PlatformCardWrapper;
