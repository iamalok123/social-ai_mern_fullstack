import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface NavMenuProps {
    label: string;
    children: (close: () => void) => ReactNode;
}

export default function NavMenu({ label, children }: NavMenuProps) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const id = useId();
    const close = () => setOpen(false);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!root.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            setOpen(false);
            button.current?.focus();
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [open]);

    return (
        <div
            ref={root}
            className="relative"
            onBlur={(event) => {
                if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) close();
            }}
        >
            <button
                ref={button}
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
                className="flex h-11 items-center gap-1.5 rounded-full px-4 font-medium hover:bg-ink/6 aria-expanded:bg-ink/6 transition-colors"
            >
                {label}
                <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            <div
                id={id}
                hidden={!open}
                className="absolute left-0 top-full mt-2 w-[620px] rounded-3xl border border-line bg-surface p-3 shadow-xl shadow-night/10"
            >
                <div className="grid grid-cols-2 gap-1">{children(close)}</div>
            </div>
        </div>
    );
}
