import { createContext, lazy, Suspense, useCallback, useContext, useState, type ReactNode } from "react";
import type { Post } from "../components/Scheduler/types";

const ComposerDialog = lazy(() => import("../components/Composer/ComposerDialog"));

export interface ComposerStart {
    /** Edit this post */
    post?: Post;
    /** Start a new post from this one */
    copyOf?: Post;
    content?: string;
    versions?: Record<string, string>;
    mediaUrls?: string[];
    platforms?: string[];
    tags?: string[];
    date?: Date;
}

const ComposerContext = createContext<((start?: ComposerStart) => void) | undefined>(undefined);

/** Lets any page open the composer over itself. */
export function ComposerProvider({ children }: { children: ReactNode }) {
    const [start, setStart] = useState<ComposerStart | null>(null);
    const openComposer = useCallback((options: ComposerStart = {}) => setStart(options), []);
    return (
        <ComposerContext.Provider value={openComposer}>
            {children}
            {start && (
                <Suspense fallback={null}>
                    <ComposerDialog start={start} onClose={() => setStart(null)} />
                </Suspense>
            )}
        </ComposerContext.Provider>
    );
}

export function useComposer() {
    const openComposer = useContext(ComposerContext);
    if (!openComposer) throw new Error("useComposer must be used within a ComposerProvider");
    return openComposer;
}
