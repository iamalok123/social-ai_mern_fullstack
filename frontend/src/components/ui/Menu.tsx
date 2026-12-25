import { useEffect, useRef, useState, type ReactNode } from "react";
import { MENU } from "./styles";

interface MenuProps {
    label: string;
    buttonClass: string;
    button: ReactNode;
    /** Where the panel opens, for example "right-0 top-full mt-2" */
    position?: string;
    children: (close: () => void) => ReactNode;
}

/** Scrolls a panel into view that opens below the edge of a scrolling area */
const showWhole = (panel: HTMLDivElement | null) => panel?.scrollIntoView({ block: "nearest" });

/** A button that opens a small panel. Closes on Escape, on a click outside and when focus leaves. */
export default function Menu({ label, buttonClass, button, position = "right-0 top-full mt-2", children }: MenuProps) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    return (
        <div
            ref={root}
            className="relative"
            onKeyDown={(event) => {
                if (event.key !== "Escape" || !open) return;
                // Keeps the dialog around this menu open
                event.preventDefault();
                event.nativeEvent.stopImmediatePropagation();
                setOpen(false);
                trigger.current?.focus();
            }}
            onBlur={(event) => event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
        >
            <button ref={trigger} type="button" aria-label={label} aria-expanded={open} title={label} onClick={() => setOpen(!open)} className={buttonClass}>
                {button}
            </button>
            {open && <div ref={showWhole} className={`${MENU} ${position}`}>{children(() => setOpen(false))}</div>}
        </div>
    );
}
