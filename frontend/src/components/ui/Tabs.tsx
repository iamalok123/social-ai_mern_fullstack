import type { LucideIcon } from "lucide-react";
import { NavLink } from "react-router-dom";

interface TabOption<T extends string> {
    id: T;
    label: string;
    count?: number;
}

interface TabsProps<T extends string> {
    label: string;
    options: TabOption<T>[];
    value: T;
    onChange: (value: T) => void;
}

const TAB = "relative flex shrink-0 items-center gap-2 px-1 py-3 text-[15px] font-semibold transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:rounded-t-full";
const tabClass = (active: boolean) => `${TAB} ${active ? "text-ink after:bg-brand" : "text-muted hover:text-ink"}`;

/** Underlined tabs with counts, the left side of every page's second row */
export function Tabs<T extends string>({ label, options, value, onChange }: TabsProps<T>) {
    return (
        <div role="group" aria-label={label} className="flex gap-5 overflow-x-auto">
            {options.map((option) => (
                <button key={option.id} type="button" aria-pressed={option.id === value} onClick={() => onChange(option.id)} className={tabClass(option.id === value)}>
                    {option.label}
                    {option.count !== undefined && (
                        <span className={`min-w-6 rounded-full px-1.5 text-center text-sm ${option.id === value ? "bg-pop-sun text-night" : "bg-ink/8"}`}>{option.count}</span>
                    )}
                </button>
            ))}
        </div>
    );
}

export function LinkTabs({ label, links }: { label: string; links: { to: string; label: string }[] }) {
    return (
        <nav aria-label={label} className="flex gap-5 overflow-x-auto">
            {links.map((link) => (
                <NavLink key={link.to} to={link.to} className={({ isActive }) => tabClass(isActive)}>{link.label}</NavLink>
            ))}
        </nav>
    );
}

interface SegmentedProps<T extends string> {
    label: string;
    options: { id: T; label: string; icon?: LucideIcon }[];
    value: T;
    onChange: (value: T) => void;
}

/** A small switch between two or three views */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
    return (
        <div role="group" aria-label={label} className="flex shrink-0 rounded-full bg-ink/8 p-1">
            {options.map(({ id, label: text, icon: Icon }) => (
                <button
                    key={id}
                    type="button"
                    aria-pressed={id === value}
                    onClick={() => onChange(id)}
                    className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors ${id === value ? "bg-surface text-ink shadow-sm dark:bg-ink/18" : "text-muted hover:text-ink"}`}
                >
                    {Icon && <Icon className="size-4" aria-hidden="true" />}
                    {text}
                </button>
            ))}
        </div>
    );
}
