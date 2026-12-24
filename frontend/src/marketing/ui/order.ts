import type { CSSProperties } from "react";

/** Position in a staggered animation; motion.css turns it into a delay. */
export const order = (index: number) => ({ "--i": index }) as CSSProperties;
