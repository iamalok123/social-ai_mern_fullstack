import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { ICON_BUTTON } from "./styles";

const openDialogs: HTMLElement[] = [];

/** Only the front dialog can be used; the page and dialogs behind it cannot be focused or clicked. */
const updateInert = () => {
    document.getElementById("app-shell")?.toggleAttribute("inert", openDialogs.length > 0);
    openDialogs.forEach((dialog, index) => dialog.toggleAttribute("inert", index < openDialogs.length - 1));
};

interface DialogProps {
    title: ReactNode;
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
    headerActions?: ReactNode;
    /** Width class of the panel */
    width?: string;
    /** Fills the screen on phones */
    tall?: boolean;
}

export default function Dialog({ title, onClose, children, footer, headerActions, width = "max-w-lg", tall = false }: DialogProps) {
    const root = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    const titleId = useId();
    useEffect(() => {
        close.current = onClose;
    });

    useEffect(() => {
        const element = root.current!;
        const before = document.activeElement as HTMLElement | null;
        openDialogs.push(element);
        updateInert();
        if (!element.contains(document.activeElement)) element.focus();
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape" && !event.defaultPrevented && openDialogs.at(-1) === element) close.current();
        };
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            openDialogs.splice(openDialogs.indexOf(element), 1);
            updateInert();
            before?.focus?.();
        };
    }, []);

    return createPortal(
        <div
            ref={root}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`fixed inset-0 z-40 flex justify-center bg-night/55 outline-none ${tall ? "items-stretch sm:items-center sm:p-4" : "items-end sm:items-center sm:p-4"}`}
            onMouseDown={(event) => event.target === event.currentTarget && onClose()}
        >
            <div className={`panel-in flex w-full flex-col overflow-hidden bg-surface text-ink sm:rounded-3xl sm:border-2 sm:border-outline ${width} ${tall ? "h-full sm:h-[min(52rem,94vh)]" : "max-h-[92vh] rounded-t-3xl"}`}>
                <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
                    <h2 id={titleId} className="font-sans text-lg font-semibold">{title}</h2>
                    <div className="flex items-center gap-1.5">
                        {headerActions}
                        <button type="button" onClick={onClose} aria-label="Close" className={ICON_BUTTON}><X className="size-5" /></button>
                    </div>
                </div>
                <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
                {footer && <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-line px-5 py-3.5">{footer}</div>}
            </div>
        </div>,
        document.getElementById("app-dialogs") ?? document.body,
    );
}
