import { Pause, Play } from "lucide-react";

/** Looping graphics need a way to stop them (WCAG 2.2.2). */
export default function MotionToggle({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
    const Icon = paused ? Play : Pause;
    const label = paused ? "Play animations" : "Pause animations";
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={label}
            title={label}
            className="fixed bottom-3 left-3 z-30 flex size-9 md:bottom-4 md:left-4 md:size-11 items-center justify-center rounded-full border-2 border-outline bg-surface text-ink hover:bg-pop-sun hover:text-night transition-colors motion-reduce:hidden"
        >
            <Icon className="size-4 fill-current" aria-hidden="true" />
        </button>
    );
}
