import { useEffect, useRef, type ReactNode } from "react";

interface SceneProps {
    children: ReactNode;
    className?: string;
    /** Set for graphics that only repeat what the nearby text already says. */
    decorative?: boolean;
}

/** Plays the animations inside it only while it is on screen. See motion.css. */
export default function Scene({ children, className = "", decorative }: SceneProps) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        const observer = new IntersectionObserver(([entry]) => {
            element.toggleAttribute("data-play", entry.isIntersecting);
            if (entry.isIntersecting) element.setAttribute("data-seen", "");
        }, { threshold: 0.1 });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return <div ref={ref} aria-hidden={decorative || undefined} className={`scene ${className}`}>{children}</div>;
}
