import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { NAV_ITEM } from "./navStyles";

const COLORS = {
    sun: { hover: "hover:bg-pop-sun aria-expanded:bg-pop-sun", active: "bg-pop-sun text-night" },
    sky: { hover: "hover:bg-pop-sky aria-expanded:bg-pop-sky", active: "bg-pop-sky text-night" },
};

interface NavMenuProps {
    label: string;
    /** Path prefix of the pages in this menu; the link stays lit while on one of them. */
    section: string;
    color: keyof typeof COLORS;
    children: (close: () => void) => ReactNode;
}

export default function NavMenu({ label, section, color, children }: NavMenuProps) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const button = useRef<HTMLButtonElement>(null);
    const id = useId();
    const active = useLocation().pathname.startsWith(`${section}/`);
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
                className={`${NAV_ITEM} ${COLORS[color].hover} ${active ? COLORS[color].active : ""}`}
            >
                {label}
                <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            <div
                id={id}
                hidden={!open}
                className="menu-in pop-edge absolute left-0 top-full mt-5 rounded-3xl bg-surface p-3"
            >
                <div className="grid auto-cols-[6.75rem] xl:auto-cols-[8rem] grid-flow-col gap-3">{children(close)}</div>
            </div>
        </div>
    );
}
